import { randomBytes, randomUUID } from 'node:crypto';
import bs58 from 'bs58';
import { Message, Transaction, TransactionExpiredBlockheightExceededError } from '@solana/web3.js';
import { getConnection, getDemoWallet } from './solana.js';
import { MAX_PRIORITY_FEE_LAMPORTS, onlyComputeBudgetChanged, priorityFeeLamports, toBase64 } from './txRules.js';
import { buildSwap, describeSide, fail, toBaseUnits, toPublicKey, toUiAmount, tokenInfo } from './swap.js';
import { pricesFor } from './prices.js';
import { isSeeker } from './seeker.js';
import { FEATURED_TOKENS } from './tokens.js';

const OPEN_TTL_MS = 30 * 60 * 1000;
const TX_TTL_MS = 60 * 1000;
const KEEP_FINISHED_MS = 2 * 60 * 60 * 1000;
const QR_PREFIX = 'ts:1';

const offers = new Map();

const shortId = bytes => bs58.encode(randomBytes(bytes));
const now = () => Date.now();

const prune = () => {
  for (const [id, o] of offers) {
    if (o.status === 'open' && now() > o.expiresAt) setStatus(o, 'expired');
    if (['filled', 'cancelled', 'expired'].includes(o.status) && now() - o.updatedAt > KEEP_FINISHED_MS) offers.delete(id);
  }
};

const setStatus = (o, status, extra = {}) => {
  Object.assign(o, { status, updatedAt: now(), error: null }, extra);
  console.log(`[offer ${o.id}] ${status}${o.error ? `: ${o.error}` : ''}`);
};

const checkTxExpiry = o => {
  if (['awaiting_maker', 'awaiting_taker'].includes(o.status) && o.tx && now() > o.tx.builtAt + TX_TTL_MS) {
    setStatus(o, 'needs_refresh', { error: 'The transaction expired before both sides signed. Refresh to build a new one.' });
  }
};

const getOffer = id => {
  prune();
  const o = offers.get(id);
  if (!o) throw fail('Offer not found. It may have expired.', 404);
  checkTxExpiry(o);
  return o;
};

const roleOf = (o, key) => (key && key === o.makerKey ? 'maker' : key && key === o.takerKey ? 'taker' : null);
const requireRole = (o, key, ...roles) => {
  const role = roleOf(o, key);
  if (!roles.includes(role)) throw fail('Not allowed for this offer', 403);
  return role;
};
const requireStatus = (o, ...statuses) => {
  if (!statuses.includes(o.status)) throw fail(`The offer is ${o.status.replaceAll('_', ' ')}, not ${statuses.join(' or ').replaceAll('_', ' ')}`, 409);
};

const side = ({ token, raw }) => ({
  mint: token.mint,
  symbol: token.symbol,
  decimals: token.decimals,
  amount: toUiAmount(raw, token.decimals),
  raw: raw.toString(),
});

export const view = (o, role = null) => ({
  id: o.id,
  status: o.status,
  demo: o.demo,
  maker: o.maker.toBase58(),
  taker: o.taker?.toBase58() ?? null,
  give: side(o.give),
  get: side(o.get),
  createdAt: o.createdAt,
  expiresAt: o.status === 'open' ? o.expiresAt : null,
  transaction: ['awaiting_maker', 'awaiting_taker'].includes(o.status) ? o.tx.transaction : null,
  txExpiresAt: o.tx && ['awaiting_maker', 'awaiting_taker'].includes(o.status) ? o.tx.builtAt + TX_TTL_MS : null,
  fee: o.tx ? { feeLamports: o.tx.feeLamports, rentLamports: o.tx.rentLamports } : null,
  receipt: o.tx?.receipt ?? null,
  seeker: { maker: o.makerSeeker ?? null, taker: o.takerSeeker ?? null },
  signature: o.signature ?? null,
  error: o.error ?? null,
  role,
  ...(role === 'maker' ? { nonce: o.nonce, qr: `${QR_PREFIX}:${o.id}:${o.nonce}` } : {}),
});

const parseSide = async (s, what) => {
  if (!s || typeof s !== 'object') throw fail(`${what} is required: { mint, amount }`);
  const token = await tokenInfo(String(s.mint ?? ''));
  return { token, raw: toBaseUnits(s.amount, token.decimals) };
};

export const createOffer = async ({ maker, give, get } = {}, { demo = false } = {}) => {
  prune();
  const makerKey = toPublicKey(maker, 'maker');
  const [g, w] = await Promise.all([parseSide(give, 'give'), parseSide(get, 'get')]);
  if (g.token.mint === w.token.mint) throw fail('Pick two different tokens');
  let id;
  do id = shortId(6).slice(0, 8);
  while (offers.has(id));
  const o = {
    id,
    nonce: shortId(6).slice(0, 6),
    makerKey: randomUUID(),
    takerKey: null,
    status: 'open',
    demo,
    maker: makerKey,
    taker: null,
    give: g,
    get: w,
    tx: null,
    createdAt: now(),
    updatedAt: now(),
    expiresAt: now() + OPEN_TTL_MS,
  };
  offers.set(id, o);
  isSeeker(o.maker.toBase58()).then(v => (o.makerSeeker = v));
  console.log(`[offer ${id}] open: ${describeSide(g.token, g.raw)} for ${describeSide(w.token, w.raw)} by ${o.maker.toBase58()}`);
  return { ...view(o, 'maker'), key: o.makerKey };
};

export const submitMakerSignature = async (id, key, { transaction } = {}) => {
  const o = getOffer(id);
  requireRole(o, key, 'maker');
  requireStatus(o, 'awaiting_maker');
  if (!transaction) throw fail('transaction is required');
  let tx;
  try {
    tx = Transaction.from(Buffer.from(transaction, 'base64'));
  } catch {
    throw fail('transaction is not a valid transaction');
  }
  if (tx.serializeMessage().toString('base64') !== o.tx.message) {
    const built = Transaction.populate(Message.from(Buffer.from(o.tx.message, 'base64')));
    if (!onlyComputeBudgetChanged(built, tx)) throw fail('The wallet changed the swap while signing. Refresh and try again.');
    const fee = priorityFeeLamports(tx);
    if (fee > MAX_PRIORITY_FEE_LAMPORTS) throw fail(`The wallet set a priority fee of ${fee} lamports, above the ${MAX_PRIORITY_FEE_LAMPORTS} limit`);
    console.log(`[offer ${id}] maker's wallet changed only the priority fee (${fee} lamports): accepted`);
  }
  const makerSig = tx.signatures.find(s => s.publicKey.equals(o.maker))?.signature;
  if (!makerSig) throw fail("The wallet returned the swap without the maker's signature");
  if (!tx.verifySignatures(false)) throw fail('The maker signature does not verify');
  o.tx.message = tx.serializeMessage().toString('base64');
  o.tx.transaction = toBase64(tx);
  setStatus(o, 'awaiting_taker');
  return view(o, 'maker');
};

export const refreshOffer = async (id, key, { reopen = false } = {}) => {
  const o = getOffer(id);
  const role = requireRole(o, key, 'maker', 'taker');
  if (role === 'taker' && !o.demo) throw fail('Only the maker can refresh this offer', 403);
  requireStatus(o, 'open', 'awaiting_maker', 'awaiting_taker', 'needs_refresh');
  if (reopen || !o.taker) {
    if (role !== 'maker') throw fail('Only the maker can reopen this offer', 403);
    setStatus(o, 'open', { taker: null, takerKey: null, tx: null, takerSeeker: null, nonce: shortId(6).slice(0, 6), expiresAt: now() + OPEN_TTL_MS });
    return view(o, role);
  }
  await build(o);
  return view(o, role);
};

export const cancelOffer = (id, key) => {
  const o = getOffer(id);
  requireRole(o, key, 'maker');
  requireStatus(o, 'open', 'awaiting_maker', 'awaiting_taker', 'needs_refresh');
  setStatus(o, 'cancelled', { nonce: shortId(6).slice(0, 6), tx: null });
  return view(o, 'maker');
};

export const parseQr = text => {
  const m = /^ts:1:([1-9A-HJ-NP-Za-km-z]{4,16}):([1-9A-HJ-NP-Za-km-z]{4,16})$/.exec(String(text ?? '').trim());
  if (!m) throw fail('This is not a TapSwap offer code');
  return { id: m[1], nonce: m[2] };
};

export const readOffer = (id, { key, nonce } = {}) => {
  const o = getOffer(id);
  const role = roleOf(o, key);
  if (role) return view(o, role);
  if (o.status === 'cancelled') throw fail('This offer was cancelled', 410);
  if (o.status === 'expired') throw fail('This offer has expired', 410);
  if (!nonce || nonce !== o.nonce) throw fail('This QR code is out of date. Ask for a new one.', 410);
  if (o.status !== 'open') {
    throw fail(o.taker ? 'Someone else is already taking this offer.' : 'This offer has already been used.', 410);
  }
  return view(o);
};

export const acceptOffer = async (id, { nonce, taker } = {}) => {
  const o = getOffer(id);
  if (!nonce || nonce !== o.nonce) throw fail('This QR code is out of date. Ask for a new one.', 410);
  requireStatus(o, 'open');
  const takerKey = toPublicKey(taker, 'taker');
  if (takerKey.equals(o.maker)) throw fail('You cannot take your own offer');
  setStatus(o, 'awaiting_maker', { taker: takerKey, takerKey: randomUUID(), tx: null, takerSeeker: null });
  isSeeker(takerKey.toBase58()).then(v => {
    if (o.taker?.equals(takerKey)) o.takerSeeker = v;
  });
  try {
    await build(o);
  } catch (e) {
    setStatus(o, 'open', { taker: null, takerKey: null, tx: null, takerSeeker: null });
    throw e;
  }
  return { ...view(o, 'taker'), key: o.takerKey };
};

export const submitTakerSignature = async (id, key, { signature, transaction } = {}) => {
  const o = getOffer(id);
  requireRole(o, key, 'taker');
  requireStatus(o, 'awaiting_taker');
  const tx = Transaction.from(Buffer.from(o.tx.transaction, 'base64'));
  if (transaction) {
    let signed;
    try {
      signed = Transaction.from(Buffer.from(transaction, 'base64'));
    } catch {
      throw fail('transaction is not a valid transaction');
    }
    if (signed.serializeMessage().toString('base64') !== o.tx.message) throw fail("The wallet changed the swap while signing, which breaks the maker's signature.");
    const sig = signed.signatures.find(s => s.publicKey.equals(o.taker))?.signature;
    if (!sig) throw fail("The wallet returned the swap without the taker's signature");
    tx.addSignature(o.taker, sig);
  } else if (signature) {
    let bytes;
    try {
      bytes = Buffer.from(bs58.decode(signature));
    } catch {
      throw fail('signature is not valid');
    }
    if (bytes.length !== 64) throw fail('signature is not valid');
    tx.addSignature(o.taker, bytes);
  } else {
    throw fail('signature or transaction is required');
  }
  if (!tx.verifySignatures(true)) throw fail("The wallet changed the swap while signing, which breaks the maker's signature.");

  setStatus(o, 'sending');
  const connection = getConnection();
  const sig = bs58.encode(tx.signature);
  try {
    await connection.sendRawTransaction(tx.serialize(), { skipPreflight: true });
  } catch (e) {
    if (!/already been processed/i.test(e.message)) console.log(`[offer ${id}] server send: ${e.message}`);
  }
  try {
    const result = await connection.confirmTransaction(
      { signature: sig, blockhash: o.tx.blockhash, lastValidBlockHeight: o.tx.lastValidBlockHeight },
      'confirmed',
    );
    if (result.value.err) {
      setStatus(o, 'needs_refresh', { error: `The swap failed on chain (${JSON.stringify(result.value.err)}). Refresh to try again.` });
      throw fail(o.error, 409);
    }
  } catch (e) {
    if (!(e instanceof TransactionExpiredBlockheightExceededError)) {
      if (o.status === 'sending') setStatus(o, 'awaiting_taker');
      throw e;
    }
    setStatus(o, 'needs_refresh', { error: 'The swap expired before it reached devnet. Check the wallet is on devnet, then refresh.' });
    throw fail(o.error, 409);
  }
  setStatus(o, 'filled', { signature: sig, tx: { ...o.tx, transaction: null } });
  return view(o, 'taker');
};

const build = async o => {
  let prices = {};
  try {
    prices = await pricesFor([o.give.token.mint, o.get.token.mint]);
  } catch (e) {
    console.log(`[offer ${o.id}] no prices for the receipt memo: ${e.message}`);
  }
  const built = await buildSwap({ offerId: o.id, maker: o.maker, taker: o.taker, give: o.give, get: o.get, prices });
  o.tx = {
    message: built.tx.serializeMessage().toString('base64'),
    transaction: toBase64(built.tx),
    blockhash: built.blockhash,
    lastValidBlockHeight: built.lastValidBlockHeight,
    builtAt: now(),
    feeLamports: built.feeLamports,
    rentLamports: built.rentLamports,
    receipt: built.receipt,
  };
  if (o.demo) {
    built.tx.partialSign(getDemoWallet());
    o.tx.transaction = toBase64(built.tx);
    setStatus(o, 'awaiting_taker');
  } else {
    setStatus(o, 'awaiting_maker');
  }
};

const DEMO_OFFERS = [
  { id: 'skr-usdc', give: { symbol: 'SKR', amount: '100' }, get: { symbol: 'USDC', places: 2 } },
  { id: 'bonk-usdc', give: { symbol: 'BONK', amount: '10000000' }, get: { symbol: 'USDC', places: 2 } },
  { id: 'usdc-skr', give: { symbol: 'USDC', amount: '5' }, get: { symbol: 'SKR', places: 0 } },
];
const DEMO_TOLERANCE = 0.03;

const demoMint = symbol => FEATURED_TOKENS.find(t => t.symbol === symbol)?.devnetMint;

const demoListing = async () => {
  const demo = getDemoWallet();
  if (!demo) throw fail('The demo counterparty is not set up on this server', 503);
  const mints = [...new Set(DEMO_OFFERS.flatMap(d => [demoMint(d.give.symbol), demoMint(d.get.symbol)]))];
  if (mints.some(m => !m)) throw fail('Demo tokens are not set up: run npm run demo-tokens in server/', 503);
  const prices = await pricesFor(mints);
  return DEMO_OFFERS.flatMap(d => {
    const giveMint = demoMint(d.give.symbol);
    const getMint = demoMint(d.get.symbol);
    const giveUsd = prices[giveMint]?.usd;
    const getUsd = prices[getMint]?.usd;
    if (!giveUsd || !getUsd) return [];
    const fair = (Number(d.give.amount) * giveUsd) / getUsd;
    const amount = (Math.floor(fair * 10 ** d.get.places) / 10 ** d.get.places).toFixed(d.get.places);
    if (!(Number(amount) > 0)) return [];
    return [{ id: d.id, maker: demo.publicKey.toBase58(), give: { mint: giveMint, amount: d.give.amount }, get: { mint: getMint, amount } }];
  });
};

export const listDemoOffers = async () => {
  const listing = await demoListing();
  return Promise.all(
    listing.map(async d => {
      const [g, w] = await Promise.all([tokenInfo(d.give.mint), tokenInfo(d.get.mint)]);
      return { id: d.id, demo: true, maker: d.maker, give: { ...d.give, symbol: g.symbol, decimals: g.decimals }, get: { ...d.get, symbol: w.symbol, decimals: w.decimals } };
    }),
  );
};

export const takeDemoOffer = async (demoId, { taker, getAmount } = {}) => {
  const d = (await demoListing()).find(x => x.id === demoId);
  if (!d) throw fail('Unknown demo offer', 404);
  const amount = getAmount ?? d.get.amount;
  const asked = Number(amount);
  if (!(asked > 0) || Math.abs(asked - Number(d.get.amount)) / Number(d.get.amount) > DEMO_TOLERANCE) {
    throw fail('The price has moved since this offer was listed. Reload the demo offers.', 409);
  }
  const created = await createOffer({ maker: d.maker, give: d.give, get: { mint: d.get.mint, amount: String(amount) } }, { demo: true });
  try {
    return await acceptOffer(created.id, { nonce: created.nonce, taker });
  } catch (e) {
    offers.delete(created.id);
    throw e;
  }
};

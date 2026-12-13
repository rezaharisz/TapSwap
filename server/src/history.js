import { getConnection } from './solana.js';
import { toPublicKey } from './swap.js';
import { isSeeker } from './seeker.js';

const SCAN_LIMIT = 100;
const CACHE_MS = 15 * 1000;
const MEMO = /TapSwap (\S+): (\S+) (\S+) \(([^)]*)\) for (\S+) (\S+) \(([^)]*)\)\. Prices: CoinGecko/;

const cache = new Map();

const usdOf = text => (text.startsWith('$') ? Number(text.slice(1)) : null);

const parseMemo = memo => {
  const m = MEMO.exec(memo ?? '');
  if (!m) return null;
  return {
    offerId: m[1],
    give: { amount: m[2], symbol: m[3], usd: usdOf(m[4]) },
    get: { amount: m[5], symbol: m[6], usd: usdOf(m[7]) },
  };
};

const toSwap = (address, sig, tx, memo) => {
  const signers = tx.transaction.message.accountKeys.filter(k => k.signer).map(k => k.pubkey.toBase58());
  const taker = signers[0];
  const maker = signers.find(s => s !== taker) ?? null;
  const role = address === taker ? 'taker' : 'maker';
  return {
    signature: sig.signature,
    time: (sig.blockTime ?? tx.blockTime ?? 0) * 1000,
    offerId: memo.offerId,
    role,
    maker,
    taker,
    give: memo.give,
    get: memo.get,
    feeLamports: role === 'taker' ? tx.meta?.fee ?? null : 0,
  };
};

export const walletHistory = async address => {
  const owner = toPublicKey(address, 'wallet');
  const cached = cache.get(address);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.swaps;

  const connection = getConnection();
  const sigs = await connection.getSignaturesForAddress(owner, { limit: SCAN_LIMIT });
  const found = sigs.map(sig => ({ sig, memo: !sig.err && parseMemo(sig.memo) })).filter(x => x.memo);

  const txs = found.length
    ? await connection.getParsedTransactions(found.map(x => x.sig.signature), { maxSupportedTransactionVersion: 0 })
    : [];
  const swaps = found
    .map((x, i) => (txs[i] ? toSwap(address, x.sig, txs[i], x.memo) : null))
    .filter(s => s && (s.role === 'taker' || s.maker === address));
  const others = [...new Set(swaps.map(s => (s.role === 'maker' ? s.taker : s.maker)))];
  const seekers = new Map(await Promise.all(others.map(async a => [a, await isSeeker(a)])));
  swaps.forEach(s => (s.counterpartySeeker = seekers.get(s.role === 'maker' ? s.taker : s.maker) ?? null));

  cache.set(address, { at: Date.now(), swaps });
  return swaps;
};

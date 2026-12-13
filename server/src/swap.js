import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
  getExtensionTypes,
  unpackAccount,
  unpackMint,
} from '@solana/spl-token';
import {
  ComputeBudgetProgram,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  VersionedTransaction,
} from '@solana/web3.js';
import { getConnection } from './solana.js';
import { SIGNATURE_FEE_LAMPORTS, priorityFeeLamports } from './txRules.js';
import { WSOL, symbolOf } from './tokens.js';

const MEMO_PROGRAM = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
const PRIORITY_MICROLAMPORTS = 1_000;
const BLOCKED_EXTENSIONS = {
  [ExtensionType.TransferFeeConfig]: 'charges a fee on every transfer, so the receiver would get less than shown',
  [ExtensionType.TransferHook]: 'runs its own program on every transfer',
  [ExtensionType.NonTransferable]: 'cannot be transferred',
};

export const fail = (message, status = 400) => Object.assign(new Error(message), { status });

export const toPublicKey = (value, what) => {
  try {
    return new PublicKey(value);
  } catch {
    throw fail(`Invalid ${what} address`);
  }
};

const tokenCache = new Map();

export const tokenInfo = async mint => {
  if (mint === WSOL) return { mint, symbol: 'SOL', decimals: 9, programId: null, native: true };
  if (tokenCache.has(mint)) return tokenCache.get(mint);
  const address = toPublicKey(mint, 'token');
  const account = await getConnection().getAccountInfo(address);
  if (!account) throw fail(`Token ${mint} does not exist on this network`);
  const programId = account.owner;
  if (!programId.equals(TOKEN_PROGRAM_ID) && !programId.equals(TOKEN_2022_PROGRAM_ID)) throw fail(`${mint} is not a token`);
  const info = unpackMint(address, account, programId);
  for (const ext of getExtensionTypes(info.tlvData)) {
    if (BLOCKED_EXTENSIONS[ext]) throw fail(`This token ${BLOCKED_EXTENSIONS[ext]}, so TapSwap cannot swap it`);
  }
  const token = { mint, symbol: symbolOf(mint), decimals: info.decimals, programId, native: false };
  tokenCache.set(mint, token);
  return token;
};

export const toBaseUnits = (amount, decimals) => {
  const s = String(amount ?? '').trim();
  if (!/^\d+(\.\d+)?$/.test(s)) throw fail('Amounts must be positive numbers like 12.5');
  const [whole, frac = ''] = s.split('.');
  if (frac.replace(/0+$/, '').length > decimals) throw fail(`This token allows at most ${decimals} decimals`);
  const raw = BigInt(whole + frac.padEnd(decimals, '0').slice(0, decimals));
  if (raw <= 0n) throw fail('Amounts must be more than zero');
  return raw;
};

export const toUiAmount = (raw, decimals) => {
  if (!decimals) return raw.toString();
  const s = raw.toString().padStart(decimals + 1, '0');
  const frac = s.slice(-decimals).replace(/0+$/, '');
  return frac ? `${s.slice(0, -decimals)}.${frac}` : s.slice(0, -decimals);
};

const label = token => token.symbol ?? `${token.mint.slice(0, 4)}…`;
export const describeSide = (token, raw) => `${toUiAmount(raw, token.decimals)} ${label(token)}`;

const tokenAccount = (token, owner) => getAssociatedTokenAddressSync(new PublicKey(token.mint), owner, true, token.programId);

export const balanceOf = async (owner, token) => {
  const connection = getConnection();
  if (token.native) return BigInt(await connection.getBalance(owner));
  const address = tokenAccount(token, owner);
  const account = await connection.getAccountInfo(address);
  return account ? unpackAccount(address, account, token.programId).amount : 0n;
};

export const walletBalances = async address => {
  const owner = toPublicKey(address, 'wallet');
  const connection = getConnection();
  const [lamports, ...lists] = await Promise.all([
    connection.getBalance(owner),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID }),
    connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID }),
  ]);
  const byMint = new Map();
  for (const { account } of lists.flatMap(l => l.value)) {
    const info = account.data.parsed.info;
    const raw = BigInt(info.tokenAmount.amount);
    if (raw === 0n) continue;
    const prev = byMint.get(info.mint);
    byMint.set(info.mint, { mint: info.mint, decimals: info.tokenAmount.decimals, raw: (prev?.raw ?? 0n) + raw });
  }
  const tokens = [...byMint.values()]
    .map(t => ({ ...t, symbol: symbolOf(t.mint) }))
    .sort((a, b) => (a.symbol ? 0 : 1) - (b.symbol ? 0 : 1) || (a.symbol ?? a.mint).localeCompare(b.symbol ?? b.mint));
  return [{ mint: WSOL, symbol: 'SOL', decimals: 9, raw: BigInt(lamports) }, ...tokens].map(t => ({
    ...t,
    amount: toUiAmount(t.raw, t.decimals),
    raw: t.raw.toString(),
  }));
};

const rentCache = new Map();
const rentFor = async size => {
  if (!rentCache.has(size)) rentCache.set(size, await getConnection().getMinimumBalanceForRentExemption(size));
  return rentCache.get(size);
};

const legInstructions = async (token, raw, from, to, payer) => {
  if (token.native) return { ixs: [SystemProgram.transfer({ fromPubkey: from, toPubkey: to, lamports: raw })], rent: 0, units: 1_000 };
  const mint = new PublicKey(token.mint);
  const source = tokenAccount(token, from);
  const destination = tokenAccount(token, to);
  const ixs = [];
  let rent = 0;
  let units = 12_000;
  if (!(await getConnection().getAccountInfo(destination))) {
    ixs.push(createAssociatedTokenAccountIdempotentInstruction(payer, destination, to, mint, token.programId));
    rent = await rentFor(token.programId.equals(TOKEN_2022_PROGRAM_ID) ? 170 : 165);
    units += 40_000;
  }
  ixs.push(createTransferCheckedInstruction(source, mint, destination, from, raw, token.decimals, [], token.programId));
  return { ixs, rent, units };
};

const usd = n => (n == null ? '?' : n >= 1 ? `$${n.toFixed(2)}` : `$${n.toPrecision(2)}`);

export const buildSwap = async ({ offerId, maker, taker, give, get, prices = {} }) => {
  const connection = getConnection();
  const [makerHas, takerHas, takerLamports] = await Promise.all([
    balanceOf(maker, give.token),
    balanceOf(taker, get.token),
    connection.getBalance(taker),
  ]);
  if (makerHas < give.raw) throw fail(`The maker has only ${describeSide(give.token, makerHas)}, not ${describeSide(give.token, give.raw)}`, 409);
  if (takerHas < get.raw) throw fail(`You have only ${describeSide(get.token, takerHas)}, not ${describeSide(get.token, get.raw)}`, 409);

  const out = await legInstructions(give.token, give.raw, maker, taker, taker);
  const back = await legInstructions(get.token, get.raw, taker, maker, taker);

  const giveUsd = prices[give.token.mint]?.usd != null ? prices[give.token.mint].usd * Number(toUiAmount(give.raw, give.token.decimals)) : null;
  const getUsd = prices[get.token.mint]?.usd != null ? prices[get.token.mint].usd * Number(toUiAmount(get.raw, get.token.decimals)) : null;
  const memo = `TapSwap ${offerId}: ${describeSide(give.token, give.raw)} (${usd(giveUsd)}) for ${describeSide(get.token, get.raw)} (${usd(getUsd)}). Prices: CoinGecko`;

  const units = 10_000 + out.units + back.units + 50_000;
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  const tx = new Transaction({ feePayer: taker, blockhash, lastValidBlockHeight }).add(
    ComputeBudgetProgram.setComputeUnitLimit({ units }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: PRIORITY_MICROLAMPORTS }),
    ...out.ixs,
    ...back.ixs,
    new TransactionInstruction({ programId: MEMO_PROGRAM, keys: [], data: Buffer.from(memo) }),
  );

  const feeLamports = 2 * SIGNATURE_FEE_LAMPORTS + priorityFeeLamports(tx);
  const rentLamports = out.rent + back.rent;
  const takerNeeds = BigInt(feeLamports + rentLamports) + (get.token.native ? get.raw : 0n);
  if (BigInt(takerLamports) < takerNeeds) {
    throw fail(`You need ${Number(takerNeeds) / LAMPORTS_PER_SOL} SOL for this swap and its fees, and have ${takerLamports / LAMPORTS_PER_SOL}`, 409);
  }

  const sim = await connection.simulateTransaction(new VersionedTransaction(tx.compileMessage()), { sigVerify: false });
  if (sim.value.err) {
    console.log(`[offer ${offerId}] simulation failed:`, JSON.stringify(sim.value.err), sim.value.logs?.slice(-5));
    throw fail(`This swap would fail on chain (${JSON.stringify(sim.value.err)})`, 409);
  }

  return { tx, blockhash, lastValidBlockHeight, feeLamports, rentLamports, memo, receipt: { giveUsd, getUsd } };
};

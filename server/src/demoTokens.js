import { createAssociatedTokenAccountIdempotentInstruction, createMintToCheckedInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import devnetMints from './devnet-tokens.json' with { type: 'json' };
import { getConnection, getDemoWallet } from './solana.js';

export const DEMO_TOKENS = [
  { symbol: 'SKR', decimals: 6, stock: 100_000, pack: 1_000 },
  { symbol: 'USDC', decimals: 6, stock: 10_000, pack: 100 },
  { symbol: 'BONK', decimals: 5, stock: 1_000_000_000, pack: 10_000_000 },
];

const PACK_SOL = 0.05 * LAMPORTS_PER_SOL;
const LOW_SOL = 0.02 * LAMPORTS_PER_SOL;
const DEMO_WALLET_RESERVE = 0.2 * LAMPORTS_PER_SOL;
const CLAIM_EVERY_MS = 24 * 60 * 60 * 1000;
const PACKS_PER_DAY = 200;

export const units = (t, amount) => BigInt(amount) * 10n ** BigInt(t.decimals);

export const mintToInstructions = (payer, owner, amountOf) =>
  DEMO_TOKENS.flatMap(t => {
    const amount = amountOf(t);
    if (amount <= 0n) return [];
    const ata = getAssociatedTokenAddressSync(t.mint, owner);
    return [
      createAssociatedTokenAccountIdempotentInstruction(payer, ata, owner, t.mint),
      createMintToCheckedInstruction(t.mint, ata, payer, amount, t.decimals),
    ];
  });

const httpError = (status, message) => Object.assign(new Error(message), { status });

const claims = new Map();
let day = { start: 0, count: 0 };

export const sendStarterPack = async address => {
  let owner;
  try {
    owner = new PublicKey(address);
  } catch {
    throw httpError(400, 'Invalid wallet address');
  }
  const demo = getDemoWallet();
  if (!demo || DEMO_TOKENS.some(t => !devnetMints[t.symbol])) throw httpError(503, 'Demo tokens are not set up on this server');

  const now = Date.now();
  const last = claims.get(owner.toBase58());
  if (last && now - last < CLAIM_EVERY_MS) throw httpError(429, 'This wallet already got demo tokens today');
  if (now - day.start > CLAIM_EVERY_MS) day = { start: now, count: 0 };
  if (day.count >= PACKS_PER_DAY) throw httpError(503, 'Demo tokens are out for today');
  claims.set(owner.toBase58(), now);
  day.count += 1;

  try {
    const connection = getConnection();
    const [ownerLamports, demoLamports] = await Promise.all([connection.getBalance(owner), connection.getBalance(demo.publicKey)]);
    const sol = ownerLamports < LOW_SOL && demoLamports > DEMO_WALLET_RESERVE + PACK_SOL ? PACK_SOL : 0;
    if (demoLamports < DEMO_WALLET_RESERVE / 4) throw httpError(503, 'Demo tokens are out for today');

    for (const t of DEMO_TOKENS) t.mint ??= new PublicKey(devnetMints[t.symbol]);
    const tx = new Transaction().add(...mintToInstructions(demo.publicKey, owner, t => units(t, t.pack)));
    if (sol) tx.add(SystemProgram.transfer({ fromPubkey: demo.publicKey, toPubkey: owner, lamports: sol }));
    const signature = await sendAndConfirmTransaction(connection, tx, [demo]);
    console.log(`starter pack to ${owner.toBase58()}: ${signature}`);
    return {
      signature,
      tokens: DEMO_TOKENS.map(t => ({ symbol: `demo-${t.symbol}`, amount: String(t.pack) })),
      sol: sol / LAMPORTS_PER_SOL,
    };
  } catch (e) {
    claims.delete(owner.toBase58());
    day.count -= 1;
    throw e;
  }
};

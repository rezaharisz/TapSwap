import 'dotenv/config';
import { createAssociatedTokenAccountIdempotentInstruction, createMintToCheckedInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { getConnection, getDemoWallet, isDevnet } from '../src/solana.js';
import devnetMints from '../src/devnet-tokens.json' with { type: 'json' };

const SERVER = process.env.SERVER_URL ?? `http://localhost:${process.env.PORT ?? 8787}`;
const BONK = devnetMints.BONK;
const USDC = devnetMints.USDC;

const fail = message => {
  console.error(`\nFAILED: ${message}`);
  process.exit(1);
};
if (!isDevnet()) fail('RPC_URL is not devnet.');
const demo = getDemoWallet();
if (!demo) fail('No demo wallet. Run `npm run demo-wallet` first.');
const connection = getConnection();

const api = async (method, path, { body, key, expect = 200 } = {}) => {
  const res = await fetch(`${SERVER}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(key ? { 'x-offer-key': key } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status !== expect) fail(`${method} ${path} returned ${res.status} (expected ${expect}): ${data.error ?? JSON.stringify(data)}`);
  return data;
};

const sign = (base64, signer) => {
  const tx = Transaction.from(Buffer.from(base64, 'base64'));
  tx.partialSign(signer);
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64');
};

const tokenBalance = async (owner, mint) => {
  const r = await connection.getTokenAccountBalance(getAssociatedTokenAddressSync(new PublicKey(mint), owner)).catch(() => null);
  return r ? Number(r.value.uiAmountString) : 0;
};
const expectEqual = (what, actual, expected) => {
  if (Math.abs(actual - expected) > 1e-9) fail(`${what} is ${actual}, expected ${expected}`);
  console.log(`  ok  ${what} = ${Number(actual.toFixed(9))}`);
};

try {
  await api('GET', '/health');
} catch {
  fail(`No server at ${SERVER}. Start it with npm run dev.`);
}

const alice = Keypair.generate();
console.log(`Throwaway wallet: ${alice.publicKey.toBase58()}`);
const aliceBonk = getAssociatedTokenAddressSync(new PublicKey(BONK), alice.publicKey);
await sendAndConfirmTransaction(
  connection,
  new Transaction().add(
    SystemProgram.transfer({ fromPubkey: demo.publicKey, toPubkey: alice.publicKey, lamports: 0.02 * LAMPORTS_PER_SOL }),
    createAssociatedTokenAccountIdempotentInstruction(demo.publicKey, aliceBonk, alice.publicKey, new PublicKey(BONK)),
    createMintToCheckedInstruction(new PublicKey(BONK), aliceBonk, demo.publicKey, 1_000_000n * 10n ** 5n, 5),
  ),
  [demo],
);
console.log('Funded it with 0.02 SOL and 1,000,000 demo-BONK.\n');

console.log('1. Person to person: throwaway makes, demo wallet takes');
const demoBonkBefore = await tokenBalance(demo.publicKey, BONK);
const demoUsdcBefore = await tokenBalance(demo.publicKey, USDC);

const made = await api('POST', '/offers', {
  body: { maker: alice.publicKey.toBase58(), give: { mint: BONK, amount: '1000000' }, get: { mint: USDC, amount: '6' } },
});
console.log(`  offer ${made.id} open, QR ${made.qr}`);

const scanned = await api('GET', `/offers/qr?text=${encodeURIComponent(made.qr)}`);
const preview = await api('GET', `/offers/${scanned.id}?nonce=${scanned.nonce}`);
console.log(`  taker sees: ${preview.give.amount} ${preview.give.symbol} for ${preview.get.amount} ${preview.get.symbol}`);

const joined = await api('POST', `/offers/${scanned.id}/accept`, { body: { nonce: scanned.nonce, taker: demo.publicKey.toBase58() } });
console.log(`  taker joined: ${joined.status}, fee ${joined.fee.feeLamports} + rent ${joined.fee.rentLamports} lamports`);
await api('POST', `/offers/${scanned.id}/accept`, { body: { nonce: scanned.nonce, taker: demo.publicKey.toBase58() }, expect: 409 });
await api('GET', `/offers/${scanned.id}?nonce=${scanned.nonce}`, { expect: 410 });
console.log('  ok  a second scanner is refused');

const forMaker = await api('GET', `/offers/${made.id}`, { key: made.key });
if (forMaker.status !== 'awaiting_maker') fail(`maker sees ${forMaker.status}`);
await api('POST', `/offers/${made.id}/maker-signature`, { key: joined.key, body: { transaction: sign(forMaker.transaction, alice) }, expect: 403 });
const makerSigned = await api('POST', `/offers/${made.id}/maker-signature`, { key: made.key, body: { transaction: sign(forMaker.transaction, alice) } });
console.log(`  maker signed: ${makerSigned.status}`);

const forTaker = await api('GET', `/offers/${made.id}`, { key: joined.key });
const filled = await api('POST', `/offers/${made.id}/taker-signature`, { key: joined.key, body: { transaction: sign(forTaker.transaction, demo) } });
console.log(`  ${filled.status}: https://explorer.solana.com/tx/${filled.signature}?cluster=devnet`);

expectEqual('throwaway demo-BONK', await tokenBalance(alice.publicKey, BONK), 0);
expectEqual('throwaway demo-USDC', await tokenBalance(alice.publicKey, USDC), 6);
expectEqual('demo wallet demo-BONK change', (await tokenBalance(demo.publicKey, BONK)) - demoBonkBefore, 1_000_000);
expectEqual('demo wallet demo-USDC change', (await tokenBalance(demo.publicKey, USDC)) - demoUsdcBefore, -6);
await api('GET', `/offers/${made.id}?nonce=${made.nonce}`, { expect: 410 });
console.log('  ok  the old QR now says the offer was used\n');

console.log('2. Demo counterparty: throwaway takes a standing offer');
const { offers } = await api('GET', '/demo/offers');
for (const o of offers) console.log(`  listed ${o.id}: ${o.give.amount} ${o.give.symbol} for ${o.get.amount} ${o.get.symbol}`);
const pick = offers.find(o => o.get.mint === USDC && Number(o.get.amount) <= 6) ?? fail('No demo offer asks for 6 demo-USDC or less (no CoinGecko price?)');
for (const round of [1, 2]) {
  const usdcBefore = await tokenBalance(alice.publicKey, USDC);
  const gotBefore = await tokenBalance(alice.publicKey, pick.give.mint);
  const taken = await api('POST', `/demo/offers/${pick.id}/take`, { body: { taker: alice.publicKey.toBase58(), getAmount: pick.get.amount } });
  console.log(`  round ${round}: took ${pick.id}: ${taken.status} (server signed as maker), rent ${taken.fee.rentLamports} lamports`);
  const done = await api('POST', `/offers/${taken.id}/taker-signature`, { key: taken.key, body: { transaction: sign(taken.transaction, alice) } });
  console.log(`  ${done.status}: https://explorer.solana.com/tx/${done.signature}?cluster=devnet`);
  expectEqual('throwaway demo-USDC change', (await tokenBalance(alice.publicKey, USDC)) - usdcBefore, -Number(pick.get.amount));
  expectEqual(`throwaway ${pick.give.symbol} change`, (await tokenBalance(alice.publicKey, pick.give.mint)) - gotBefore, Number(pick.give.amount));
}

console.log('\nAll swaps worked.');

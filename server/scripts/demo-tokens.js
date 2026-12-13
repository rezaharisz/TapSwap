import 'dotenv/config';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createAssociatedTokenAccountIdempotentInstruction, createMint, createMintToCheckedInstruction, getAccount, getAssociatedTokenAddressSync, getMint } from '@solana/spl-token';
import { LAMPORTS_PER_SOL, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { getConnection, getDemoWallet, isDevnet } from '../src/solana.js';

const TOKENS = [
  { symbol: 'SKR', decimals: 6, stock: 100_000, pack: 1_000 },
  { symbol: 'USDC', decimals: 6, stock: 10_000, pack: 100 },
  { symbol: 'BONK', decimals: 5, stock: 1_000_000_000, pack: 10_000_000 },
];

const jsonPath = fileURLToPath(new URL('../src/devnet-tokens.json', import.meta.url));
const fail = message => {
  console.error(message);
  process.exit(1);
};

if (!isDevnet()) fail('RPC_URL is not devnet. Demo tokens are devnet only.');
const demo = getDemoWallet();
if (!demo) fail('No demo wallet. Run `npm run demo-wallet` first.');

const connection = getConnection();
const balance = await connection.getBalance(demo.publicKey);
console.log(`Demo wallet ${demo.publicKey.toBase58()}: ${balance / LAMPORTS_PER_SOL} SOL`);
if (balance < 0.05 * LAMPORTS_PER_SOL) fail('The demo wallet needs at least 0.05 devnet SOL (https://faucet.solana.com).');

const args = process.argv.slice(2);
const recipients = [];
if (args[0] === 'send') {
  for (const a of args.slice(1)) {
    try {
      recipients.push(new PublicKey(a));
    } catch {
      fail(`Not a wallet address: ${a}`);
    }
  }
  if (!recipients.length) fail('Usage: npm run demo-tokens -- send <address> [<address> ...]');
} else if (args.length) fail(`Unknown argument: ${args[0]}`);

const saved = JSON.parse(readFileSync(jsonPath, 'utf8'));
for (const t of TOKENS) {
  if (saved[t.symbol]) {
    t.mint = new PublicKey(saved[t.symbol]);
    const info = await getMint(connection, t.mint).catch(() => null);
    if (!info) fail(`demo-${t.symbol} ${t.mint.toBase58()} is not on devnet (was devnet reset?). Clear it in src/devnet-tokens.json to create a new one.`);
    if (!info.mintAuthority?.equals(demo.publicKey)) fail(`The demo wallet is not the mint authority of demo-${t.symbol}.`);
    continue;
  }
  t.mint = await createMint(connection, demo, demo.publicKey, null, t.decimals);
  saved[t.symbol] = t.mint.toBase58();
  writeFileSync(jsonPath, JSON.stringify(saved, null, 2) + '\n');
  console.log(`Created demo-${t.symbol}: ${saved[t.symbol]}`);
}

const units = (t, amount) => BigInt(amount) * 10n ** BigInt(t.decimals);

const mintTo = async (owner, amountOf) => {
  const tx = new Transaction();
  for (const t of TOKENS) {
    const amount = amountOf(t);
    if (amount <= 0n) continue;
    const ata = getAssociatedTokenAddressSync(t.mint, owner);
    tx.add(
      createAssociatedTokenAccountIdempotentInstruction(demo.publicKey, ata, owner, t.mint),
      createMintToCheckedInstruction(t.mint, ata, demo.publicKey, amount, t.decimals),
    );
  }
  if (!tx.instructions.length) return null;
  return sendAndConfirmTransaction(connection, tx, [demo]);
};

const balanceOf = async (t, owner) => {
  const account = await getAccount(connection, getAssociatedTokenAddressSync(t.mint, owner)).catch(() => null);
  return account?.amount ?? 0n;
};

const stockBalances = new Map();
for (const t of TOKENS) stockBalances.set(t, await balanceOf(t, demo.publicKey));
const topUp = await mintTo(demo.publicKey, t => {
  const missing = units(t, t.stock) - stockBalances.get(t);
  return missing > 0n ? missing : 0n;
});
console.log(topUp ? `Topped up the demo wallet's stock: ${topUp}` : "The demo wallet's stock is full.");

for (const owner of recipients) {
  const signature = await mintTo(owner, t => units(t, t.pack));
  console.log(`Sent ${TOKENS.map(t => `${t.pack.toLocaleString('en-US')} demo-${t.symbol}`).join(', ')} to ${owner.toBase58()}: ${signature}`);
}

console.log('\nDemo wallet balances:');
for (const t of TOKENS) {
  const amount = await balanceOf(t, demo.publicKey);
  console.log(`  demo-${t.symbol.padEnd(4)} ${(Number(amount) / 10 ** t.decimals).toLocaleString('en-US').padStart(16)}  ${t.mint.toBase58()}`);
}

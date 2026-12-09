// Creates the demo wallet if missing and shows its devnet balance. Add `-- airdrop` to ask the faucet for 1 SOL.
import 'dotenv/config';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getConnection, getDemoWallet, isDevnet } from '../src/solana.js';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));

let wallet = getDemoWallet();
if (!wallet) {
  wallet = Keypair.generate();
  const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
  const line = `DEMO_WALLET_SECRET=${JSON.stringify(Array.from(wallet.secretKey))}\n`;
  appendFileSync(envPath, (existing && !existing.endsWith('\n') ? '\n' : '') + line);
  console.log('Created a demo wallet and saved its key to server/.env (DEMO_WALLET_SECRET).');
}

const address = wallet.publicKey.toBase58();
console.log(`Demo wallet: ${address}`);

if (!isDevnet()) {
  console.log('RPC_URL is not devnet; not checking the balance.');
  process.exit(0);
}

const connection = getConnection();
if (process.argv.includes('airdrop')) {
  try {
    const signature = await connection.requestAirdrop(wallet.publicKey, LAMPORTS_PER_SOL);
    await connection.confirmTransaction(signature, 'confirmed');
    console.log('Airdrop of 1 SOL confirmed.');
  } catch (e) {
    console.log(`Airdrop failed (${e.message}). Use https://faucet.solana.com with the address above.`);
  }
}

const balance = await connection.getBalance(wallet.publicKey);
console.log(`Balance: ${balance / LAMPORTS_PER_SOL} SOL (devnet)`);
if (balance === 0) console.log('Fund it at https://faucet.solana.com: the signing test (maker role) pays fees from it.');

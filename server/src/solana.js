import { Connection, Keypair } from '@solana/web3.js';

let connection = null;
export const getConnection = () => {
  connection ??= new Connection(process.env.RPC_URL ?? 'https://api.devnet.solana.com', 'confirmed');
  return connection;
};

export const isDevnet = () => /devnet/i.test(process.env.RPC_URL ?? 'devnet');

let demoWallet;
export const getDemoWallet = () => {
  if (demoWallet !== undefined) return demoWallet;
  const raw = process.env.DEMO_WALLET_SECRET?.trim();
  demoWallet = raw ? Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw))) : null;
  return demoWallet;
};

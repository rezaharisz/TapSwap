import { address, createSolanaRpc } from '@solana/kit';
import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token';

// SGT lives on mainnet only; wallet addresses are the same on every cluster.
const RPC_URL = process.env.SEEKER_RPC_URL ?? 'https://api.mainnet-beta.solana.com';
const TTL_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 5000;

let rpc = null;
const cache = new Map();

const lookup = async owner => {
  rpc ??= createSolanaRpc(RPC_URL);
  try {
    return await hasSeekerGenesisToken(rpc, address(owner), { abortSignal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    console.warn(`Seeker check failed for ${owner}:`, e?.message);
    return null;
  }
};

export const isSeeker = owner => {
  const hit = cache.get(owner);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = lookup(owner).then(result => {
    if (result === null) cache.delete(owner);
    return result;
  });
  cache.set(owner, { at: Date.now(), value });
  return value;
};

import devnetMints from './devnet-tokens.json' with { type: 'json' };

export const WSOL = 'So11111111111111111111111111111111111111112';

export const FEATURED_TOKENS = [
  { symbol: 'SKR', coinId: 'seeker', mint: 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3', decimals: 6 },
  { symbol: 'SOL', coinId: 'solana', mint: WSOL, decimals: 9 },
  { symbol: 'USDC', coinId: 'usd-coin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  { symbol: 'BONK', coinId: 'bonk', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', decimals: 5 },
].map(t => ({ ...t, devnetMint: t.mint === WSOL ? WSOL : (devnetMints[t.symbol] ?? null) }));

export const priceMintOf = mint => FEATURED_TOKENS.find(t => t.devnetMint === mint)?.mint ?? mint;

export const symbolOf = mint => {
  const t = FEATURED_TOKENS.find(f => f.mint === mint || f.devnetMint === mint);
  if (!t) return null;
  return t.devnetMint === mint && t.mint !== mint ? `demo-${t.symbol}` : t.symbol;
};

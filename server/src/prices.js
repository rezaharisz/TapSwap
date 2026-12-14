import * as cg from './coingecko.js';
import { FEATURED_TOKENS, priceMintOf } from './tokens.js';

export const idrPerUsd = async () => {
  const p = (await cg.simplePrices(['usd-coin']))['usd-coin'];
  return p?.usd && p?.idr ? p.idr / p.usd : null;
};

export const pricesFor = async mints => {
  const priceMints = mints.map(priceMintOf);
  const [prices, rate] = await Promise.all([cg.tokenPrices([...new Set(priceMints)]), idrPerUsd()]);
  const missing = FEATURED_TOKENS.filter(t => priceMints.includes(t.mint) && !prices[t.mint]);
  if (missing.length) {
    const coins = await cg.simplePrices(missing.map(t => t.coinId));
    for (const t of missing) if (coins[t.coinId]?.usd != null) prices[t.mint] = { usd: coins[t.coinId].usd };
  }
  return Object.fromEntries(
    mints.map((mint, i) => {
      const p = prices[priceMints[i]];
      return [mint, p ? { ...p, idr: rate && p.usd != null ? p.usd * rate : null, priceMint: priceMints[i] } : null];
    }),
  );
};

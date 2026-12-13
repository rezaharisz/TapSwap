import * as cg from './coingecko.js';
import { priceMintOf } from './tokens.js';

export const idrPerUsd = async () => {
  const p = (await cg.simplePrices(['usd-coin']))['usd-coin'];
  return p?.usd && p?.idr ? p.idr / p.usd : null;
};

export const pricesFor = async mints => {
  const priceMints = mints.map(priceMintOf);
  const [prices, rate] = await Promise.all([cg.tokenPrices([...new Set(priceMints)]), idrPerUsd()]);
  return Object.fromEntries(
    mints.map((mint, i) => {
      const p = prices[priceMints[i]];
      return [mint, p ? { ...p, idr: rate && p.usd != null ? p.usd * rate : null, priceMint: priceMints[i] } : null];
    }),
  );
};

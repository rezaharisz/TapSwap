// Day-1 check: every CoinGecko call the app relies on works with our key, for SKR and two more tokens.
// Run: npm run check:coingecko
import 'dotenv/config';
import * as cg from '../src/coingecko.js';
import { assessToken, trustedPools } from '../src/safety.js';
import { FEATURED_TOKENS } from '../src/tokens.js';

const fmt = n => (n == null ? '-' : Number(n).toLocaleString('en-US', { maximumFractionDigits: 6 }));

console.log('ping:', (await cg.ping()).gecko_says);

const prices = await cg.simplePrices(FEATURED_TOKENS.map(t => t.coinId));
for (const t of FEATURED_TOKENS) console.log(`${t.symbol.padEnd(5)} $${fmt(prices[t.coinId]?.usd)}  Rp${fmt(prices[t.coinId]?.idr)}`);

for (const t of FEATURED_TOKENS.filter(x => x.symbol !== 'SOL')) {
  const [info, pools] = await Promise.all([cg.tokenInfo(t.mint), cg.tokenPools(t.mint)]);
  const safety = assessToken(info, pools);
  console.log(`\n${t.symbol}: safety ${safety.level.toUpperCase()} (listed: ${safety.listed})`);
  for (const ch of safety.checks) console.log(`  ${ch.id.padEnd(16)} ${ch.level.padEnd(6)} ${fmt(ch.value)}`);
  const top = trustedPools(t.mint, pools)[0];
  if (top) {
    const [candles, trades] = await Promise.all([cg.poolOhlcv(top.address, { limit: 24 }), cg.poolTrades(top.address)]);
    console.log(`  top pool ${top.name}: liquidity $${fmt(top.liquidityUsd)}, ${candles.length} candles, ${trades.length} trades`);
  }
}
const holders = await cg.topHolders(FEATURED_TOKENS[0].mint);
console.log(`\nSKR top holder owns ${fmt(holders[0]?.pct)}%`);

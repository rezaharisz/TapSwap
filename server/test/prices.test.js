import { mock, test } from 'node:test';
import assert from 'node:assert/strict';

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SKR = 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3';
const LONG_TAIL = 'Long1111111111111111111111111111111111111111';

let onchain = {};
const coinCalls = [];
mock.module('../src/coingecko.js', {
  exports: {
    tokenPrices: async addresses => Object.fromEntries(addresses.map(a => [a, onchain[a] ?? null])),
    simplePrices: async ids => {
      coinCalls.push(ids);
      const coins = { 'usd-coin': { usd: 0.9997, idr: 18_000, change24hPct: 0 }, seeker: { usd: 0.0084, idr: 150, change24hPct: 1 } };
      return Object.fromEntries(ids.map(id => [id, coins[id] ?? null]));
    },
  },
});

const { pricesFor } = await import('../src/prices.js');
const { FEATURED_TOKENS, priceMintOf, symbolOf } = await import('../src/tokens.js');
const demoUsdc = FEATURED_TOKENS.find(t => t.symbol === 'USDC').devnetMint;

test('a demo mint is priced as its mainnet token', async () => {
  onchain = { [USDC]: { usd: 1 } };
  const prices = await pricesFor([demoUsdc]);
  assert.equal(prices[demoUsdc].usd, 1);
  assert.equal(prices[demoUsdc].priceMint, USDC);
});

test('IDR comes from the USDC rate', async () => {
  onchain = { [SKR]: { usd: 0.01 } };
  const prices = await pricesFor([SKR]);
  assert.ok(Math.abs(prices[SKR].idr - 0.01 * (18_000 / 0.9997)) < 1e-9);
});

test('a featured token without an onchain price falls back to its coin price', async () => {
  onchain = { [SKR]: { usd: 0.0083 } };
  const prices = await pricesFor([demoUsdc, SKR]);
  assert.equal(prices[demoUsdc].usd, 0.9997);
  assert.equal(prices[SKR].usd, 0.0083);
});

test('no fallback call when every onchain price is there', async () => {
  onchain = { [USDC]: { usd: 1 } };
  coinCalls.length = 0;
  await pricesFor([USDC]);
  assert.deepEqual(coinCalls, [['usd-coin']]);
});

test('a token that is not featured gets no fallback', async () => {
  onchain = {};
  const prices = await pricesFor([LONG_TAIL]);
  assert.equal(prices[LONG_TAIL], null);
});

test('symbols and price mints for featured and demo tokens', () => {
  assert.equal(priceMintOf(demoUsdc), USDC);
  assert.equal(priceMintOf(LONG_TAIL), LONG_TAIL);
  assert.equal(symbolOf(USDC), 'USDC');
  assert.equal(symbolOf(demoUsdc), 'demo-USDC');
  assert.equal(symbolOf(LONG_TAIL), null);
  assert.equal(FEATURED_TOKENS[0].symbol, 'SKR');
});

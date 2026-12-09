// TapSwap API. For now: the CoinGecko relay the app uses for prices, the safety card and charts.
// Coming next (draft section 11): offer store, swap transaction builder, demo counterparty.
import 'dotenv/config';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import * as cg from './coingecko.js';
import { assessToken, trustedPools } from './safety.js';
import { priceBand } from './pricing.js';
import { FEATURED_TOKENS, priceMintOf } from './tokens.js';
import { isDevnet } from './solana.js';
import { finishSigningTest, startSigningTest } from './signingTest.js';

const port = Number(process.env.PORT ?? 8787);
const MAX_MINTS_PER_CALL = 30;
// Every market response carries this, so the app can show the CoinGecko credit next to the data.
const ATTRIBUTION = { source: 'CoinGecko', url: 'https://www.coingecko.com' };

const app = new Hono();
app.use('*', cors());

const httpError = (status, message) => Object.assign(new Error(message), { status });

app.onError((err, c) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  return c.json({ error: err.message }, status);
});

// --- helpers ---------------------------------------------------------------

const BASE58_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const need = (cond, msg) => {
  if (!cond) throw httpError(400, msg);
};
const mintParam = c => {
  const mint = c.req.param('mint');
  need(BASE58_ADDRESS.test(mint), 'Invalid token address');
  return mint;
};
const mintList = raw => {
  const mints = [...new Set(String(raw ?? '').split(',').map(s => s.trim()).filter(Boolean))];
  need(mints.length > 0, 'mints is required');
  need(mints.length <= MAX_MINTS_PER_CALL, `At most ${MAX_MINTS_PER_CALL} mints per call`);
  need(mints.every(m => BASE58_ADDRESS.test(m)), 'Invalid token address in mints');
  return mints;
};
const market = (c, data) => c.json({ ...data, attribution: ATTRIBUTION });

/** IDR per USD, from CoinGecko's USDC price in both currencies. */
const idrPerUsd = async () => {
  const p = (await cg.simplePrices(['usd-coin']))['usd-coin'];
  return p?.usd && p?.idr ? p.idr / p.usd : null;
};

/** USD (and IDR) price per mint. Devnet demo mints are priced as the mainnet token they stand for. */
const pricesFor = async mints => {
  const priceMints = mints.map(priceMintOf);
  const [prices, rate] = await Promise.all([cg.tokenPrices([...new Set(priceMints)]), idrPerUsd()]);
  return Object.fromEntries(
    mints.map((mint, i) => {
      const p = prices[priceMints[i]];
      return [mint, p ? { ...p, idr: rate && p.usd != null ? p.usd * rate : null, priceMint: priceMints[i] } : null];
    }),
  );
};

// --- routes ----------------------------------------------------------------

app.get('/health', c => c.json({ ok: true }));

// Featured tokens (SKR first) with USD and IDR price.
app.get('/market/featured', async c => {
  const prices = await cg.simplePrices(FEATURED_TOKENS.map(t => t.coinId));
  return market(c, { tokens: FEATURED_TOKENS.map(t => ({ ...t, price: prices[t.coinId] })) });
});

// Prices by mint address: GET /market/prices?mints=a,b,c
app.get('/market/prices', async c => market(c, { prices: await pricesFor(mintList(c.req.query('mints'))) }));

app.get('/market/search', async c => {
  const q = (c.req.query('q') ?? '').trim();
  need(q.length >= 2, 'q must be at least 2 characters');
  return market(c, { coins: await cg.search(q) });
});

// Everything the safety card and token header need, in one call.
app.get('/market/tokens/:mint', async c => {
  const mint = mintParam(c);
  const priceMint = priceMintOf(mint);
  const [info, pools, prices] = await Promise.all([cg.tokenInfo(priceMint), cg.tokenPools(priceMint), pricesFor([mint])]);
  return market(c, {
    mint,
    priceMint,
    token: info,
    price: prices[mint],
    safety: assessToken(info, pools),
    // Trusted pairs only; the first one is the pool for the 24h chart and recent trades.
    pools: trustedPools(priceMint, pools).slice(0, 5),
  });
});

app.get('/market/tokens/:mint/holders', async c => {
  const mint = priceMintOf(mintParam(c));
  return market(c, { holders: await cg.topHolders(mint) });
});

app.get('/market/pools/:pool/ohlcv', async c => {
  const pool = c.req.param('pool');
  need(BASE58_ADDRESS.test(pool), 'Invalid pool address');
  const timeframe = c.req.query('timeframe') ?? 'hour';
  need(cg.OHLCV_TIMEFRAMES.includes(timeframe), `timeframe must be one of ${cg.OHLCV_TIMEFRAMES.join(', ')}`);
  const limit = Math.min(Math.max(Number(c.req.query('limit') ?? 24) || 24, 1), 1000);
  return market(c, { candles: await cg.poolOhlcv(pool, { timeframe, limit }) });
});

app.get('/market/pools/:pool/trades', async c => {
  const pool = c.req.param('pool');
  need(BASE58_ADDRESS.test(pool), 'Invalid pool address');
  return market(c, { trades: await cg.poolTrades(pool) });
});

// Price band for an offer: GET /market/quote?give=<mint>&giveAmount=1000&get=<mint>&getAmount=8
// Amounts are in whole tokens (UI amounts), not base units.
app.get('/market/quote', async c => {
  const q = c.req.query();
  need(BASE58_ADDRESS.test(q.give ?? '') && BASE58_ADDRESS.test(q.get ?? ''), 'give and get must be token addresses');
  const giveAmount = Number(q.giveAmount);
  const getAmount = Number(q.getAmount);
  need(giveAmount > 0 && getAmount > 0, 'giveAmount and getAmount must be positive numbers');
  const prices = await pricesFor([q.give, q.get]);
  const giveUsd = prices[q.give]?.usd != null ? prices[q.give].usd * giveAmount : null;
  const getUsd = prices[q.get]?.usd != null ? prices[q.get].usd * getAmount : null;
  return market(c, { giveUsd, getUsd, band: priceBand(giveUsd, getUsd), prices });
});

// --- signing test (devnet only, temporary) ----------------------------------

if (isDevnet() && process.env.NODE_ENV !== 'production') {
  app.post('/dev/signing-test', async c => c.json(await startSigningTest(await c.req.json())));
  app.post('/dev/signing-test/:id/finish', async c => {
    const id = c.req.param('id');
    try {
      return c.json(await finishSigningTest(id, await c.req.json()));
    } catch (e) {
      console.log(`[signing test ${id}] FAILED: ${e.message}`);
      throw e;
    }
  });
}

serve({ fetch: app.fetch, port }, info => console.log(`TapSwap server on http://localhost:${info.port}`));

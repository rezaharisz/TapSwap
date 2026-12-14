import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import * as cg from './coingecko.js';
import { assessToken, trustedPools } from './safety.js';
import { poolBuyCostUsd, poolSellProceedsUsd, priceBand } from './pricing.js';
import { walletBalances } from './swap.js';
import { walletHistory } from './history.js';
import { pricesFor } from './prices.js';
import { FEATURED_TOKENS, priceMintOf } from './tokens.js';
import { isDevnet } from './solana.js';
import * as offers from './offers.js';
import { sendStarterPack } from './demoTokens.js';

const port = Number(process.env.PORT ?? 8787);
const MAX_MINTS_PER_CALL = 30;
const ATTRIBUTION = { source: 'CoinGecko', url: 'https://www.coingecko.com' };

const app = new Hono();
app.use('*', cors());

const httpError = (status, message) => Object.assign(new Error(message), { status });

app.onError((err, c) => {
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  return c.json({ error: err.message }, status);
});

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

app.get('/health', c => c.json({ ok: true }));

const ICON = readFileSync(new URL('../public/icon.png', import.meta.url));
app.get('/icon.png', c => c.body(ICON, 200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }));

app.get('/market/featured', async c => {
  const prices = await cg.simplePrices(FEATURED_TOKENS.map(t => t.coinId));
  return market(c, { tokens: FEATURED_TOKENS.map(t => ({ ...t, price: prices[t.coinId] })) });
});

app.get('/market/prices', async c => market(c, { prices: await pricesFor(mintList(c.req.query('mints'))) }));

app.get('/market/search', async c => {
  const q = (c.req.query('q') ?? '').trim();
  need(q.length >= 2, 'q must be at least 2 characters');
  return market(c, { coins: await cg.search(q) });
});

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

app.get('/market/quote', async c => {
  const q = c.req.query();
  need(BASE58_ADDRESS.test(q.give ?? '') && BASE58_ADDRESS.test(q.get ?? ''), 'give and get must be token addresses');
  const giveAmount = Number(q.giveAmount);
  const getAmount = Number(q.getAmount);
  need(giveAmount > 0 && getAmount > 0, 'giveAmount and getAmount must be positive numbers');
  const prices = await pricesFor([q.give, q.get]);
  const giveUsd = prices[q.give]?.usd != null ? prices[q.give].usd * giveAmount : null;
  const getUsd = prices[q.get]?.usd != null ? prices[q.get].usd * getAmount : null;
  return market(c, { giveUsd, getUsd, band: priceBand(giveUsd, getUsd), savings: await savingsFor(q.give, giveUsd, getUsd), prices });
});

const savingsFor = async (give, giveUsd, getUsd) => {
  if (!(giveUsd > 0)) return null;
  try {
    const priceMint = priceMintOf(give);
    const pool = trustedPools(priceMint, await cg.tokenPools(priceMint)).sort((a, b) => (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0))[0];
    if (!pool?.liquidityUsd) return { pool: null };
    const buyCostUsd = poolBuyCostUsd(giveUsd, pool.liquidityUsd);
    const sellProceedsUsd = poolSellProceedsUsd(giveUsd, pool.liquidityUsd);
    return {
      pool: { name: pool.name, dex: pool.dex, liquidityUsd: pool.liquidityUsd },
      buy: { poolUsd: buyCostUsd, tooSmall: buyCostUsd == null, savedUsd: buyCostUsd != null && getUsd != null ? buyCostUsd - getUsd : null },
      sell: { poolUsd: sellProceedsUsd, savedUsd: sellProceedsUsd != null && getUsd != null ? getUsd - sellProceedsUsd : null },
    };
  } catch (e) {
    console.log(`savings for ${give}: ${e.message}`);
    return null;
  }
};

app.get('/wallet/:address/balances', async c => {
  const address = c.req.param('address');
  need(BASE58_ADDRESS.test(address), 'Invalid wallet address');
  return c.json({ address, tokens: await walletBalances(address) });
});

app.get('/wallet/:address/history', async c => {
  const address = c.req.param('address');
  need(BASE58_ADDRESS.test(address), 'Invalid wallet address');
  return c.json({ address, swaps: await walletHistory(address) });
});

const offerKey = c => c.req.header('x-offer-key') ?? null;
const body = async c => c.req.json().catch(() => ({}));

app.post('/offers', async c => c.json(await offers.createOffer(await body(c))));
app.get('/offers/qr', c => c.json(offers.parseQr(c.req.query('text'))));
app.get('/offers/:id', c => c.json(offers.readOffer(c.req.param('id'), { key: offerKey(c), nonce: c.req.query('nonce') })));
app.post('/offers/:id/accept', async c => c.json(await offers.acceptOffer(c.req.param('id'), await body(c))));
app.post('/offers/:id/maker-signature', async c => c.json(await offers.submitMakerSignature(c.req.param('id'), offerKey(c), await body(c))));
app.post('/offers/:id/taker-signature', async c => c.json(await offers.submitTakerSignature(c.req.param('id'), offerKey(c), await body(c))));
app.post('/offers/:id/refresh', async c => c.json(await offers.refreshOffer(c.req.param('id'), offerKey(c), await body(c))));
app.post('/offers/:id/cancel', c => c.json(offers.cancelOffer(c.req.param('id'), offerKey(c))));

if (isDevnet()) {
  app.get('/demo/offers', async c => c.json({ offers: await offers.listDemoOffers() }));
  app.post('/demo/offers/:id/take', async c => c.json(await offers.takeDemoOffer(c.req.param('id'), await body(c))));
  app.post('/demo/starter-pack', async c => {
    const { address } = await body(c);
    need(BASE58_ADDRESS.test(address ?? ''), 'Invalid wallet address');
    return c.json(await sendStarterPack(address));
  });
}

serve({ fetch: app.fetch, port }, info => console.log(`TapSwap server on http://localhost:${info.port}`));

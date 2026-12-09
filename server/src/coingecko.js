// CoinGecko Pro API client. The only place that holds the API key.
// Every response is cached for a short time (per endpoint) and identical calls in flight are shared,
// so many phones looking at the same token cost one CoinGecko call.

const BASE_URL = process.env.COINGECKO_BASE_URL ?? 'https://pro-api.coingecko.com/api/v3';
const API_KEY = process.env.COINGECKO_API_KEY;
const NETWORK = 'solana';
const MAX_CACHE_ENTRIES = 2000;

if (!API_KEY) console.warn('COINGECKO_API_KEY is not set: CoinGecko calls will fail.');

// Seconds each kind of data stays fresh.
export const TTL = {
  price: 30,
  tokenInfo: 600,
  topHolders: 600,
  pools: 120,
  ohlcv: 300,
  trades: 30,
  search: 3600,
};

const cache = new Map(); // url -> { expires, value }
const inFlight = new Map(); // url -> Promise

export class CoinGeckoError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status >= 500 || status === 429 ? 502 : status;
    this.upstreamStatus = status;
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const request = async (url, attempt = 0) => {
  const res = await fetch(url, { headers: { accept: 'application/json', 'x-cg-pro-api-key': API_KEY } });
  if (res.status === 429 && attempt < 1) {
    await sleep(Number(res.headers.get('retry-after') ?? 1) * 1000);
    return request(url, attempt + 1);
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 404) throw new CoinGeckoError(404, 'Not found on CoinGecko');
    console.error(`CoinGecko ${res.status} for ${url.replace(BASE_URL, '')}: ${text.slice(0, 200)}`);
    throw new CoinGeckoError(res.status, 'Market data is unavailable right now');
  }
  return res.json();
};

const get = async (path, params, ttlSeconds) => {
  const qs = params ? `?${new URLSearchParams(params)}` : '';
  const url = `${BASE_URL}${path}${qs}`;
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (inFlight.has(url)) return inFlight.get(url);

  const pending = request(url)
    .then(value => {
      if (cache.size >= MAX_CACHE_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(url, { expires: Date.now() + ttlSeconds * 1000, value });
      return value;
    })
    .finally(() => inFlight.delete(url));
  inFlight.set(url, pending);
  return pending;
};

const num = v => (v === null || v === undefined || v === '' ? null : Number(v));

// --- Coin-level data (tokens with a CoinGecko coin page) --------------------

/** USD and IDR price for CoinGecko coin ids, e.g. ['solana', 'seeker']. */
export const simplePrices = async ids => {
  const data = await get(
    '/simple/price',
    { ids: ids.join(','), vs_currencies: 'usd,idr', include_24hr_change: 'true' },
    TTL.price,
  );
  return Object.fromEntries(
    ids.map(id => [
      id,
      data[id] ? { usd: num(data[id].usd), idr: num(data[id].idr), change24hPct: num(data[id].usd_24h_change) } : null,
    ]),
  );
};

export const search = async query => {
  const data = await get('/search', { query }, TTL.search);
  return (data.coins ?? []).slice(0, 20).map(c => ({
    coinId: c.id,
    name: c.name,
    symbol: c.symbol,
    rank: c.market_cap_rank,
    image: c.thumb,
  }));
};

// --- Onchain (GeckoTerminal) data on Solana, by token mint address ---------

/** USD price by mint address, for any token with a pool, including long-tail tokens with no coin page. */
export const tokenPrices = async addresses => {
  const data = await get(
    `/onchain/simple/networks/${NETWORK}/token_price/${addresses.join(',')}`,
    { include_market_cap: 'true', include_24hr_vol: 'true', include_total_reserve_in_usd: 'true' },
    TTL.price,
  );
  const a = data.data?.attributes ?? {};
  return Object.fromEntries(
    addresses.map(addr => [
      addr,
      a.token_prices?.[addr] == null
        ? null
        : {
            usd: num(a.token_prices[addr]),
            marketCapUsd: num(a.market_cap_usd?.[addr]),
            volume24hUsd: num(a.h24_volume_usd?.[addr]),
            reserveUsd: num(a.total_reserve_in_usd?.[addr]),
          },
    ]),
  );
};

export const tokenInfo = async address => {
  const data = await get(`/onchain/networks/${NETWORK}/tokens/${address}/info`, null, TTL.tokenInfo);
  const a = data.data.attributes;
  const dist = a.holders?.distribution_percentage ?? {};
  return {
    address: a.address,
    name: a.name,
    symbol: a.symbol,
    decimals: a.decimals,
    image: a.image?.small ?? a.image_url ?? null,
    coinId: a.coingecko_coin_id ?? null,
    gtScore: num(a.gt_score),
    gtVerified: Boolean(a.gt_verified),
    mintAuthority: a.mint_authority ?? 'unknown', // 'yes' | 'no' | 'unknown'
    freezeAuthority: a.freeze_authority ?? 'unknown',
    isHoneypot: a.is_honeypot ?? 'unknown',
    holderCount: a.holders?.count ?? null,
    top10Pct: num(dist.top_10),
    websites: a.websites ?? [],
  };
};

export const topHolders = async address => {
  const data = await get(`/onchain/networks/${NETWORK}/tokens/${address}/top_holders`, null, TTL.topHolders);
  return (data.data?.attributes?.holders ?? []).map(h => ({
    rank: h.rank,
    address: h.address,
    label: h.label,
    pct: num(h.percentage),
    valueUsd: num(h.value),
  }));
};

const mintOfId = id => (id ? id.replace(`${NETWORK}_`, '') : null);

export const tokenPools = async address => {
  const data = await get(`/onchain/networks/${NETWORK}/tokens/${address}/pools`, null, TTL.pools);
  return (data.data ?? []).map(p => {
    const a = p.attributes;
    const r = p.relationships ?? {};
    return {
      address: a.address,
      name: a.name,
      dex: r.dex?.data?.id ?? null,
      baseMint: mintOfId(r.base_token?.data?.id),
      quoteMint: mintOfId(r.quote_token?.data?.id),
      liquidityUsd: num(a.reserve_in_usd),
      volume24hUsd: num(a.volume_usd?.h24),
      priceChange24hPct: num(a.price_change_percentage?.h24),
      createdAt: a.pool_created_at,
    };
  });
};

export const OHLCV_TIMEFRAMES = ['minute', 'hour', 'day'];

/** Candles, oldest first: [{ t, open, high, low, close, volumeUsd }]. */
export const poolOhlcv = async (pool, { timeframe = 'hour', aggregate = 1, limit = 24 } = {}) => {
  const data = await get(
    `/onchain/networks/${NETWORK}/pools/${pool}/ohlcv/${timeframe}`,
    { aggregate: String(aggregate), limit: String(limit) },
    TTL.ohlcv,
  );
  return (data.data?.attributes?.ohlcv_list ?? [])
    .map(([t, open, high, low, close, volumeUsd]) => ({ t, open, high, low, close, volumeUsd }))
    .reverse();
};

export const poolTrades = async pool => {
  const data = await get(`/onchain/networks/${NETWORK}/pools/${pool}/trades`, null, TTL.trades);
  return (data.data ?? []).slice(0, 20).map(t => {
    const a = t.attributes;
    return {
      txHash: a.tx_hash,
      kind: a.kind,
      at: a.block_timestamp,
      volumeUsd: num(a.volume_in_usd),
      fromToken: a.from_token_address,
      toToken: a.to_token_address,
    };
  });
};

export const ping = () => get('/ping', null, 10);

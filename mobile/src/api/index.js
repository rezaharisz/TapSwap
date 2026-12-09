import axios from 'axios';
import { getEnvVars } from '../Environment';

// One client for the TapSwap Coin server. Responses resolve to the JSON body; errors reject with
// `message` set to the server's error text (translated later by utils/errors).
// The CoinGecko key lives on the server only: every market call goes through it.
const client = axios.create({
  baseURL: getEnvVars().apiUrl,
  timeout: 30000,
  headers: { 'content-type': 'application/json' },
});

client.interceptors.response.use(
  response => response.data,
  error => {
    const message = error.response?.data?.error ?? (error.code === 'ECONNABORTED' ? 'timeout' : 'network');
    return Promise.reject(Object.assign(new Error(message), { status: error.response?.status }));
  },
);

export const explorerTxUrl = tx => `https://explorer.solana.com/tx/${tx}?cluster=${getEnvVars().cluster}`;
export const explorerAddressUrl = address =>
  `https://explorer.solana.com/address/${address}?cluster=${getEnvVars().cluster}`;

export default {
  health: () => client.get('/health'),

  // market data (CoinGecko, through the server)
  featuredTokens: () => client.get('/market/featured'),
  prices: mints => client.get('/market/prices', { params: { mints: mints.join(',') } }),
  searchCoins: q => client.get('/market/search', { params: { q } }),
  token: mint => client.get(`/market/tokens/${mint}`),
  tokenHolders: mint => client.get(`/market/tokens/${mint}/holders`),
  poolOhlcv: (pool, params) => client.get(`/market/pools/${pool}/ohlcv`, { params }),
  poolTrades: pool => client.get(`/market/pools/${pool}/trades`),
  quote: params => client.get('/market/quote', { params }),

  // signing test (staging only, temporary)
  startSigningTest: (wallet, role) => client.post('/dev/signing-test', { wallet, role }),
  // The server waits up to ~90 s for the transaction to land.
  finishSigningTest: (id, body) => client.post(`/dev/signing-test/${id}/finish`, body, { timeout: 120000 }),
};

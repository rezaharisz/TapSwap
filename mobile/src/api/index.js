import axios from 'axios';
import { getEnvVars } from '../Environment';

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

const offerHeaders = key => (key ? { 'x-offer-key': key } : undefined);

export const explorerTxUrl =tx => `https://explorer.solana.com/tx/${tx}?cluster=${getEnvVars().cluster}`;
export const explorerAddressUrl = address =>
  `https://explorer.solana.com/address/${address}?cluster=${getEnvVars().cluster}`;

export default {
  health: () => client.get('/health'),

  featuredTokens: () => client.get('/market/featured'),
  prices: mints => client.get('/market/prices', { params: { mints: mints.join(',') } }),
  searchCoins: q => client.get('/market/search', { params: { q } }),
  token: mint => client.get(`/market/tokens/${mint}`),
  tokenHolders: mint => client.get(`/market/tokens/${mint}/holders`),
  poolOhlcv: (pool, params) => client.get(`/market/pools/${pool}/ohlcv`, { params }),
  poolTrades: pool => client.get(`/market/pools/${pool}/trades`),
  quote: params => client.get('/market/quote', { params }),
  walletBalances: address => client.get(`/wallet/${address}/balances`),

  createOffer: body => client.post('/offers', body),
  offer: (id, { key, nonce } = {}) =>
    client.get(`/offers/${id}`, { params: nonce ? { nonce } : undefined, headers: offerHeaders(key) }),
  acceptOffer: (id, body) => client.post(`/offers/${id}/accept`, body),
  makerSignature: (id, key, transaction) => client.post(`/offers/${id}/maker-signature`, { transaction }, { headers: offerHeaders(key) }),
  takerSignature: (id, key, signature) =>
    client.post(`/offers/${id}/taker-signature`, { signature }, { headers: offerHeaders(key), timeout: 120000 }),
  refreshOffer: (id, key, reopen = false) => client.post(`/offers/${id}/refresh`, { reopen }, { headers: offerHeaders(key) }),
  cancelOffer: (id, key) => client.post(`/offers/${id}/cancel`, {}, { headers: offerHeaders(key) }),
  demoOffers: () => client.get('/demo/offers'),
  takeDemoOffer: (id, body) => client.post(`/demo/offers/${id}/take`, body),

  startSigningTest: (wallet, role) => client.post('/dev/signing-test', { wallet, role }),
  finishSigningTest: (id, body) => client.post(`/dev/signing-test/${id}/finish`, body, { timeout: 120000 }),
};

import { createSlice } from '@reduxjs/toolkit';
import constants from '../../utils/constants';

const initialState = {
  featured: [], // [{ symbol, coinId, mint, devnetMint, price: { usd, idr, change24hPct } }]
  featuredUpdatedAt: null,
  tokens: {}, // mint -> /market/tokens/:mint response (token, price, safety, pools)
  currency: constants.currency.usd,
};

const marketSlice = createSlice({
  name: 'market',
  initialState,
  reducers: {
    setFeatured: (state, action) => {
      state.featured = action.payload;
      state.featuredUpdatedAt = Date.now();
    },
    setToken: (state, action) => {
      state.tokens[action.payload.mint] = action.payload;
    },
    setCurrency: (state, action) => {
      state.currency = action.payload;
    },
  },
});

export const { setFeatured, setToken, setCurrency } = marketSlice.actions;
export default marketSlice.reducer;

import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../api';
import constants from '../../utils/constants';
import { getData, storeData } from '../../utils/localstorage';
import { setCurrency, setFeatured, setToken } from './slice';

// Market data comes from CoinGecko through our server (the key never ships in the app).

export const fetchFeatured = createAsyncThunk('market/featured', async (_, { dispatch, rejectWithValue }) => {
  try {
    const { tokens } = await api.featuredTokens();
    dispatch(setFeatured(tokens));
    return tokens;
  } catch (e) {
    return rejectWithValue(e.message);
  }
});

/** Token header, price, safety card and pools for one mint. */
export const fetchToken = createAsyncThunk('market/token', async (mint, { dispatch, rejectWithValue }) => {
  try {
    const data = await api.token(mint);
    dispatch(setToken(data));
    return data;
  } catch (e) {
    return rejectWithValue(e.message);
  }
});

export const hydrateCurrency = createAsyncThunk('market/hydrateCurrency', async (_, { dispatch }) => {
  const saved = await getData(constants.storageKey.currency);
  if (saved) dispatch(setCurrency(saved));
});

export const chooseCurrency = createAsyncThunk('market/chooseCurrency', async (currency, { dispatch }) => {
  await storeData(constants.storageKey.currency, currency);
  dispatch(setCurrency(currency));
});

export * from './slice';
export { default } from './slice';

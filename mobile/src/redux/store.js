import { configureStore } from '@reduxjs/toolkit';
import loadingReducer from './LoadingReducer';
import walletReducer from './WalletReducer';
import marketReducer from './MarketReducer';

export const store = configureStore({
  reducer: {
    loading: loadingReducer,
    wallet: walletReducer,
    market: marketReducer,
  },
});

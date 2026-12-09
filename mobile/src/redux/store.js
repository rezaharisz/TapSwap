import { configureStore } from '@reduxjs/toolkit';
import loadingReducer from './LoadingReducer';
import walletReducer from './WalletReducer';
import marketReducer from './MarketReducer';

// Draft 9.1 also lists OfferReducer and HistoryReducer; they come with the offer screens.
export const store = configureStore({
  reducer: {
    loading: loadingReducer,
    wallet: walletReducer,
    market: marketReducer,
  },
});

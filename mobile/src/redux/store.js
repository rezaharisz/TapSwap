import { configureStore } from '@reduxjs/toolkit';
import loadingReducer from './LoadingReducer';
import walletReducer from './WalletReducer';
import marketReducer from './MarketReducer';
import onboardingReducer from './OnboardingReducer';

export const store = configureStore({
  reducer: {
    loading: loadingReducer,
    wallet: walletReducer,
    market: marketReducer,
    onboarding: onboardingReducer,
  },
});

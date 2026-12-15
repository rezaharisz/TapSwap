import { createAsyncThunk } from '@reduxjs/toolkit';
import { getData, storeData } from '../../utils/localstorage';
import constants from '../../utils/constants';
import { setIsOnboarded } from './slice';

export const hydrateOnboarding = createAsyncThunk('onboarding/hydrate', async (_, { dispatch }) => {
  try {
    dispatch(setIsOnboarded(Boolean(await getData(constants.storageKey.onboarded))));
  } catch (e) {
    dispatch(setIsOnboarded(false));
  }
});

export const finishOnboarding = createAsyncThunk('onboarding/finish', async (_, { dispatch }) => {
  dispatch(setIsOnboarded(true));
  await storeData(constants.storageKey.onboarded, true).catch(() => {});
});

export * from './slice';
export { default } from './slice';

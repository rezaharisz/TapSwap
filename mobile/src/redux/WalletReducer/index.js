import { createAsyncThunk } from '@reduxjs/toolkit';
import { connectWallet, disconnectWallet, isUserCancel, restoreWallet, walletAvailability } from '../../utils/wallet';
import { showError } from '../../utils/errors';
import { setAccount, setAvailability, setIsConnecting, setIsHydrated, clearWallet } from './slice';

export const hydrateWallet = createAsyncThunk('wallet/hydrate', async (_, { dispatch }) => {
  try {
    const [account, availability] = await Promise.all([
      restoreWallet(),
      walletAvailability().catch(() => null),
    ]);
    dispatch(setAccount(account));
    dispatch(setAvailability(availability));
    return account;
  } catch (e) {
    console.warn('Wallet restore failed', e);
    return null;
  } finally {
    dispatch(setIsHydrated(true));
  }
});

export const connect = createAsyncThunk('wallet/connect', async (_, { dispatch, rejectWithValue }) => {
  dispatch(setIsConnecting(true));
  try {
    const account = await connectWallet();
    dispatch(setAccount(account));
    return account;
  } catch (e) {
    if (!isUserCancel(e)) showError(e);
    return rejectWithValue(e.message);
  } finally {
    dispatch(setIsConnecting(false));
  }
});

export const disconnect = createAsyncThunk('wallet/disconnect', async (_, { dispatch }) => {
  try {
    await disconnectWallet();
  } finally {
    dispatch(clearWallet());
  }
});

export * from './slice';
export { default } from './slice';

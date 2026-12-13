import { createAsyncThunk } from '@reduxjs/toolkit';
import {
  connectWallet,
  disconnectWallet,
  isUserCancel,
  restoreWallet,
  signAndSendTransactions,
  signTransactions,
  walletAvailability,
} from '../../utils/wallet';
import api, { explorerTxUrl } from '../../api';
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

export const runSigningTest = createAsyncThunk('wallet/signingTest', async (role, { getState, rejectWithValue }) => {
  const { address } = getState().wallet.account;
  try {
    const { id, transaction } = await api.startSigningTest(address, role);
    const body =
      role === 'maker'
        ? { transaction: (await signTransactions([transaction]))[0] }
        : { signature: (await signAndSendTransactions([transaction]))[0] };
    const { signature, sentBy } = await api.finishSigningTest(id, body);
    console.log(`Signing test ${role} OK (sent by ${sentBy}): ${explorerTxUrl(signature)}`);
    return { signature, sentBy };
  } catch (e) {
    console.warn(`Signing test ${role} failed`, e);
    if (!isUserCancel(e)) showError(e);
    return rejectWithValue(e.message);
  }
});

export * from './slice';
export { default } from './slice';

import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isHydrated: false, // true once the earlier connection (if any) has been looked up
  account: null, // { address, label, chain, canSignAndSend, features }
  availability: null, // 'certified' | 'other' | 'none' | null (unknown)
  isConnecting: false,
};

const walletSlice = createSlice({
  name: 'wallet',
  initialState,
  reducers: {
    setAccount: (state, action) => {
      state.account = action.payload;
    },
    setIsHydrated: (state, action) => {
      state.isHydrated = action.payload;
    },
    setAvailability: (state, action) => {
      state.availability = action.payload;
    },
    setIsConnecting: (state, action) => {
      state.isConnecting = action.payload;
    },
    clearWallet: () => ({ ...initialState, isHydrated: true }),
  },
});

export const { setAccount, setIsHydrated, setAvailability, setIsConnecting, clearWallet } = walletSlice.actions;
export default walletSlice.reducer;

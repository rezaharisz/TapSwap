import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isOnboarded: null, // null until read from storage
};

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    setIsOnboarded: (state, action) => {
      state.isOnboarded = action.payload;
    },
  },
});

export const { setIsOnboarded } = onboardingSlice.actions;
export default onboardingSlice.reducer;

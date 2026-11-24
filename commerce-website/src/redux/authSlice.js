import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: null, // { id, name, email, userType, accessToken }
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      localStorage.setItem('commerceToken', action.payload.accessToken);
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      localStorage.removeItem('commerceToken');
    },
    restoreUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    }
  },
});

export const { loginSuccess, logout, restoreUser } = authSlice.actions;
export default authSlice.reducer;

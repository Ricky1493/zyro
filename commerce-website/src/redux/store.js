import { configureStore } from '@reduxjs/toolkit';
import companyReducer from './companySlice';
import enquiryCartReducer from './enquiryCartSlice';
import authReducer from './authSlice';

export const store = configureStore({
  reducer: {
    company: companyReducer,
    enquiryCart: enquiryCartReducer,
    auth: authReducer,
  },
});


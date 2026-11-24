import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  config: null,
  branding: null,
  sections: [],
  banners: [],
  featuredProducts: [],
  featuredCategories: [],
  productCollections: [],
  paymentGateways: [],
  menus: [],
  isCommerceEnabled: true,
  isStaticWebsiteEnabled: true,
  loading: true,
  pageReady: false,
  error: null,
};

const companySlice = createSlice({
  name: 'company',
  initialState,
  reducers: {
    setCompanyData: (state, action) => {
      state.isCommerceEnabled = action.payload.isCommerceEnabled;
      state.isStaticWebsiteEnabled = action.payload.isStaticWebsiteEnabled;
      state.config = action.payload.config;
      state.branding = action.payload.branding;
      state.sections = action.payload.homepageSections || [];
      state.banners = action.payload.banners || [];
      state.featuredProducts = action.payload.featuredProducts || [];
      state.featuredCategories = action.payload.featuredCategories || [];
      state.productCollections = action.payload.productCollections || [];
      state.paymentGateways = action.payload.paymentGateways || [];
      state.menus = action.payload.menus || [];
      state.loading = false;
    },
    setPageReady: (state, action) => {
      state.pageReady = Boolean(action.payload);
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setCompanyData, setPageReady, setLoading, setError } = companySlice.actions;
export default companySlice.reducer;

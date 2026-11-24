import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchCustomers = createAsyncThunk(
  'commerceCustomer/fetchCustomers',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getCustomers(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch customers');
    }
  }
);

export const fetchCustomerDetails = createAsyncThunk(
  'commerceCustomer/fetchCustomerDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getCustomerById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch customer details');
    }
  }
);

const commerceCustomerSlice = createSlice({
  name: 'commerceCustomer',
  initialState: {
    customers: [],
    totalCount: 0,
    loading: false,
    error: null,
    customerDetail: null,
    customerDetailLoading: false,
  },
  reducers: {
    clearCustomerDetail: (state) => { state.customerDetail = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.customers = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchCustomerDetails.pending, (state) => { state.customerDetailLoading = true; })
      .addCase(fetchCustomerDetails.fulfilled, (state, action) => {
        state.customerDetailLoading = false;
        state.customerDetail = action.payload;
      })
      .addCase(fetchCustomerDetails.rejected, (state) => { state.customerDetailLoading = false; });
  }
});

export const { clearCustomerDetail } = commerceCustomerSlice.actions;
export default commerceCustomerSlice.reducer;

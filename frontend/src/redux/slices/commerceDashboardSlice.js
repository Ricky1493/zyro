import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchCommerceDashboard = createAsyncThunk(
  'commerceDashboard/fetch',
  async (companyId, { rejectWithValue }) => {
    try {
      const response = await commerceService.getCustomerDealerDashboard(companyId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch commerce dashboard');
    }
  }
);

const commerceDashboardSlice = createSlice({
  name: 'commerceDashboard',
  initialState: {
    data: {
      metrics: null,
      customerGrowth: [],
      dealerGrowth: [],
      outstandingTrend: [],
      topDealers: [],
      topCustomers: []
    },
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCommerceDashboard.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchCommerceDashboard.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload?.data || state.data;
      })
      .addCase(fetchCommerceDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default commerceDashboardSlice.reducer;

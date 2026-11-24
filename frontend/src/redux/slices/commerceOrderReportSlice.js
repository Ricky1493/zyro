import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchOrderReport = createAsyncThunk(
  'commerceOrderReport/fetchOrderReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getOrderReport(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch order report');
    }
  }
);

export const fetchDispatchReport = createAsyncThunk(
  'commerceOrderReport/fetchDispatchReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getDispatchReport(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dispatch report');
    }
  }
);

export const fetchRevenueReport = createAsyncThunk(
  'commerceOrderReport/fetchRevenueReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getRevenueReport(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch revenue report');
    }
  }
);

const commerceOrderReportSlice = createSlice({
  name: 'commerceOrderReport',
  initialState: {
    orderReport: [],
    dispatchReport: [],
    revenueReport: [],
    loading: false,
    error: null
  },
  reducers: {
    clearReports: (state) => {
      state.orderReport = [];
      state.dispatchReport = [];
      state.revenueReport = [];
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrderReport.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrderReport.fulfilled, (state, action) => {
        state.loading = false;
        state.orderReport = action.payload || [];
      })
      .addCase(fetchOrderReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchDispatchReport.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchDispatchReport.fulfilled, (state, action) => {
        state.loading = false;
        state.dispatchReport = action.payload || [];
      })
      .addCase(fetchDispatchReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchRevenueReport.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchRevenueReport.fulfilled, (state, action) => {
        state.loading = false;
        state.revenueReport = action.payload || [];
      })
      .addCase(fetchRevenueReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearReports } = commerceOrderReportSlice.actions;
export default commerceOrderReportSlice.reducer;

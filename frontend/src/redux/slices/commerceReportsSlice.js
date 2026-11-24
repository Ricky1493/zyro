import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';
import toast from 'react-hot-toast';

export const fetchDashboardMetrics = createAsyncThunk(
  'commerceReports/fetchDashboardMetrics',
  async (companyId, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDashboardMetrics(companyId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch dashboard metrics');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchOutstandingReport = createAsyncThunk(
  'commerceReports/fetchOutstandingReport',
  async (companyId, { rejectWithValue }) => {
    try {
      const response = await commerceService.getOutstandingReport(companyId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch outstanding report');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchCustomerReport = createAsyncThunk(
  'commerceReports/fetchCustomerReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getCustomerReport(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch customer report');
    }
  }
);

export const fetchDealerReport = createAsyncThunk(
  'commerceReports/fetchDealerReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerReport(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch dealer report');
    }
  }
);

export const fetchOutstandingCommerceReport = createAsyncThunk(
  'commerceReports/fetchOutstandingCommerceReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getOutstandingCommerceReport(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch outstanding report');
    }
  }
);

export const fetchDealerPricingReport = createAsyncThunk(
  'commerceReports/fetchDealerPricingReport',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerPricingReport(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch dealer pricing report');
    }
  }
);

const commerceReportsSlice = createSlice({
  name: 'commerceReports',
  initialState: {
    dashboardMetrics: null,
    outstandingList: [],
    customerReport: [],
    dealerReport: [],
    outstandingReport: [],
    dealerPricingReport: [],
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardMetrics.pending, (state) => { state.loading = true; })
      .addCase(fetchDashboardMetrics.fulfilled, (state, action) => {
        state.loading = false;
        state.dashboardMetrics = action.payload;
      })
      .addCase(fetchDashboardMetrics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchOutstandingReport.pending, (state) => { state.loading = true; })
      .addCase(fetchOutstandingReport.fulfilled, (state, action) => {
        state.loading = false;
        state.outstandingList = action.payload;
      })
      .addCase(fetchOutstandingReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCustomerReport.fulfilled, (state, action) => {
        state.customerReport = action.payload || [];
      })
      .addCase(fetchDealerReport.fulfilled, (state, action) => {
        state.dealerReport = action.payload || [];
      })
      .addCase(fetchOutstandingCommerceReport.fulfilled, (state, action) => {
        state.outstandingReport = action.payload || [];
      })
      .addCase(fetchDealerPricingReport.fulfilled, (state, action) => {
        state.dealerPricingReport = action.payload || [];
      });
  }
});

export default commerceReportsSlice.reducer;

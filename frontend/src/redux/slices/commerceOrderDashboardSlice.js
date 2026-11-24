import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchOrderDashboard = createAsyncThunk(
  'commerceOrderDashboard/fetchOrderDashboard',
  async (companyId, { rejectWithValue }) => {
    try {
      const res = await commerceService.getOrderDashboard(companyId);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dashboard data');
    }
  }
);

const commerceOrderDashboardSlice = createSlice({
  name: 'commerceOrderDashboard',
  initialState: {
    dashboardData: null,
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrderDashboard.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrderDashboard.fulfilled, (state, action) => {
        state.loading = false;
        state.dashboardData = action.payload;
      })
      .addCase(fetchOrderDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default commerceOrderDashboardSlice.reducer;

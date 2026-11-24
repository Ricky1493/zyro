import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caDashboardService } from '../../services/companyAdminServices';

export const fetchCaDashboardStats = createAsyncThunk('caDashboard/fetchStats', async (companyId, { rejectWithValue }) => {
  try {
    const { data } = await caDashboardService.getStats(companyId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch stats');
  }
});

export const fetchCaDashboardCharts = createAsyncThunk('caDashboard/fetchCharts', async (companyId, { rejectWithValue }) => {
  try {
    const { data } = await caDashboardService.getCharts(companyId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch charts');
  }
});

const caDashboardSlice = createSlice({
  name: 'caDashboard',
  initialState: {
    stats: null,
    charts: null,
    loadingStats: false,
    loadingCharts: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCaDashboardStats.pending, (state) => { state.loadingStats = true; })
      .addCase(fetchCaDashboardStats.fulfilled, (state, action) => {
        state.loadingStats = false;
        state.stats = action.payload;
      })
      .addCase(fetchCaDashboardStats.rejected, (state, action) => {
        state.loadingStats = false;
        state.error = action.payload;
      })
      .addCase(fetchCaDashboardCharts.pending, (state) => { state.loadingCharts = true; })
      .addCase(fetchCaDashboardCharts.fulfilled, (state, action) => {
        state.loadingCharts = false;
        state.charts = action.payload;
      })
      .addCase(fetchCaDashboardCharts.rejected, (state, action) => {
        state.loadingCharts = false;
        state.error = action.payload;
      });
  },
});

export default caDashboardSlice.reducer;

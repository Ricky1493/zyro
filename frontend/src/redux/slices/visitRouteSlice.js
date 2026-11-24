import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fieldSalesService } from '../../services/fieldSalesServices';

export const fetchRoutes = createAsyncThunk(
  'visitRoutes/fetchAll',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getRoutes(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch routes');
    }
  }
);

export const fetchRouteDetails = createAsyncThunk(
  'visitRoutes/fetchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getRouteById(companyId, id);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch route details');
    }
  }
);

export const createRoute = createAsyncThunk(
  'visitRoutes/create',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.createRoute(companyId, data);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create route');
    }
  }
);

export const updateRoute = createAsyncThunk(
  'visitRoutes/update',
  async ({ companyId, id, data }, { rejectWithValue }) => {
    try {
      await fieldSalesService.updateRoute(companyId, id, data);
      return { id, data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update route');
    }
  }
);

export const deleteRoute = createAsyncThunk(
  'visitRoutes/delete',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      await fieldSalesService.deleteRoute(companyId, id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete route');
    }
  }
);

const visitRouteSlice = createSlice({
  name: 'visitRoutes',
  initialState: {
    items: [],
    totalCount: 0,
    loading: false,
    error: null,
    currentRoute: null,
    detailsLoading: false,
    actionLoading: false,
  },
  reducers: {
    clearCurrentRoute: (state) => { state.currentRoute = null; },
    clearRouteError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchRoutes.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchRoutes.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

      // Fetch Details
      .addCase(fetchRouteDetails.pending, (state) => { state.detailsLoading = true; state.error = null; })
      .addCase(fetchRouteDetails.fulfilled, (state, action) => { state.detailsLoading = false; state.currentRoute = action.payload; })
      .addCase(fetchRouteDetails.rejected, (state, action) => { state.detailsLoading = false; state.error = action.payload; })

      // Actions
      .addCase(createRoute.pending, (state) => { state.actionLoading = true; })
      .addCase(createRoute.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(createRoute.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })

      .addCase(updateRoute.pending, (state) => { state.actionLoading = true; })
      .addCase(updateRoute.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(updateRoute.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })

      .addCase(deleteRoute.pending, (state) => { state.actionLoading = true; })
      .addCase(deleteRoute.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      .addCase(deleteRoute.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; });
  }
});

export const { clearCurrentRoute, clearRouteError } = visitRouteSlice.actions;
export default visitRouteSlice.reducer;

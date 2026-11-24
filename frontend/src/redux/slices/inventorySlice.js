import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchInventoryDashboard = createAsyncThunk('inventory/fetchDashboard', async ({ companyId }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getDashboard(companyId);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch inventory dashboard');
  }
});

export const saveOpeningStock = createAsyncThunk('inventory/saveOpeningStock', async ({ companyId, data }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.saveOpeningStock(companyId, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to save opening stock');
  }
});

const inventorySlice = createSlice({
  name: 'inventory',
  initialState: { dashboard: null, loading: false, saveLoading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInventoryDashboard.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchInventoryDashboard.fulfilled, (state, action) => { state.loading = false; state.dashboard = action.payload; })
      .addCase(fetchInventoryDashboard.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(saveOpeningStock.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(saveOpeningStock.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(saveOpeningStock.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  },
});

export default inventorySlice.reducer;

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchStockAdjustments = createAsyncThunk('stockAdjustments/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getAdjustments(companyId, params);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch stock adjustments');
  }
});

export const saveStockAdjustment = createAsyncThunk('stockAdjustments/save', async ({ companyId, data }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.saveAdjustment(companyId, data);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to save stock adjustment');
  }
});

const stockAdjustmentSlice = createSlice({
  name: 'stockAdjustments',
  initialState: { items: [], totalCount: 0, loading: false, saveLoading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStockAdjustments.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchStockAdjustments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchStockAdjustments.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(saveStockAdjustment.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(saveStockAdjustment.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(saveStockAdjustment.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  },
});

export default stockAdjustmentSlice.reducer;

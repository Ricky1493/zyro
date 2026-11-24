import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchStockTransfers = createAsyncThunk('stockTransfers/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getTransfers(companyId, params);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch stock transfers');
  }
});

export const saveStockTransfer = createAsyncThunk('stockTransfers/save', async ({ companyId, data }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.saveTransfer(companyId, data);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to save stock transfer');
  }
});

const stockTransferSlice = createSlice({
  name: 'stockTransfers',
  initialState: { items: [], totalCount: 0, loading: false, saveLoading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStockTransfers.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchStockTransfers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchStockTransfers.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(saveStockTransfer.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(saveStockTransfer.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(saveStockTransfer.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  },
});

export default stockTransferSlice.reducer;

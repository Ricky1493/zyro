import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchStockLedger = createAsyncThunk('stockLedger/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getLedger(companyId, params);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch stock ledger');
  }
});

const stockLedgerSlice = createSlice({
  name: 'stockLedger',
  initialState: { items: [], totalCount: 0, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStockLedger.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchStockLedger.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchStockLedger.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
  },
});

export default stockLedgerSlice.reducer;

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchStockReservations = createAsyncThunk('stockReservations/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getReservations(companyId, params);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch reservations');
  }
});

export const reserveStock = createAsyncThunk('stockReservations/reserve', async ({ companyId, data }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.reserveStock(companyId, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to reserve stock');
  }
});

export const releaseStock = createAsyncThunk('stockReservations/release', async ({ companyId, data }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.releaseStock(companyId, data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to release stock');
  }
});

const stockReservationSlice = createSlice({
  name: 'stockReservations',
  initialState: { items: [], totalCount: 0, loading: false, saveLoading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStockReservations.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchStockReservations.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchStockReservations.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(reserveStock.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(reserveStock.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(reserveStock.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; })
      .addCase(releaseStock.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(releaseStock.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(releaseStock.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  },
});

export default stockReservationSlice.reducer;

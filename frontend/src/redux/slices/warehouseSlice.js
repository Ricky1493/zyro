import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchWarehouses = createAsyncThunk('warehouses/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.getWarehouses(companyId, params);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch warehouses');
  }
});

export const saveWarehouse = createAsyncThunk('warehouses/save', async ({ companyId, data, id = 0 }, { rejectWithValue }) => {
  try {
    const res = await inventoryService.saveWarehouse(companyId, data, id);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to save warehouse');
  }
});

const warehouseSlice = createSlice({
  name: 'warehouses',
  initialState: { items: [], totalCount: 0, loading: false, saveLoading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWarehouses.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchWarehouses.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchWarehouses.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(saveWarehouse.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(saveWarehouse.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(saveWarehouse.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  },
});

export default warehouseSlice.reducer;

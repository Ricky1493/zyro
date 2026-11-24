import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { inventoryService } from '../../services/inventoryServices';

export const fetchInventoryReports = createAsyncThunk('inventoryReports/fetchAll', async ({ companyId, params = {} }, { rejectWithValue }) => {
  try {
    const [summary, lowStock, valuation, movement, warehouseStock, serials, batches] = await Promise.all([
      inventoryService.getStockSummaryReport(companyId),
      inventoryService.getLowStockReport(companyId),
      inventoryService.getInventoryValuationReport(companyId),
      inventoryService.getStockMovementReport(companyId, params),
      inventoryService.getWarehouseStockReport(companyId, params),
      inventoryService.getSerialNumberReport(companyId, params),
      inventoryService.getBatchReport(companyId, params),
    ]);

    return {
      summary: summary.data.data || [],
      lowStock: lowStock.data.data || [],
      valuation: valuation.data.data || [],
      movement: movement.data.data || [],
      warehouseStock: warehouseStock.data.data || [],
      serials: serials.data.data || [],
      batches: batches.data.data || [],
    };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch inventory reports');
  }
});

const inventoryReportSlice = createSlice({
  name: 'inventoryReports',
  initialState: {
    summary: [],
    lowStock: [],
    valuation: [],
    movement: [],
    warehouseStock: [],
    serials: [],
    batches: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchInventoryReports.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchInventoryReports.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(fetchInventoryReports.rejected, (state, action) => { state.loading = false; state.error = action.payload; });
  },
});

export default inventoryReportSlice.reducer;

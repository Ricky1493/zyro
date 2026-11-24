import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

// Async Thunks
export const fetchReturns = createAsyncThunk(
  'commerceReturns/fetchAll',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getReturns(companyId, params);
      return res.data.data; // { items, totalCount }
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const fetchReturnDetails = createAsyncThunk(
  'commerceReturns/fetchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getReturnById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const createReturn = createAsyncThunk(
  'commerceReturns/create',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const res = await commerceService.saveReturn(companyId, data);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

export const updateReturnStatus = createAsyncThunk(
  'commerceReturns/updateStatus',
  async ({ companyId, id, status, remarks }, { rejectWithValue }) => {
    try {
      await commerceService.updateReturnStatus(companyId, id, status, remarks);
      return { id, status, remarks };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || err.message);
    }
  }
);

const commerceReturnSlice = createSlice({
  name: 'commerceReturns',
  initialState: {
    returns: [],
    totalCount: 0,
    currentReturn: null,
    loading: false,
    error: null,
    success: false,
  },
  reducers: {
    clearReturnState: (state) => {
      state.error = null;
      state.success = false;
    },
    clearCurrentReturn: (state) => {
      state.currentReturn = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchReturns.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReturns.fulfilled, (state, action) => {
        state.loading = false;
        state.returns = action.payload.items || [];
        state.totalCount = action.payload.totalCount || 0;
      })
      .addCase(fetchReturns.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch Details
      .addCase(fetchReturnDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReturnDetails.fulfilled, (state, action) => {
        state.loading = false;
        state.currentReturn = action.payload;
      })
      .addCase(fetchReturnDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Create Return
      .addCase(createReturn.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createReturn.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
      })
      .addCase(createReturn.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Update Status
      .addCase(updateReturnStatus.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateReturnStatus.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        if (state.currentReturn && state.currentReturn.id === action.payload.id) {
          state.currentReturn.status = action.payload.status;
          state.currentReturn.remarks += `\n${action.payload.remarks}`;
        }
      })
      .addCase(updateReturnStatus.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const { clearReturnState, clearCurrentReturn } = commerceReturnSlice.actions;
export default commerceReturnSlice.reducer;

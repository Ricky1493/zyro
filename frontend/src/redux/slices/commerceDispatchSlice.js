import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchDispatches = createAsyncThunk(
  'commerceDispatch/fetchDispatches',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getDispatches(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dispatches');
    }
  }
);

export const fetchDispatchDetails = createAsyncThunk(
  'commerceDispatch/fetchDispatchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getDispatchById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dispatch details');
    }
  }
);

export const fetchDispatchById = createAsyncThunk('commerceDispatch/fetchById', async ({ companyId, dispatchId }, { rejectWithValue }) => {
  try {
    const res = await commerceService.getDispatchById(companyId, dispatchId);
    return res.data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch dispatch');
  }
});

export const deleteDispatch = createAsyncThunk('commerceDispatch/delete', async ({ companyId, dispatchId }, { rejectWithValue }) => {
  try {
    const res = await commerceService.deleteDispatch(companyId, dispatchId);
    return dispatchId;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to delete dispatch');
  }
});

export const createDispatch = createAsyncThunk(
  'commerceDispatch/createDispatch',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const res = await commerceService.saveDispatch(companyId, data);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create dispatch');
    }
  }
);

const commerceDispatchSlice = createSlice({
  name: 'commerceDispatch',
  initialState: {
    dispatches: [],
    totalCount: 0,
    loading: false,
    error: null,
    dispatchDetail: null,
    dispatchDetailLoading: false,
    saveLoading: false
  },
  reducers: {
    clearDispatchDetail: (state) => {
      state.dispatchDetail = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDispatches.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchDispatches.fulfilled, (state, action) => {
        state.loading = false;
        state.dispatches = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchDispatches.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchDispatchDetails.pending, (state) => { state.dispatchDetailLoading = true; state.error = null; })
      .addCase(fetchDispatchDetails.fulfilled, (state, action) => {
        state.dispatchDetailLoading = false;
        state.dispatchDetail = action.payload;
      })
      .addCase(fetchDispatchDetails.rejected, (state, action) => {
        state.dispatchDetailLoading = false;
        state.error = action.payload;
      });

    builder
      .addCase(createDispatch.pending, (state) => { state.saveLoading = true; })
      .addCase(createDispatch.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(createDispatch.rejected, (state) => { state.saveLoading = false; });

    builder
      .addCase(deleteDispatch.pending, (state) => { state.saveLoading = true; state.error = null; })
      .addCase(deleteDispatch.fulfilled, (state, action) => {
        state.saveLoading = false;
        state.dispatches = state.dispatches.filter(d => d.id !== action.payload);
        if (state.dispatchDetail && state.dispatchDetail.id === action.payload) {
          state.dispatchDetail = null;
        }
      })
      .addCase(deleteDispatch.rejected, (state, action) => {
        state.saveLoading = false;
        state.error = action.payload;
      });
  }
});

export const { clearDispatchDetail } = commerceDispatchSlice.actions;
export default commerceDispatchSlice.reducer;

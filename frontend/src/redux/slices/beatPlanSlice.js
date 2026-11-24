import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fieldSalesService } from '../../services/fieldSalesServices';

export const fetchBeatPlans = createAsyncThunk(
  'beatPlans/fetchAll',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getBeatPlans(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch beat plans');
    }
  }
);

export const fetchBeatPlanDetails = createAsyncThunk(
  'beatPlans/fetchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getBeatPlanById(companyId, id);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch beat plan details');
    }
  }
);

export const createBeatPlan = createAsyncThunk(
  'beatPlans/create',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.createBeatPlan(companyId, data);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create beat plan');
    }
  }
);

export const updateBeatPlan = createAsyncThunk(
  'beatPlans/update',
  async ({ companyId, id, data }, { rejectWithValue }) => {
    try {
      await fieldSalesService.updateBeatPlan(companyId, id, data);
      return { id, data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update beat plan');
    }
  }
);

export const deleteBeatPlan = createAsyncThunk(
  'beatPlans/delete',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      await fieldSalesService.deleteBeatPlan(companyId, id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete beat plan');
    }
  }
);

const beatPlanSlice = createSlice({
  name: 'beatPlans',
  initialState: {
    items: [],
    totalCount: 0,
    loading: false,
    error: null,
    currentPlan: null,
    detailsLoading: false,
    saveLoading: false,
  },
  reducers: {
    clearCurrentPlan: (state) => { state.currentPlan = null; },
    clearBeatPlanError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBeatPlans.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchBeatPlans.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchBeatPlans.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

      .addCase(fetchBeatPlanDetails.pending, (state) => { state.detailsLoading = true; state.error = null; })
      .addCase(fetchBeatPlanDetails.fulfilled, (state, action) => { state.detailsLoading = false; state.currentPlan = action.payload; })
      .addCase(fetchBeatPlanDetails.rejected, (state, action) => { state.detailsLoading = false; state.error = action.payload; })

      .addCase(createBeatPlan.pending, (state) => { state.saveLoading = true; })
      .addCase(createBeatPlan.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(createBeatPlan.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; })

      .addCase(updateBeatPlan.pending, (state) => { state.saveLoading = true; })
      .addCase(updateBeatPlan.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(updateBeatPlan.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; })

      .addCase(deleteBeatPlan.pending, (state) => { state.saveLoading = true; })
      .addCase(deleteBeatPlan.fulfilled, (state, action) => {
        state.saveLoading = false;
        state.items = state.items.filter(i => i.id !== action.payload);
      })
      .addCase(deleteBeatPlan.rejected, (state, action) => { state.saveLoading = false; state.error = action.payload; });
  }
});

export const { clearCurrentPlan, clearBeatPlanError } = beatPlanSlice.actions;
export default beatPlanSlice.reducer;

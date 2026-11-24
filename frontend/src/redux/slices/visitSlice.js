import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fieldSalesService } from '../../services/fieldSalesServices';

export const fetchVisits = createAsyncThunk(
  'visits/fetchAll',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getVisits(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch visits');
    }
  }
);

export const fetchVisitDetails = createAsyncThunk(
  'visits/fetchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getVisitById(companyId, id);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch visit details');
    }
  }
);

export const createVisit = createAsyncThunk(
  'visits/create',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.createVisit(companyId, data);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create visit');
    }
  }
);

export const updateVisit = createAsyncThunk(
  'visits/update',
  async ({ companyId, id, data }, { rejectWithValue }) => {
    try {
      await fieldSalesService.updateVisit(companyId, id, data);
      return { id, data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update visit');
    }
  }
);

export const cancelVisit = createAsyncThunk(
  'visits/cancel',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      await fieldSalesService.cancelVisit(companyId, id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to cancel visit');
    }
  }
);

// Actions
export const checkInVisit = createAsyncThunk('visits/checkIn', async ({ companyId, id, data }, { rejectWithValue }) => {
  try {
    await fieldSalesService.checkInVisit(companyId, id, data);
    return id;
  } catch (error) { return rejectWithValue(error.response?.data?.message || 'Failed to check-in'); }
});

export const checkOutVisit = createAsyncThunk('visits/checkOut', async ({ companyId, id, data }, { rejectWithValue }) => {
  try {
    await fieldSalesService.checkOutVisit(companyId, id, data);
    return id;
  } catch (error) { return rejectWithValue(error.response?.data?.message || 'Failed to check-out'); }
});

export const saveVisitNotes = createAsyncThunk('visits/saveNotes', async ({ companyId, id, data }, { rejectWithValue }) => {
  try {
    await fieldSalesService.saveVisitNotes(companyId, id, data);
    return { id, data };
  } catch (error) { return rejectWithValue(error.response?.data?.message || 'Failed to save notes'); }
});

export const saveVisitOutcome = createAsyncThunk('visits/saveOutcome', async ({ companyId, id, data }, { rejectWithValue }) => {
  try {
    await fieldSalesService.saveVisitOutcome(companyId, id, data);
    return { id, data };
  } catch (error) { return rejectWithValue(error.response?.data?.message || 'Failed to save outcome'); }
});


const visitSlice = createSlice({
  name: 'visits',
  initialState: {
    items: [],
    totalCount: 0,
    loading: false,
    error: null,
    currentVisit: null,
    detailsLoading: false,
    actionLoading: false,
  },
  reducers: {
    clearCurrentVisit: (state) => { state.currentVisit = null; },
    clearVisitError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchVisits.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchVisits.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchVisits.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      
      // Fetch Details
      .addCase(fetchVisitDetails.pending, (state) => { state.detailsLoading = true; state.error = null; })
      .addCase(fetchVisitDetails.fulfilled, (state, action) => { state.detailsLoading = false; state.currentVisit = action.payload; })
      .addCase(fetchVisitDetails.rejected, (state, action) => { state.detailsLoading = false; state.error = action.payload; })
      
      // Create/Update/Actions
      .addCase(createVisit.pending, (state) => { state.actionLoading = true; })
      .addCase(createVisit.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(createVisit.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })

      .addCase(updateVisit.pending, (state) => { state.actionLoading = true; })
      .addCase(updateVisit.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(updateVisit.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })
      
      .addCase(cancelVisit.pending, (state) => { state.actionLoading = true; })
      .addCase(cancelVisit.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(cancelVisit.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })
      
      .addCase(checkInVisit.pending, (state) => { state.actionLoading = true; })
      .addCase(checkInVisit.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(checkInVisit.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })
      
      .addCase(checkOutVisit.pending, (state) => { state.actionLoading = true; })
      .addCase(checkOutVisit.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(checkOutVisit.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })
      
      .addCase(saveVisitNotes.pending, (state) => { state.actionLoading = true; })
      .addCase(saveVisitNotes.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(saveVisitNotes.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })
      
      .addCase(saveVisitOutcome.pending, (state) => { state.actionLoading = true; })
      .addCase(saveVisitOutcome.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(saveVisitOutcome.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; });
  }
});

export const { clearCurrentVisit, clearVisitError } = visitSlice.actions;
export default visitSlice.reducer;

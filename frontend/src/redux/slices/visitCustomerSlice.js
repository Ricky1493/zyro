import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fieldSalesService } from '../../services/fieldSalesServices';

export const fetchVisitCustomers = createAsyncThunk(
  'visitCustomers/fetchAll',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getVisitCustomers(companyId, params);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch visit customers');
    }
  }
);

export const fetchVisitCustomerDetails = createAsyncThunk(
  'visitCustomers/fetchDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getVisitCustomerById(companyId, id);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch visit customer details');
    }
  }
);

export const fetchTeamEmployees = createAsyncThunk(
  'visitCustomers/fetchTeamEmployees',
  async ({ companyId }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.getTeamEmployees(companyId);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch team employees');
    }
  }
);

export const createVisitCustomer = createAsyncThunk(
  'visitCustomers/create',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const response = await fieldSalesService.createVisitCustomer(companyId, data);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create visit customer');
    }
  }
);

export const updateVisitCustomer = createAsyncThunk(
  'visitCustomers/update',
  async ({ companyId, id, data }, { rejectWithValue }) => {
    try {
      await fieldSalesService.updateVisitCustomer(companyId, id, data);
      return { id, data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update visit customer');
    }
  }
);

export const deleteVisitCustomer = createAsyncThunk(
  'visitCustomers/delete',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      await fieldSalesService.deleteVisitCustomer(companyId, id);
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete visit customer');
    }
  }
);

const visitCustomerSlice = createSlice({
  name: 'visitCustomers',
  initialState: {
    items: [],
    totalCount: 0,
    loading: false,
    error: null,
    currentCustomer: null,
    detailsLoading: false,
    teamEmployees: [],
    teamLoading: false,
    actionLoading: false,
  },
  reducers: {
    clearCurrentCustomer: (state) => { state.currentCustomer = null; },
    clearCustomerError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      // Fetch All
      .addCase(fetchVisitCustomers.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchVisitCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchVisitCustomers.rejected, (state, action) => { state.loading = false; state.error = action.payload; })

      // Fetch Details
      .addCase(fetchVisitCustomerDetails.pending, (state) => { state.detailsLoading = true; state.error = null; })
      .addCase(fetchVisitCustomerDetails.fulfilled, (state, action) => { state.detailsLoading = false; state.currentCustomer = action.payload; })
      .addCase(fetchVisitCustomerDetails.rejected, (state, action) => { state.detailsLoading = false; state.error = action.payload; })

      // Fetch Team Employees
      .addCase(fetchTeamEmployees.pending, (state) => { state.teamLoading = true; })
      .addCase(fetchTeamEmployees.fulfilled, (state, action) => {
        state.teamLoading = false;
        state.teamEmployees = action.payload || [];
      })
      .addCase(fetchTeamEmployees.rejected, (state) => { state.teamLoading = false; })

      // Actions
      .addCase(createVisitCustomer.pending, (state) => { state.actionLoading = true; })
      .addCase(createVisitCustomer.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(createVisitCustomer.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })

      .addCase(updateVisitCustomer.pending, (state) => { state.actionLoading = true; })
      .addCase(updateVisitCustomer.fulfilled, (state) => { state.actionLoading = false; })
      .addCase(updateVisitCustomer.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; })

      .addCase(deleteVisitCustomer.pending, (state) => { state.actionLoading = true; })
      .addCase(deleteVisitCustomer.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      .addCase(deleteVisitCustomer.rejected, (state, action) => { state.actionLoading = false; state.error = action.payload; });
  }
});

export const { clearCurrentCustomer, clearCustomerError } = visitCustomerSlice.actions;
export default visitCustomerSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';
import toast from 'react-hot-toast';

export const fetchDealerCreditSummary = createAsyncThunk(
  'commerceCredit/fetchDealerCreditSummary',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerCreditSummary(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch credit summary');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const addDealerLedgerEntry = createAsyncThunk(
  'commerceCredit/addDealerLedgerEntry',
  async ({ companyId, dealerId, data }, { rejectWithValue }) => {
    try {
      const response = await commerceService.addDealerLedgerEntry(companyId, dealerId, data);
      toast.success(response.data.message || 'Ledger entry added');
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add ledger entry');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchDealerLedger = createAsyncThunk(
  'commerceCredit/fetchDealerLedger',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerLedger(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch ledger');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchDealerLedgerSummary = createAsyncThunk(
  'commerceCredit/fetchDealerLedgerSummary',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerLedgerSummary(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const updateDealerCreditLimit = createAsyncThunk(
  'commerceCredit/updateDealerCreditLimit',
  async ({ companyId, dealerId, creditLimit }, { rejectWithValue }) => {
    try {
      await commerceService.updateDealerCreditLimit(companyId, dealerId, creditLimit);
      toast.success('Credit limit updated');
      return creditLimit;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update credit limit');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchDealerCreditHistory = createAsyncThunk(
  'commerceCredit/fetchDealerCreditHistory',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerCreditHistory(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch credit history');
    }
  }
);

const commerceCreditSlice = createSlice({
  name: 'commerceCredit',
  initialState: {
    summary: null,
    creditHistory: [],
    ledger: [],
    ledgerSummary: null,
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDealerCreditSummary.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDealerCreditSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(fetchDealerCreditSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDealerLedger.fulfilled, (state, action) => {
        state.ledger = action.payload || [];
      })
      .addCase(fetchDealerLedgerSummary.fulfilled, (state, action) => {
        state.ledgerSummary = action.payload;
      })
      .addCase(fetchDealerCreditHistory.fulfilled, (state, action) => {
        state.creditHistory = action.payload || [];
      })
      .addCase(updateDealerCreditLimit.fulfilled, (state, action) => {
        if (state.summary) {
          state.summary.creditLimit = action.payload;
          state.summary.availableCredit = Math.max(action.payload - (state.summary.outstandingAmount || 0), 0);
        }
      });
  }
});

export default commerceCreditSlice.reducer;

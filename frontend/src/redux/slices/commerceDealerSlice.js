import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchDealers = createAsyncThunk(
  'commerceDealer/fetchDealers',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getDealers(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dealers');
    }
  }
);

export const fetchDealerDetails = createAsyncThunk(
  'commerceDealer/fetchDealerDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getDealerById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch dealer details');
    }
  }
);

const commerceDealerSlice = createSlice({
  name: 'commerceDealer',
  initialState: {
    dealers: [],
    totalCount: 0,
    loading: false,
    error: null,
    dealerDetail: null,
    dealerDetailLoading: false,
  },
  reducers: {
    clearDealerDetail: (state) => { state.dealerDetail = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDealers.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchDealers.fulfilled, (state, action) => {
        state.loading = false;
        state.dealers = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchDealers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchDealerDetails.pending, (state) => { state.dealerDetailLoading = true; })
      .addCase(fetchDealerDetails.fulfilled, (state, action) => {
        state.dealerDetailLoading = false;
        state.dealerDetail = action.payload;
      })
      .addCase(fetchDealerDetails.rejected, (state) => { state.dealerDetailLoading = false; });
  }
});

export const { clearDealerDetail } = commerceDealerSlice.actions;
export default commerceDealerSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';
import toast from 'react-hot-toast';

export const fetchDealerPricing = createAsyncThunk(
  'commercePricing/fetchDealerPricing',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerPricing(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch dealer pricing');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const saveDealerPricing = createAsyncThunk(
  'commercePricing/saveDealerPricing',
  async ({ companyId, dealerId, data }, { rejectWithValue }) => {
    try {
      const response = await commerceService.saveDealerPricing(companyId, dealerId, data);
      toast.success(response.data.message || 'Pricing updated');
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update pricing');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

export const fetchDealerPricingHistory = createAsyncThunk(
  'commercePricing/fetchDealerPricingHistory',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerPricingHistory(companyId, dealerId);
      return response.data.data;
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch pricing history');
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

const commercePricingSlice = createSlice({
  name: 'commercePricing',
  initialState: {
    pricingList: [],
    pricingHistory: [],
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDealerPricing.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDealerPricing.fulfilled, (state, action) => {
        state.loading = false;
        state.pricingList = action.payload;
      })
      .addCase(fetchDealerPricing.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDealerPricingHistory.fulfilled, (state, action) => {
        state.pricingHistory = action.payload || [];
      });
  }
});

export default commercePricingSlice.reducer;

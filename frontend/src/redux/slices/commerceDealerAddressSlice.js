import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchDealerAddresses = createAsyncThunk(
  'commerceDealerAddress/fetchList',
  async ({ companyId, dealerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getDealerAddresses(companyId, dealerId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch addresses');
    }
  }
);

export const saveDealerAddress = createAsyncThunk(
  'commerceDealerAddress/save',
  async ({ companyId, dealerId, addressData, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.saveDealerAddress(companyId, dealerId, addressData, addressId);
      return { success: true };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to save address');
    }
  }
);

export const deleteDealerAddress = createAsyncThunk(
  'commerceDealerAddress/delete',
  async ({ companyId, dealerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.deleteDealerAddress(companyId, dealerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete address');
    }
  }
);

export const setDealerDefaultBilling = createAsyncThunk(
  'commerceDealerAddress/setDefaultBilling',
  async ({ companyId, dealerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.setDealerAddressDefaultBilling(companyId, dealerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to set default billing');
    }
  }
);

export const setDealerDefaultShipping = createAsyncThunk(
  'commerceDealerAddress/setDefaultShipping',
  async ({ companyId, dealerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.setDealerAddressDefaultShipping(companyId, dealerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to set default shipping');
    }
  }
);

const commerceDealerAddressSlice = createSlice({
  name: 'commerceDealerAddress',
  initialState: {
    addresses: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearDealerAddressError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDealerAddresses.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchDealerAddresses.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload?.data || [];
      })
      .addCase(fetchDealerAddresses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(setDealerDefaultBilling.fulfilled, (state, action) => {
        const addressId = action.payload;
        state.addresses.forEach(a => {
          if (a.addressId === addressId) a.isDefaultBilling = true;
          else a.isDefaultBilling = false;
        });
      })
      .addCase(setDealerDefaultShipping.fulfilled, (state, action) => {
        const addressId = action.payload;
        state.addresses.forEach(a => {
          if (a.addressId === addressId) a.isDefaultShipping = true;
          else a.isDefaultShipping = false;
        });
      })
      .addCase(deleteDealerAddress.fulfilled, (state, action) => {
        state.addresses = state.addresses.filter(a => a.addressId !== action.payload);
      });
  }
});

export const { clearDealerAddressError } = commerceDealerAddressSlice.actions;
export default commerceDealerAddressSlice.reducer;

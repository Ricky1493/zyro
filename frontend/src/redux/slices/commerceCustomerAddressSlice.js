import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchCustomerAddresses = createAsyncThunk(
  'commerceCustomerAddress/fetchList',
  async ({ companyId, customerId }, { rejectWithValue }) => {
    try {
      const response = await commerceService.getCustomerAddresses(companyId, customerId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch addresses');
    }
  }
);

export const saveCustomerAddress = createAsyncThunk(
  'commerceCustomerAddress/save',
  async ({ companyId, customerId, addressData, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.saveCustomerAddress(companyId, customerId, addressData, addressId);
      return { success: true };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to save address');
    }
  }
);

export const deleteCustomerAddress = createAsyncThunk(
  'commerceCustomerAddress/delete',
  async ({ companyId, customerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.deleteCustomerAddress(companyId, customerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete address');
    }
  }
);

export const setCustomerDefaultBilling = createAsyncThunk(
  'commerceCustomerAddress/setDefaultBilling',
  async ({ companyId, customerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.setCustomerAddressDefaultBilling(companyId, customerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to set default billing');
    }
  }
);

export const setCustomerDefaultShipping = createAsyncThunk(
  'commerceCustomerAddress/setDefaultShipping',
  async ({ companyId, customerId, addressId }, { rejectWithValue }) => {
    try {
      await commerceService.setCustomerAddressDefaultShipping(companyId, customerId, addressId);
      return addressId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to set default shipping');
    }
  }
);

const commerceCustomerAddressSlice = createSlice({
  name: 'commerceCustomerAddress',
  initialState: {
    addresses: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearCustomerAddressError: (state) => { state.error = null; }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomerAddresses.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchCustomerAddresses.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload?.data || [];
      })
      .addCase(fetchCustomerAddresses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(setCustomerDefaultBilling.fulfilled, (state, action) => {
        const addressId = action.payload;
        state.addresses.forEach(a => {
          if (a.addressId === addressId) a.isDefaultBilling = true;
          else a.isDefaultBilling = false;
        });
      })
      .addCase(setCustomerDefaultShipping.fulfilled, (state, action) => {
        const addressId = action.payload;
        state.addresses.forEach(a => {
          if (a.addressId === addressId) a.isDefaultShipping = true;
          else a.isDefaultShipping = false;
        });
      })
      .addCase(deleteCustomerAddress.fulfilled, (state, action) => {
        state.addresses = state.addresses.filter(a => a.addressId !== action.payload);
      });
  }
});

export const { clearCustomerAddressError } = commerceCustomerAddressSlice.actions;
export default commerceCustomerAddressSlice.reducer;

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { commerceService } from '../../services/commerceServices';

export const fetchOrders = createAsyncThunk(
  'commerceOrder/fetchOrders',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getOrders(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch orders');
    }
  }
);

export const fetchOrderDetails = createAsyncThunk(
  'commerceOrder/fetchOrderDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await commerceService.getOrderById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch order details');
    }
  }
);

export const createOrder = createAsyncThunk(
  'commerceOrder/createOrder',
  async ({ companyId, data }, { rejectWithValue }) => {
    try {
      const res = await commerceService.saveOrder(companyId, data, 0);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to create order');
    }
  }
);

export const updateOrder = createAsyncThunk(
  'commerceOrder/updateOrder',
  async ({ companyId, id, data }, { rejectWithValue }) => {
    try {
      const res = await commerceService.saveOrder(companyId, data, id);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update order');
    }
  }
);

export const updateOrderStatus = createAsyncThunk(
  'commerceOrder/updateOrderStatus',
  async ({ companyId, id, status, remarks }, { rejectWithValue }) => {
    try {
      const res = await commerceService.updateOrderStatus(companyId, id, status, remarks);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to update status');
    }
  }
);

const commerceOrderSlice = createSlice({
  name: 'commerceOrder',
  initialState: {
    orders: [],
    totalCount: 0,
    loading: false,
    error: null,
    orderDetail: null,
    orderDetailLoading: false,
    saveLoading: false,
    statusLoading: false,
  },
  reducers: {
    clearOrderDetail: (state) => {
      state.orderDetail = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    builder
      .addCase(fetchOrderDetails.pending, (state) => { state.orderDetailLoading = true; state.error = null; })
      .addCase(fetchOrderDetails.fulfilled, (state, action) => {
        state.orderDetailLoading = false;
        state.orderDetail = action.payload;
      })
      .addCase(fetchOrderDetails.rejected, (state, action) => {
        state.orderDetailLoading = false;
        state.error = action.payload;
      });

    builder
      .addCase(createOrder.pending, (state) => { state.saveLoading = true; })
      .addCase(createOrder.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(createOrder.rejected, (state) => { state.saveLoading = false; });

    builder
      .addCase(updateOrder.pending, (state) => { state.saveLoading = true; })
      .addCase(updateOrder.fulfilled, (state) => { state.saveLoading = false; })
      .addCase(updateOrder.rejected, (state) => { state.saveLoading = false; });

    builder
      .addCase(updateOrderStatus.pending, (state) => { state.statusLoading = true; })
      .addCase(updateOrderStatus.fulfilled, (state) => { state.statusLoading = false; })
      .addCase(updateOrderStatus.rejected, (state) => { state.statusLoading = false; });
  }
});

export const { clearOrderDetail } = commerceOrderSlice.actions;
export default commerceOrderSlice.reducer;

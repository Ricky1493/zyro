import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caAuditLogService } from '../../services/companyAdminServices';

export const fetchAuditLogs = createAsyncThunk('auditLogs/fetchAll', async ({ companyId, params }, { rejectWithValue }) => {
  try {
    const { data } = await caAuditLogService.getAll(companyId, params);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch audit logs');
  }
});

const auditLogSlice = createSlice({
  name: 'auditLogs',
  initialState: {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 20,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAuditLogs.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchAuditLogs.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchAuditLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default auditLogSlice.reducer;

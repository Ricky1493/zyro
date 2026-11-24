import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caEmployeeService } from '../../services/companyAdminServices';

export const fetchEmployees = createAsyncThunk('employees/fetchAll', async ({ companyId, params }, { rejectWithValue }) => {
  try {
    const { data } = await caEmployeeService.getAll(companyId, params);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch employees');
  }
});

const employeeSlice = createSlice({
  name: 'employees',
  initialState: {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 15,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchEmployees.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.totalCount = action.payload.totalCount;
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default employeeSlice.reducer;

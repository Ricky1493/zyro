import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caRoleService } from '../../services/companyAdminServices';

export const fetchRoles = createAsyncThunk('roles/fetchAll', async (companyId, { rejectWithValue }) => {
  try {
    const { data } = await caRoleService.getAll(companyId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch roles');
  }
});

const roleSlice = createSlice({
  name: 'roles',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoles.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchRoles.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchRoles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default roleSlice.reducer;

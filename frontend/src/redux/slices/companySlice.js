import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { companyService } from '../../services/apiServices';

export const fetchCompanies = createAsyncThunk('company/fetchAll', async (params, { rejectWithValue }) => {
  try {
    const { data } = await companyService.getAll(params);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch companies');
  }
});

export const fetchCompanyById = createAsyncThunk('company/fetchById', async (id, { rejectWithValue }) => {
  try {
    const { data } = await companyService.getById(id);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch company');
  }
});

export const saveCompany = createAsyncThunk('company/save', async (formData, { rejectWithValue }) => {
  try {
    const { data } = await companyService.save(formData);
    return data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to save company');
  }
});

export const setCompanyStatus = createAsyncThunk('company/setStatus', async ({ id, status }, { rejectWithValue }) => {
  try {
    await companyService.setStatus(id, status);
    return { id, status };
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to update status');
  }
});

const companySlice = createSlice({
  name: 'company',
  initialState: {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 10,
    selected: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearSelected: (state) => { state.selected = null; },
    clearError: (state) => { state.error = null; },
    setPage: (state, action) => { state.page = action.payload; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCompanies.pending, (state) => { state.loading = true; })
      .addCase(fetchCompanies.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || [];
        state.totalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchCompanies.rejected, (state, action) => {
        state.loading = false; state.error = action.payload;
      })
      .addCase(fetchCompanyById.fulfilled, (state, action) => { state.selected = action.payload; })
      .addCase(setCompanyStatus.fulfilled, (state, action) => {
        const idx = state.items.findIndex(c => c.id === action.payload.id);
        if (idx !== -1) state.items[idx].status = action.payload.status;
      });
  },
});

export const { clearSelected, clearError, setPage } = companySlice.actions;
export default companySlice.reducer;

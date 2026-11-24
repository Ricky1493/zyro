import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caSettingsService } from '../../services/companyAdminServices';

export const fetchCaSettings = createAsyncThunk('caSettings/fetch', async (companyId, { rejectWithValue }) => {
  try {
    const { data } = await caSettingsService.get(companyId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Failed to fetch settings');
  }
});

const caSettingsSlice = createSlice({
  name: 'caSettings',
  initialState: {
    data: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCaSettings.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchCaSettings.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchCaSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default caSettingsSlice.reducer;

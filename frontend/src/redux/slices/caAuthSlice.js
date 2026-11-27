import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { caAuthService } from '../../services/companyAdminServices';
import { companyAdminUserService } from '../../services/apiServices';

export const caLoginAsync = createAsyncThunk('caAuth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await caAuthService.login(credentials);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

export const caImpersonateAsync = createAsyncThunk('caAuth/impersonate', async (companyId, { rejectWithValue }) => {
  try {
    const { data } = await companyAdminUserService.impersonate(companyId);
    return data.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Impersonation failed');
  }
});

export const caLogoutAsync = createAsyncThunk('caAuth/logout', async (_, { getState, rejectWithValue }) => {
  try {
    const token = localStorage.getItem('caRefreshToken');
    if (token) await caAuthService.logout(token);
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Logout failed');
  }
});

const getStoredCaUser = () => {
  try {
    const raw = localStorage.getItem('caUser');
    return raw && raw !== 'undefined' ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('caUser');
    return null;
  }
};

const caAuthSlice = createSlice({
  name: 'caAuth',
  initialState: {
    user: getStoredCaUser(),
    loading: false,
    error: null,
    isAuthenticated: !!localStorage.getItem('caAccessToken'),
  },
  reducers: {
    caClearError: (state) => { state.error = null; },
    caSetAllowedMenus: (state, action) => {
      if (state.user) {
        state.user = { ...state.user, allowedMenus: action.payload || [] };
        localStorage.setItem('caUser', JSON.stringify(state.user));
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(caLoginAsync.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(caLoginAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        const u = action.payload;
        state.user = {
          id: u.id, companyId: u.companyId, fullName: u.fullName, email: u.email,
          companyName: u.companyName, companyCode: u.companyCode,
          roleName: u.roleName, roleId: u.roleId, themeColor: u.themeColor,
          permissions: u.permissions,
          allowedMenus: u.allowedMenus || []
        };
        localStorage.setItem('caAccessToken', u.accessToken);
        localStorage.setItem('caRefreshToken', u.refreshToken);
        localStorage.setItem('caUser', JSON.stringify(state.user));
      })
      .addCase(caImpersonateAsync.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(caImpersonateAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        const u = action.payload;
        state.user = {
          id: u.id, companyId: u.companyId, fullName: u.fullName, email: u.email,
          companyName: u.companyName, companyCode: u.companyCode,
          roleName: u.roleName, roleId: u.roleId, themeColor: u.themeColor,
          permissions: u.permissions,
          allowedMenus: u.allowedMenus || []
        };
        localStorage.setItem('caAccessToken', u.accessToken);
        localStorage.setItem('caRefreshToken', u.refreshToken);
        localStorage.setItem('caUser', JSON.stringify(state.user));
      })
      .addCase(caImpersonateAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(caLoginAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(caLogoutAsync.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        localStorage.removeItem('caAccessToken');
        localStorage.removeItem('caRefreshToken');
        localStorage.removeItem('caUser');
      })
      .addCase(caLogoutAsync.rejected, (state) => {
        // Even if api fails, clear local state
        state.user = null;
        state.isAuthenticated = false;
        localStorage.removeItem('caAccessToken');
        localStorage.removeItem('caRefreshToken');
        localStorage.removeItem('caUser');
      });
  },
});

export const { caClearError, caSetAllowedMenus } = caAuthSlice.actions;
export default caAuthSlice.reducer;

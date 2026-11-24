import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { catalogService } from '../../services/catalogServices';

// ── Thunks ─────────────────────────────────────────────────────────────────

export const fetchHierarchyLevels = createAsyncThunk(
  'catalog/fetchHierarchyLevels',
  async (companyId, { rejectWithValue }) => {
    try {
      const res = await catalogService.getHierarchyLevels(companyId);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch levels');
    }
  }
);

export const fetchHierarchyNodes = createAsyncThunk(
  'catalog/fetchHierarchyNodes',
  async ({ companyId, levelId, parentId }, { rejectWithValue }) => {
    try {
      const res = await catalogService.getHierarchyNodes(companyId, levelId, parentId);
      return { levelId, nodes: res.data.data };
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch nodes');
    }
  }
);

export const fetchAllHierarchyNodes = createAsyncThunk(
  'catalog/fetchAllHierarchyNodes',
  async (companyId, { rejectWithValue }) => {
    try {
      const res = await catalogService.getAllHierarchyNodes(companyId);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed');
    }
  }
);

export const fetchProducts = createAsyncThunk(
  'catalog/fetchProducts',
  async ({ companyId, params }, { rejectWithValue }) => {
    try {
      const res = await catalogService.getAllProducts(companyId, params);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch products');
    }
  }
);

export const fetchProductDetails = createAsyncThunk(
  'catalog/fetchProductDetails',
  async ({ companyId, id }, { rejectWithValue }) => {
    try {
      const res = await catalogService.getProductById(companyId, id);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch product');
    }
  }
);

export const fetchCatalogDashboard = createAsyncThunk(
  'catalog/fetchDashboard',
  async (companyId, { rejectWithValue }) => {
    try {
      const res = await catalogService.getDashboard(companyId);
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed');
    }
  }
);

// ── Slice ───────────────────────────────────────────────────────────────────

const initialState = {
  // Hierarchy
  hierarchyLevels: [],
  hierarchyLevelsLoading: false,
  nodesByLevel: {},       // { [levelId]: HierarchyNodeDto[] }
  allNodes: [],
  nodesLoading: false,

  // Products
  products: [],
  productsTotalCount: 0,
  productsLoading: false,
  productsError: null,

  // Product Detail
  productDetail: null,
  productDetailLoading: false,

  // Dashboard
  dashboard: {
    totalProducts: 0, activeProducts: 0, inactiveProducts: 0, draftProducts: 0,
    statusDistribution: [], byHierarchy: []
  },
  dashboardLoading: false,
};

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    clearProductDetail: (state) => { state.productDetail = null; },
  },
  extraReducers: (builder) => {
    // Hierarchy Levels
    builder
      .addCase(fetchHierarchyLevels.pending, (state) => { state.hierarchyLevelsLoading = true; })
      .addCase(fetchHierarchyLevels.fulfilled, (state, action) => {
        state.hierarchyLevelsLoading = false;
        state.hierarchyLevels = action.payload || [];
      })
      .addCase(fetchHierarchyLevels.rejected, (state) => { state.hierarchyLevelsLoading = false; });

    // Hierarchy Nodes (by level)
    builder
      .addCase(fetchHierarchyNodes.pending, (state) => { state.nodesLoading = true; })
      .addCase(fetchHierarchyNodes.fulfilled, (state, action) => {
        state.nodesLoading = false;
        state.nodesByLevel[action.payload.levelId] = action.payload.nodes || [];
      })
      .addCase(fetchHierarchyNodes.rejected, (state) => { state.nodesLoading = false; });

    // All nodes
    builder
      .addCase(fetchAllHierarchyNodes.fulfilled, (state, action) => {
        state.allNodes = action.payload || [];
        const grouped = {};
        state.allNodes.forEach(n => {
          if (!grouped[n.levelId]) grouped[n.levelId] = [];
          grouped[n.levelId].push(n);
        });
        state.nodesByLevel = { ...state.nodesByLevel, ...grouped };
      });

    // Products
    builder
      .addCase(fetchProducts.pending, (state) => { state.productsLoading = true; state.productsError = null; })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.productsLoading = false;
        state.products = action.payload?.items || [];
        state.productsTotalCount = action.payload?.totalCount || 0;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.productsLoading = false;
        state.productsError = action.payload;
      });

    // Product Detail
    builder
      .addCase(fetchProductDetails.pending, (state) => { state.productDetailLoading = true; })
      .addCase(fetchProductDetails.fulfilled, (state, action) => {
        state.productDetailLoading = false;
        state.productDetail = action.payload;
      })
      .addCase(fetchProductDetails.rejected, (state) => { state.productDetailLoading = false; });

    // Dashboard
    builder
      .addCase(fetchCatalogDashboard.pending, (state) => { state.dashboardLoading = true; })
      .addCase(fetchCatalogDashboard.fulfilled, (state, action) => {
        state.dashboardLoading = false;
        state.dashboard = action.payload || initialState.dashboard;
      })
      .addCase(fetchCatalogDashboard.rejected, (state) => { state.dashboardLoading = false; });
  }
});

export const { clearProductDetail } = catalogSlice.actions;
export default catalogSlice.reducer;

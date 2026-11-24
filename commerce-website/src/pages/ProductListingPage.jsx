import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  Container, Grid, Box, Typography, TextField, MenuItem,
  Pagination, CircularProgress, IconButton, Stack, Drawer, Button,
  useTheme, useMediaQuery, Skeleton, Paper, alpha
} from '@mui/material';
import { LayoutGrid, SlidersHorizontal, X, Star } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { publicService } from '../services/api';
import ProductCard from '../components/catalog/ProductCard';
import ProductFilters from '../components/catalog/ProductFilters';

const ProductListingPage = () => {
  const { config } = useSelector((state) => state.company);
  const [searchParams, setSearchParams] = useSearchParams();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [filterData, setFilterData] = useState({ levels: [], nodes: [] });
  const [maxPrice, setMaxPrice] = useState(10000);

  // Filters state — driven from URL params where possible
  const [selectedNodes, setSelectedNodes] = useState([]);
  const [priceRange, setPriceRange] = useState([0, 10000]);
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const pageSize = 12;

  const searchQuery = searchParams.get('search') || '';
  const featuredParam = searchParams.get('featured') === 'true';
  const nodeIdParam = searchParams.get('nodeId');
  const nodeNameParam = searchParams.get('nodeName') || '';

  // Initialise node selection from URL param
  useEffect(() => {
    if (nodeIdParam && filterData.nodes.length > 0) {
      const nodeId = parseInt(nodeIdParam);
      if (!isNaN(nodeId)) {
        setSelectedNodes([nodeId]);
      }
    }
  }, [nodeIdParam, filterData.nodes]);

  useEffect(() => {
    if (config?.companyId) fetchFilters();
  }, [config]);

  useEffect(() => {
    if (config?.companyId) {
      setPage(1);
    }
  }, [searchQuery, featuredParam, selectedNodes, priceRange, sortBy]);

  useEffect(() => {
    if (config?.companyId) fetchProducts();
  }, [config, searchQuery, featuredParam, selectedNodes, priceRange, sortBy, page]);

  const fetchFilters = async () => {
    try {
      const { data } = await publicService.getFilters(config.companyId);
      if (data.success) setFilterData(data.data);
    } catch (err) { console.error('Error fetching filters', err); }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {
        companyId: config.companyId,
        search: searchQuery,
        sortBy,
        nodeIds: selectedNodes.join(','),
        page,
        pageSize,
        featured: featuredParam,
        minPrice: priceRange[0] > 0 ? priceRange[0] : undefined,
        maxPrice: priceRange[1] < maxPrice ? priceRange[1] : undefined,
      };
      const { data } = await publicService.searchProducts(params);
      if (data.success) {
        setProducts(data.items);
        setTotalCount(data.totalCount);
      }
    } catch (err) { console.error('Error fetching products', err); }
    finally { setLoading(false); }
  };

  const toggleNode = (nodeId) => {
    setSelectedNodes(prev => {
      const node = filterData.nodes.find(n => n.id === nodeId);
      if (!node) return prev;

      if (prev.includes(nodeId)) {
        // Deselect this node and all descendants
        const descendants = getDescendants(nodeId, filterData.nodes);
        return prev.filter(id => id !== nodeId && !descendants.includes(id));
      } else {
        // Select this node, deselect siblings at same level
        const siblings = filterData.nodes
          .filter(n => n.levelId === node.levelId && n.parentId === node.parentId)
          .map(n => n.id);
        const descendants = siblings.flatMap(sid => getDescendants(sid, filterData.nodes));
        return [...prev.filter(id => !siblings.includes(id) && !descendants.includes(id)), nodeId];
      }
    });
    setPage(1);
  };

  const clearNode = (nodeId) => {
    const descendants = getDescendants(nodeId, filterData.nodes);
    setSelectedNodes(prev => prev.filter(id => id !== nodeId && !descendants.includes(id)));
    setPage(1);
  };

  const getDescendants = (nodeId, allNodes) => {
    const children = allNodes.filter(n => n.parentId === nodeId).map(n => n.id);
    return [...children, ...children.flatMap(id => getDescendants(id, allNodes))];
  };

  const clearFilters = () => {
    setSelectedNodes([]);
    setPriceRange([0, maxPrice]);
    setPage(1);
  };

  const getTitle = () => {
    if (featuredParam) return 'Featured Products';
    if (nodeNameParam) return nodeNameParam;
    if (searchQuery) return `Results for "${searchQuery}"`;
    return 'All Products';
  };

  const FilterPanel = () => (
    <Box sx={{ position: 'sticky', top: 88, maxHeight: 'calc(100vh - 108px)', overflowY: 'auto', pr: 1 }}>
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          borderRadius: 3,
          border: '1px solid',
          borderColor: alpha('#e5e7eb', 0.8),
          bgcolor: 'white',
          boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        }}
      >
        <ProductFilters
          filterData={filterData}
          selectedNodes={selectedNodes}
          onToggleNode={toggleNode}
          onClearNode={clearNode}
          priceRange={priceRange}
          onPriceChange={setPriceRange}
          maxPossiblePrice={maxPrice}
        />
      </Paper>
    </Box>
  );

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Grid container spacing={4}>
        {/* Sidebar — Desktop */}
        {!isMobile && (
          <Grid item md={3}>
            <FilterPanel />
          </Grid>
        )}

        {/* Main Content */}
        <Grid item xs={12} md={9}>
          {/* Page Header */}
          <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Box display="flex" alignItems="center" gap={1.5}>
                {featuredParam && <Star size={22} fill="#f59e0b" color="#f59e0b" />}
                <Typography variant="h4" sx={{ fontWeight: 900, color: '#111827', letterSpacing: -0.5 }}>
                  {getTitle()}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {loading ? 'Loading...' : `${totalCount} product${totalCount !== 1 ? 's' : ''} found`}
              </Typography>
            </Box>
            <Stack direction="row" spacing={2} alignItems="center">
              {isMobile && (
                <Button
                  variant="outlined"
                  startIcon={<SlidersHorizontal size={16} />}
                  onClick={() => setMobileFilterOpen(true)}
                  sx={{ borderRadius: 2, borderColor: alpha('#6366f1', 0.4), color: '#6366f1' }}
                >
                  Filters {selectedNodes.length > 0 && `(${selectedNodes.length})`}
                </Button>
              )}
              <TextField
                select size="small" label="Sort By" value={sortBy}
                onChange={e => { setSortBy(e.target.value); setPage(1); }}
                sx={{ width: 170, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              >
                <MenuItem value="newest">Newest First</MenuItem>
                <MenuItem value="price_low">Price: Low to High</MenuItem>
                <MenuItem value="price_high">Price: High to Low</MenuItem>
                <MenuItem value="name">Name: A to Z</MenuItem>
              </TextField>
            </Stack>
          </Box>

          {/* Product Grid */}
          {loading ? (
            <Grid container spacing={3}>
              {Array.from({ length: 8 }).map((_, i) => (
                <Grid item xs={12} sm={6} lg={4} key={i}>
                  <Skeleton variant="rounded" height={380} sx={{ borderRadius: 3 }} />
                </Grid>
              ))}
            </Grid>
          ) : products.length > 0 ? (
            <Grid container spacing={3}>
              {products.map((product) => (
                <Grid item xs={12} sm={6} lg={4} key={product.id} sx={{ display: 'flex' }}>
                  <ProductCard product={product} config={config} />
                </Grid>
              ))}
            </Grid>
          ) : (
            <Box sx={{ py: 12, textAlign: 'center' }}>
              <Typography variant="h5" fontWeight={700} color="text.secondary" gutterBottom>No products found</Typography>
              <Typography color="text.disabled" mb={3}>Try adjusting your filters or search query.</Typography>
              <Button variant="outlined" onClick={clearFilters} sx={{ borderRadius: 2 }}>Clear All Filters</Button>
            </Box>
          )}

          {/* Pagination */}
          {!loading && totalCount > pageSize && (
            <Box sx={{ mt: 6, display: 'flex', justifyContent: 'center' }}>
              <Pagination
                count={Math.ceil(totalCount / pageSize)}
                page={page}
                onChange={(_, v) => { setPage(v); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                color="primary"
                size="large"
                sx={{
                  '& .MuiPaginationItem-root': { borderRadius: 2, fontWeight: 600 },
                  '& .Mui-selected': {
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%) !important',
                    color: 'white !important',
                  }
                }}
              />
            </Box>
          )}
        </Grid>
      </Grid>

      {/* Mobile Filter Drawer */}
      <Drawer
        anchor="left"
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
        PaperProps={{ sx: { width: 300, p: 3 } }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" fontWeight={700}>Filters</Typography>
          <IconButton onClick={() => setMobileFilterOpen(false)}><X size={20} /></IconButton>
        </Box>
        <ProductFilters
          filterData={filterData}
          selectedNodes={selectedNodes}
          onToggleNode={toggleNode}
          onClearNode={clearNode}
          priceRange={priceRange}
          onPriceChange={setPriceRange}
          maxPossiblePrice={maxPrice}
        />
        <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Button variant="contained" fullWidth onClick={() => setMobileFilterOpen(false)}
            sx={{ borderRadius: 2, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)' }}>
            Apply Filters
          </Button>
          {selectedNodes.length > 0 && (
            <Button variant="outlined" fullWidth onClick={() => { clearFilters(); setMobileFilterOpen(false); }} sx={{ borderRadius: 2 }}>
              Clear All
            </Button>
          )}
        </Box>
      </Drawer>
    </Container>
  );
};

export default ProductListingPage;

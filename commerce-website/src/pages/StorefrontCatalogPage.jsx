import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Container, Typography, Paper, FormControl,
  Select, MenuItem, Slider, Checkbox, FormControlLabel,
  Divider, Button, Breadcrumbs, Link, CircularProgress,
  Chip, Stack
} from '@mui/material';
import { FilterList, Star, RestartAlt } from '@mui/icons-material';
import { publicCommerceService } from '../services/apiServices';
import StoreProductCard from '../components/StoreProductCard';
import QuickEnquiryModal from '../components/QuickEnquiryModal';
import HierarchyFilterTree from '../components/HierarchyFilterTree';

export default function StorefrontCatalogPage({ onOpenEnquiry }) {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  
  const queryParam = searchParams.get('q') || '';
  const nodeParam = searchParams.get('node') || '';
  const dealParam = searchParams.get('deal') || '';
  const collectionIdParam = searchParams.get('collectionId') || '';

  const { productCollections } = useSelector((state) => state.company || {});

  const [rawProducts, setRawProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState(nodeParam || 'all');
  const [sortBy, setSortBy] = useState('newest');
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [hierarchyLevels, setHierarchyLevels] = useState([]);
  const [hierarchyNodes, setHierarchyNodes] = useState([]);

  // Match active collection if collectionId param is passed
  const activeCollection = useMemo(() => {
    if (!collectionIdParam || !productCollections || productCollections.length === 0) return null;
    return productCollections.find(c => String(c.id) === String(collectionIdParam)) || null;
  }, [collectionIdParam, productCollections]);

  const collectionProductIds = useMemo(() => {
    if (!activeCollection) return null;
    const ids = new Set();
    if (activeCollection.products && Array.isArray(activeCollection.products)) {
      activeCollection.products.forEach(p => ids.add(Number(p.id)));
    }
    if (activeCollection.targetProductIds) {
      activeCollection.targetProductIds.split(',').map(s => Number(s.trim())).filter(Boolean).forEach(id => ids.add(id));
    }
    return ids;
  }, [activeCollection]);

  useEffect(() => {
    publicCommerceService.getCatalogFilters(1).then(res => {
      const data = res.data?.data || res.data || {};
      if (data.nodes && data.nodes.length > 0) {
        setHierarchyLevels(data.levels || []);
        setHierarchyNodes(data.nodes || []);
      }
    }).catch(e => console.warn('Filters load error:', e));
  }, []);

  useEffect(() => {
    setSelectedNode(nodeParam || 'all');
  }, [nodeParam]);

  useEffect(() => {
    loadProducts();
  }, [location.search, selectedNode, sortBy]);

  const activeNode = hierarchyNodes.find(n => String(n.id) === String(selectedNode));

  const handleSelectNode = (nodeId) => {
    setSelectedNode(nodeId);
    if (nodeId && nodeId !== 'all') {
      navigate(`/shop?node=${nodeId}`, { replace: true });
    } else {
      navigate('/shop', { replace: true });
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const params = {
        pageSize: 100,
        search: queryParam,
        sortBy: sortBy,
        nodeIds: selectedNode !== 'all' ? selectedNode : ''
      };
      const res = await publicCommerceService.searchProducts(1, params);
      if (res.data?.success) {
        let items = res.data.items || res.data.data?.items || res.data.data || [];
        setRawProducts(items);
      }
    } catch (err) {
      console.error('Failed to load catalog products', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSelectedNode('all');
    setPriceRange([0, 5000]);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('newest');
    navigate('/shop');
  };

  // Instant reactive client-side filtering & sorting
  const products = useMemo(() => {
    let result = [];

    // If a collection is selected, filter strictly to that collection's products
    if (activeCollection) {
      if (activeCollection.products && activeCollection.products.length > 0) {
        result = [...activeCollection.products];
      } else if (collectionProductIds && collectionProductIds.size > 0) {
        result = rawProducts.filter(p => collectionProductIds.has(Number(p.id)));
      } else {
        result = [];
      }
    } else {
      result = [...rawProducts];
    }

    // Search filter
    if (queryParam) {
      const q = queryParam.toLowerCase();
      result = result.filter(p => 
        (p.productName && p.productName.toLowerCase().includes(q)) ||
        (p.sku && p.sku.toLowerCase().includes(q))
      );
    }

    // 1. Price Range filter
    if (priceRange[0] > 0 || priceRange[1] < 5000) {
      result = result.filter(p => {
        const price = Number(p.sellingPrice || p.price || 0);
        if (price < priceRange[0]) return false;
        if (priceRange[1] < 5000 && price > priceRange[1]) return false;
        return true;
      });
    }

    // 2. Customer Review filter
    if (minRating > 0) {
      result = result.filter(p => {
        const rating = Number(p.rating || (3.5 + ((p.id * 7) % 15) / 10).toFixed(1));
        return rating >= minRating;
      });
    }

    // 3. In Stock Only filter
    if (inStockOnly) {
      result = result.filter(p => {
        const qty = Number(p.availableQty || p.available_qty || 10);
        return qty > 0;
      });
    }

    // 4. Sort By
    result.sort((a, b) => {
      const priceA = Number(a.sellingPrice || a.price || 0);
      const priceB = Number(b.sellingPrice || b.price || 0);
      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      if (sortBy === 'featured') {
        const mrpA = Number(a.mrp || priceA);
        const mrpB = Number(b.mrp || priceB);
        const discA = mrpA > priceA ? (mrpA - priceA) / mrpA : 0;
        const discB = mrpB > priceB ? (mrpB - priceB) / mrpB : 0;
        return discB - discA;
      }
      // 'newest' default
      return b.id - a.id;
    });

    return result;
  }, [rawProducts, activeCollection, collectionProductIds, queryParam, priceRange, minRating, inStockOnly, sortBy]);

  const activeFiltersCount = (selectedNode !== 'all' ? 1 : 0) +
    (priceRange[0] > 0 || priceRange[1] < 5000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 3 }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
        
        {/* Breadcrumbs & Header Bar */}
        <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Breadcrumbs sx={{ fontSize: '0.85rem' }}>
            <Link onClick={() => { setSelectedNode('all'); navigate('/shop'); }} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
              Gabriel Store
            </Link>
            {activeCollection ? (
              <>
                <Link onClick={() => navigate('/shop')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                  Collections
                </Link>
                <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 700 }}>
                  {activeCollection.title}
                </Typography>
              </>
            ) : (
              <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {queryParam ? `Search: "${queryParam}"` : activeNode ? activeNode.nodeName : 'All Products'}
              </Typography>
            )}
          </Breadcrumbs>

          {/* Sort By */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: '#334155' }}>
              Sort by:
            </Typography>
            <Select
              size="small"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              sx={{ bgcolor: '#fff', fontSize: '0.85rem', height: 36, borderRadius: 1.5 }}
            >
              <MenuItem value="newest">Newest Arrivals</MenuItem>
              <MenuItem value="price_asc">Price: Low to High</MenuItem>
              <MenuItem value="price_desc">Price: High to Low</MenuItem>
              <MenuItem value="featured">Featured Deals</MenuItem>
            </Select>
          </Box>
        </Box>

        {/* Main Layout: Left Filters + Right Products */}
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, alignItems: 'flex-start' }}>
          
          {/* ── Left Sidebar Filters ── */}
          <Box sx={{ width: { xs: '100%', md: 280 }, flexShrink: 0, position: { md: 'sticky' }, top: { md: 20 } }}>
            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <FilterList fontSize="small" /> Filters
                  {activeFiltersCount > 0 && (
                    <Chip label={activeFiltersCount} size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800, ml: 0.5 }} />
                  )}
                </Typography>
                <Button size="small" onClick={handleResetFilters} startIcon={<RestartAlt fontSize="small" />} sx={{ textTransform: 'none', fontSize: '0.75rem', p: 0 }}>
                  Reset
                </Button>
              </Box>

              <Divider sx={{ my: 1.5 }} />

              {/* Category Hierarchy Filter */}
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
                Category & Hierarchy
              </Typography>
              <HierarchyFilterTree
                levels={hierarchyLevels}
                nodes={hierarchyNodes}
                selectedNodeId={selectedNode}
                onSelectNode={handleSelectNode}
              />

              <Divider sx={{ my: 2 }} />

              {/* Price Filter */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Price Range
                </Typography>
                {(priceRange[0] > 0 || priceRange[1] < 5000) && (
                  <Link
                    onClick={() => setPriceRange([0, 5000])}
                    sx={{ fontSize: '0.72rem', color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                  >
                    Clear
                  </Link>
                )}
              </Box>
              <Slider
                value={priceRange}
                onChange={(e, val) => setPriceRange(val)}
                valueLabelDisplay="auto"
                min={0}
                max={5000}
                step={100}
                sx={{ color: '#0284c7' }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5, mb: 1 }}>
                <Typography variant="caption" fontWeight={600} color="#0f172a">
                  ₹{priceRange[0].toLocaleString('en-IN')}
                </Typography>
                <Typography variant="caption" fontWeight={600} color="#0f172a">
                  {priceRange[1] >= 5000 ? '₹5,000+' : `₹${priceRange[1].toLocaleString('en-IN')}`}
                </Typography>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Customer Reviews */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Customer Review
                </Typography>
                {minRating > 0 && (
                  <Link
                    onClick={() => setMinRating(0)}
                    sx={{ fontSize: '0.72rem', color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                  >
                    Clear
                  </Link>
                )}
              </Box>
              {[4, 3].map((stars) => {
                const isSelected = minRating === stars;
                return (
                  <Box
                    key={stars}
                    onClick={() => setMinRating(prev => (prev === stars ? 0 : stars))}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      py: 0.6,
                      px: 1,
                      mb: 0.5,
                      borderRadius: 1.2,
                      cursor: 'pointer',
                      bgcolor: isSelected ? '#e0f2fe' : 'transparent',
                      border: isSelected ? '1px solid #0284c7' : '1px solid transparent',
                      transition: 'all 0.15s ease',
                      '&:hover': {
                        bgcolor: isSelected ? '#bae6fd' : '#f8fafc'
                      }
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                      <Box sx={{ display: 'flex', color: '#ffa41c' }}>
                        {[...Array(stars)].map((_, i) => (
                          <Star key={i} sx={{ fontSize: 16 }} />
                        ))}
                      </Box>
                      <Typography variant="caption" fontWeight={isSelected ? 800 : 600} color={isSelected ? '#0369a1' : 'inherit'}>
                        & Up
                      </Typography>
                    </Box>
                    {isSelected && (
                      <Chip label="Selected" size="small" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700, bgcolor: '#0284c7', color: '#fff' }} />
                    )}
                  </Box>
                );
              })}

              <Divider sx={{ my: 2 }} />

              {/* Availability */}
              <FormControlLabel
                control={
                  <Checkbox
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    size="small"
                    sx={{ color: '#0284c7', '&.Mui-checked': { color: '#0284c7' } }}
                  />
                }
                label={
                  <Typography variant="body2" sx={{ fontSize: '0.85rem', fontWeight: inStockOnly ? 700 : 400, color: inStockOnly ? '#0284c7' : 'inherit' }}>
                    In Stock Only
                  </Typography>
                }
              />

              {/* B2B Quote Help Box */}
              <Box sx={{ mt: 3, p: 2, bgcolor: '#f0f9ff', borderRadius: 1.5, border: '1px solid #bae6fd' }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0369a1" gutterBottom>
                  Wholesale Inquiries
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                  Buying for fleet, auto dealership, or garage? Get custom volume pricing directly from Gabriel.
                </Typography>
                <Button
                  fullWidth
                  variant="outlined"
                  size="small"
                  onClick={() => setEnquiryProduct({ productName: 'Bulk Wholesale Catalog Order' })}
                  sx={{ textTransform: 'none', fontWeight: 700, borderColor: '#0284c7', color: '#0284c7', fontSize: '0.78rem' }}
                >
                  Request Bulk Quote
                </Button>
              </Box>

            </Paper>
          </Box>

          {/* ── Right Product Grid ── */}
          <Box sx={{ flexGrow: 1, minWidth: 0, width: '100%' }}>
            
            {/* Active Collection Filter Banner */}
            {activeCollection && (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  mb: 2.5,
                  bgcolor: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1.5
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Chip label="Active Collection" size="small" sx={{ bgcolor: '#0284c7', color: '#fff', fontWeight: 800, fontSize: '0.72rem' }} />
                  <Box>
                    <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                      {activeCollection.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Showing {products.length} products curated for this collection
                    </Typography>
                  </Box>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => navigate('/shop')}
                  sx={{ textTransform: 'none', fontWeight: 700, borderColor: '#0284c7', color: '#0284c7', bgcolor: '#fff', '&:hover': { bgcolor: '#f0f9ff' } }}
                >
                  ✕ Clear Collection Filter
                </Button>
              </Paper>
            )}

            <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Typography variant="h6" fontWeight={800} color="#0f172a">
                  Results ({products.length})
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Price and other details may vary based on product size, compatibility and volume.
                </Typography>
              </Box>

              {/* Active Filter Chips */}
              {(selectedNode !== 'all' || priceRange[0] > 0 || priceRange[1] < 5000 || minRating > 0 || inStockOnly) && (
                <Stack direction="row" spacing={0.8} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                  {priceRange[0] > 0 || priceRange[1] < 5000 ? (
                    <Chip
                      size="small"
                      label={`₹${priceRange[0]} - ${priceRange[1] >= 5000 ? '₹5,000+' : '₹' + priceRange[1]}`}
                      onDelete={() => setPriceRange([0, 5000])}
                      sx={{ bgcolor: '#e0f2fe', color: '#0369a1', fontWeight: 600 }}
                    />
                  ) : null}
                  {minRating > 0 ? (
                    <Chip
                      size="small"
                      label={`${minRating}★ & Up`}
                      onDelete={() => setMinRating(0)}
                      sx={{ bgcolor: '#fef3c7', color: '#b45309', fontWeight: 600 }}
                    />
                  ) : null}
                  {inStockOnly ? (
                    <Chip
                      size="small"
                      label="In Stock Only"
                      onDelete={() => setInStockOnly(false)}
                      sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 600 }}
                    />
                  ) : null}
                </Stack>
              )}
            </Box>

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 12 }}>
                <CircularProgress />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Loading Gabriel products…</Typography>
              </Box>
            ) : products.length === 0 ? (
              <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: '#fff', borderRadius: 2 }}>
                <Typography variant="h6" fontWeight={700} color="#0f172a" gutterBottom>
                  No products found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Try adjusting your price range, review score, or reset category filters.
                </Typography>
                <Button variant="contained" onClick={handleResetFilters} sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700 }}>
                  Reset Filters
                </Button>
              </Paper>
            ) : (
              <Box sx={{ 
                display: 'grid', 
                gridTemplateColumns: { 
                  xs: 'repeat(1, minmax(0, 1fr))', 
                  sm: 'repeat(2, minmax(0, 1fr))', 
                  md: 'repeat(3, minmax(0, 1fr))', 
                  lg: 'repeat(4, minmax(0, 1fr))' 
                }, 
                gap: 2.5 
              }}>
                {products.map((prod) => (
                  <StoreProductCard key={prod.id} product={prod} onOpenEnquiry={(p) => setEnquiryProduct(p)} />
                ))}
              </Box>
            )}
          </Box>

        </Box>
      </Container>

      {/* Quick Enquiry Modal */}
      <QuickEnquiryModal
        open={Boolean(enquiryProduct !== null)}
        onClose={() => setEnquiryProduct(null)}
        product={enquiryProduct}
        companyId={1}
      />
    </Box>
  );
}

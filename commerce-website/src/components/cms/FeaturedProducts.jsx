import React, { useState, useEffect } from 'react';
import { Container, Typography, Grid, Box, Button, CircularProgress, Skeleton } from '@mui/material';
import { useSelector } from 'react-redux';
import { publicService } from '../../services/api';
import ProductCard from '../catalog/ProductCard';
import { ArrowRight, Package } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';

const FeaturedProducts = ({ data, products: propProducts }) => {
  const { config } = useSelector((state) => state.company);
  const [products, setProducts] = useState(propProducts || []);
  const [loading, setLoading] = useState(!propProducts);

  useEffect(() => {
    if (propProducts) {
      setProducts(propProducts);
      setLoading(false);
    } else if (config?.companyId) {
      fetchFeatured();
    }
  }, [config, propProducts]);

  const fetchFeatured = async () => {
    setLoading(true);
    try {
      const { data: res } = await publicService.searchProducts({
        companyId: config.companyId,
        page: 1,
        pageSize: 8,
        sortBy: 'newest',
      });
      if (res.success) setProducts(res.items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        py: { xs: 8, md: 14 },
        background: 'linear-gradient(180deg, #f8faff 0%, #ffffff 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative top-right blob */}
      <Box sx={{
        position: 'absolute', top: 0, right: 0,
        width: 500, height: 500, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.05) 0%, transparent 70%)',
        transform: 'translate(30%, -30%)',
        pointerEvents: 'none',
      }} />

      <Container maxWidth="xl" sx={{ position: 'relative' }}>
        {/* Section Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'flex-end' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 3,
            mb: { xs: 5, md: 8 },
          }}
        >
          <Box>
            <Typography
              variant="overline"
              sx={{ color: '#6366f1', fontWeight: 700, letterSpacing: 3, fontSize: '0.75rem', display: 'block', mb: 1.5 }}
            >
              HANDPICKED FOR YOU
            </Typography>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                mb: 1.5,
                fontSize: { xs: '1.8rem', md: '2.5rem' },
                color: '#0f172a',
                letterSpacing: '-0.02em',
              }}
            >
              {data.title || 'Featured Products'}
            </Typography>
            <Typography variant="h6" color="text.secondary" fontWeight={400} sx={{ maxWidth: 480 }}>
              {data.subtitle || 'Explore our latest arrivals and top-rated automotive parts.'}
            </Typography>
          </Box>

          <Button
            component={RouterLink}
            to="/products"
            variant="outlined"
            endIcon={<ArrowRight size={18} />}
            sx={{
              fontWeight: 700,
              borderRadius: 3,
              px: 3,
              py: 1.2,
              textTransform: 'none',
              borderColor: 'rgba(99,102,241,0.35)',
              color: '#6366f1',
              flexShrink: 0,
              '&:hover': {
                borderColor: '#6366f1',
                bgcolor: 'rgba(99,102,241,0.05)',
              },
            }}
          >
            View All Products
          </Button>
        </Box>

        {/* Product Grid */}
        {loading ? (
          <Grid container spacing={3}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={i}>
                <Box sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.06)' }}>
                  <Skeleton variant="rectangular" height={200} />
                  <Box sx={{ p: 2 }}>
                    <Skeleton width="60%" height={14} sx={{ mb: 1 }} />
                    <Skeleton width="90%" height={18} sx={{ mb: 0.5 }} />
                    <Skeleton width="80%" height={18} sx={{ mb: 2 }} />
                    <Skeleton width="40%" height={24} />
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        ) : products.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 10 }}>
            <Package size={48} color="#d1d5db" />
            <Typography variant="h6" color="text.disabled" sx={{ mt: 2 }}>
              No products available
            </Typography>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {products.map((p) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={p.id}>
                <ProductCard product={p} config={config} />
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </Box>
  );
};

export default FeaturedProducts;

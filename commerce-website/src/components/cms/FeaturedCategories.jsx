import React from 'react';
import { Box, Typography, Container, Grid } from '@mui/material';
import { Link } from 'react-router-dom';
import { getFullAssetUrl } from '../../services/api';
import { Tag } from 'lucide-react';

const FeaturedCategories = ({ data, categories }) => {
  if (!categories || categories.length === 0) return null;

  const colors = [
    { bg: 'linear-gradient(135deg, #6366f1, #4f46e5)', light: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)' },
    { bg: 'linear-gradient(135deg, #10b981, #059669)', light: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)' },
    { bg: 'linear-gradient(135deg, #f59e0b, #d97706)', light: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
    { bg: 'linear-gradient(135deg, #ec4899, #db2777)', light: 'rgba(236,72,153,0.08)', border: 'rgba(236,72,153,0.2)' },
    { bg: 'linear-gradient(135deg, #06b6d4, #0891b2)', light: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)' },
    { bg: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', light: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.2)' },
  ];

  return (
    <Box sx={{ py: { xs: 7, md: 12 }, bgcolor: '#ffffff' }}>
      <Container maxWidth="xl">
        {/* Section header */}
        <Box sx={{ textAlign: 'center', mb: { xs: 5, md: 8 } }}>
          <Typography
            variant="overline"
            sx={{ color: '#6366f1', fontWeight: 700, letterSpacing: 3, fontSize: '0.75rem', display: 'block', mb: 1.5 }}
          >
            BROWSE BY TYPE
          </Typography>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              mb: 2,
              fontSize: { xs: '1.8rem', md: '2.5rem' },
              color: '#0f172a',
              letterSpacing: '-0.02em',
            }}
          >
            {data.title || 'Shop by Category'}
          </Typography>
          <Typography variant="h6" color="text.secondary" fontWeight={400} sx={{ maxWidth: 500, mx: 'auto' }}>
            {data.subtitle || 'Browse our curated collection of parts and accessories'}
          </Typography>
        </Box>

        <Grid container spacing={{ xs: 2, md: 3 }}>
          {categories.map((cat, idx) => {
            const color = colors[idx % colors.length];
            return (
              <Grid item xs={6} sm={4} md={3} lg={2} key={cat.id}>
                <Box
                  component={Link}
                  to={`/products?nodeIds=${cat.id}`}
                  sx={{
                    display: 'block',
                    textDecoration: 'none',
                    p: { xs: 2.5, md: 3 },
                    borderRadius: 3.5,
                    border: '1px solid',
                    borderColor: color.border,
                    bgcolor: color.light,
                    textAlign: 'center',
                    transition: 'all 0.28s cubic-bezier(0.4,0,0.2,1)',
                    cursor: 'pointer',
                    '&:hover': {
                      transform: 'translateY(-6px)',
                      boxShadow: `0 16px 40px ${color.border}`,
                      borderColor: 'transparent',
                      bgcolor: 'white',
                    },
                    '&:hover .cat-icon': {
                      background: color.bg,
                      color: 'white',
                      transform: 'scale(1.12)',
                    },
                  }}
                >
                  <Box
                    className="cat-icon"
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 2.5,
                      bgcolor: 'white',
                      border: `1px solid ${color.border}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 2,
                      transition: 'all 0.3s ease',
                      color: '#6366f1',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                    }}
                  >
                    {cat.imageUrl ? (
                      <Box
                        component="img"
                        src={getFullAssetUrl(cat.imageUrl)}
                        alt={cat.nodeName}
                        sx={{ width: 32, height: 32, objectFit: 'contain' }}
                      />
                    ) : (
                      <Tag size={22} strokeWidth={1.8} />
                    )}
                  </Box>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 700,
                      color: '#1e293b',
                      fontSize: '0.85rem',
                      lineHeight: 1.3,
                    }}
                  >
                    {cat.nodeName}
                  </Typography>
                  {cat.productCount !== undefined && (
                    <Typography variant="caption" sx={{ color: 'text.disabled', display: 'block', mt: 0.5 }}>
                      {cat.productCount} items
                    </Typography>
                  )}
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
};

export default FeaturedCategories;

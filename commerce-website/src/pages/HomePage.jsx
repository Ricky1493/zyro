import React from 'react';
import { useSelector } from 'react-redux';
import { Box, Typography, Container, Button, CircularProgress, Stack } from '@mui/material';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import CMSSectionRenderer from '../components/cms/CMSSectionRenderer';

const HomePage = () => {
  const { sections, loading, branding, banners, featuredProducts, featuredCategories, productCollections, isCommerceEnabled } = useSelector((state) => state.company);

  let displaySections = [...(sections || [])];

  if (!isCommerceEnabled) {
    displaySections = displaySections.filter(s => s.sectionType !== 'FeaturedCategories' && s.sectionType !== 'FeaturedProducts');
  }

  if (banners?.length > 0 && !displaySections.some(s => s.sectionType === 'BannerSlider')) {
    displaySections.unshift({ sectionType: 'BannerSlider', sortOrder: 0 });
  }

  if (isCommerceEnabled) {
    if (featuredCategories?.length > 0 && !displaySections.some(s => s.sectionType === 'FeaturedCategories')) {
      displaySections.push({ sectionType: 'FeaturedCategories', sortOrder: 50 });
    }

    if ((featuredProducts?.length > 0 || productCollections?.length > 0) && !displaySections.some(s => s.sectionType === 'FeaturedProducts')) {
      displaySections.push({ sectionType: 'FeaturedProducts', sortOrder: 60 });
    }
  }
  
  displaySections.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '70vh',
          gap: 2,
        }}
      >
        <CircularProgress size={40} sx={{ color: '#6366f1' }} />
        <Typography variant="body2" color="text.disabled" fontWeight={500}>
          Loading...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '60vh' }}>
      {displaySections && displaySections.length > 0 ? (
        <CMSSectionRenderer sections={displaySections} />
      ) : (
        /* Premium fallback when no CMS sections are configured */
        <Box
          sx={{
            minHeight: '90vh',
            display: 'flex',
            alignItems: 'center',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #312e81 70%, #1e1b4b 100%)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Decorative orbs */}
          <Box sx={{
            position: 'absolute', top: '10%', right: '5%',
            width: { xs: 200, md: 450 }, height: { xs: 200, md: 450 },
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)',
            animation: 'pulse 6s ease-in-out infinite',
            '@keyframes pulse': {
              '0%,100%': { transform: 'scale(1)', opacity: 0.6 },
              '50%': { transform: 'scale(1.15)', opacity: 1 },
            },
          }} />
          <Box sx={{
            position: 'absolute', bottom: '5%', left: '-5%',
            width: { xs: 150, md: 350 }, height: { xs: 150, md: 350 },
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(167,139,250,0.15) 0%, transparent 70%)',
          }} />
          <Box sx={{
            position: 'absolute', inset: 0,
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }} />

          <Container maxWidth="md" sx={{ position: 'relative', zIndex: 2, textAlign: 'center', py: 8 }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1,
                px: 2, py: 0.8,
                borderRadius: 10,
                bgcolor: 'rgba(99,102,241,0.15)',
                border: '1px solid rgba(99,102,241,0.3)',
                mb: 4,
              }}
            >
              <Sparkles size={14} color="#a5b4fc" />
              <Typography variant="caption" sx={{ color: '#a5b4fc', fontWeight: 700, letterSpacing: 1 }}>
                PREMIUM QUALITY PRODUCTS
              </Typography>
            </Box>

            <Typography
              variant="h1"
              sx={{
                fontWeight: 900,
                color: 'white',
                fontSize: { xs: '2.5rem', sm: '3.5rem', md: '4.5rem' },
                lineHeight: 1.08,
                letterSpacing: '-0.03em',
                mb: 3,
              }}
            >
              Welcome to{' '}
              <Box
                component="span"
                sx={{
                  background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 60%, #fb923c 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {branding?.websiteName || branding?.companyName || 'Our Store'}
              </Box>
            </Typography>

            <Typography
              variant="h5"
              sx={{
                color: 'rgba(255,255,255,0.65)',
                fontWeight: 400,
                lineHeight: 1.7,
                mb: 5,
                maxWidth: 560,
                mx: 'auto',
                fontSize: { xs: '1rem', md: '1.2rem' },
              }}
            >
              Discover a wide range of authentic products sourced directly from trusted manufacturers.
            </Typography>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
              <Button
                component={RouterLink}
                to="/products"
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={18} />}
                sx={{
                  px: 4, py: 1.7,
                  fontWeight: 700,
                  fontSize: '1rem',
                  borderRadius: 3,
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  boxShadow: '0 8px 30px rgba(99,102,241,0.45)',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 12px 35px rgba(99,102,241,0.55)',
                  },
                  transition: 'all 0.25s',
                }}
              >
                Browse Products
              </Button>
              <Button
                component={RouterLink}
                to="/contact-us"
                variant="outlined"
                size="large"
                sx={{
                  px: 4, py: 1.7,
                  fontWeight: 600,
                  fontSize: '1rem',
                  borderRadius: 3,
                  textTransform: 'none',
                  borderColor: 'rgba(255,255,255,0.25)',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'rgba(255,255,255,0.6)',
                    bgcolor: 'rgba(255,255,255,0.08)',
                  },
                  transition: 'all 0.25s',
                }}
              >
                Contact Us
              </Button>
            </Stack>
          </Container>

          {/* Bottom fade */}
          <Box sx={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
            background: 'linear-gradient(to top, #ffffff, transparent)',
          }} />
        </Box>
      )}
    </Box>
  );
};

export default HomePage;

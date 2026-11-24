import React, { useEffect, useRef } from 'react';
import { Box, Container, Typography, Button, Stack, Chip } from '@mui/material';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { getFullAssetUrl } from '../../services/api';

const Hero = ({ data }) => {
  const { title, subtitle, content, backgroundImage, buttonText, buttonUrl, badge } = data;

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: { xs: '88vh', md: '92vh' },
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        background: backgroundImage
          ? 'transparent'
          : 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #312e81 70%, #1e1b4b 100%)',
      }}
    >
      {/* Background image with overlay */}
      {backgroundImage && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${getFullAssetUrl(backgroundImage)})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            '&::after': {
              content: '""',
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(30,27,75,0.85) 60%, rgba(49,46,129,0.75) 100%)',
            },
          }}
        />
      )}

      {/* Animated gradient orbs */}
      <Box sx={{
        position: 'absolute', top: '10%', right: '5%',
        width: { xs: 250, md: 500 }, height: { xs: 250, md: 500 },
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)',
        animation: 'pulse 6s ease-in-out infinite',
        '@keyframes pulse': {
          '0%, 100%': { transform: 'scale(1)', opacity: 0.6 },
          '50%': { transform: 'scale(1.15)', opacity: 1 },
        },
      }} />
      <Box sx={{
        position: 'absolute', bottom: '5%', left: '-5%',
        width: { xs: 200, md: 400 }, height: { xs: 200, md: 400 },
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(167,139,250,0.2) 0%, transparent 70%)',
        animation: 'pulse2 8s ease-in-out infinite',
        '@keyframes pulse2': {
          '0%, 100%': { transform: 'scale(1.1)', opacity: 0.5 },
          '50%': { transform: 'scale(0.9)', opacity: 0.9 },
        },
      }} />

      {/* Floating grid dots */}
      <Box sx={{
        position: 'absolute', inset: 0,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.05) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 100%)',
      }} />

      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, py: { xs: 8, md: 4 } }}>
        <Box sx={{ maxWidth: { xs: '100%', md: '65%' } }}>

          {/* Badge */}
          <Chip
            icon={<Sparkles size={14} />}
            label={badge || 'Premium Quality Products'}
            size="small"
            sx={{
              mb: 3,
              bgcolor: 'rgba(99,102,241,0.15)',
              color: '#a5b4fc',
              border: '1px solid rgba(99,102,241,0.3)',
              fontWeight: 600,
              fontSize: '0.8rem',
              px: 1,
              animation: 'fadeInDown 0.6s ease forwards',
              '@keyframes fadeInDown': {
                from: { opacity: 0, transform: 'translateY(-10px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
              '& .MuiChip-icon': { color: '#a5b4fc' },
            }}
          />

          {/* Main Title */}
          <Typography
            variant="h1"
            sx={{
              fontWeight: 900,
              fontSize: { xs: '2.6rem', sm: '3.5rem', md: '4.5rem', lg: '5rem' },
              lineHeight: 1.05,
              mb: 3,
              color: 'white',
              letterSpacing: '-0.02em',
              animation: 'fadeInUp 0.7s ease 0.1s both',
              '@keyframes fadeInUp': {
                from: { opacity: 0, transform: 'translateY(20px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
            }}
          >
            {title ? (
              title
            ) : (
              <>
                Your Trusted Source for{' '}
                <Box
                  component="span"
                  sx={{
                    background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 50%, #fb923c 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Premium Parts
                </Box>
              </>
            )}
          </Typography>

          {/* Subtitle */}
          <Typography
            variant="h5"
            sx={{
              color: 'rgba(255,255,255,0.72)',
              fontWeight: 400,
              lineHeight: 1.65,
              mb: 2,
              fontSize: { xs: '1rem', md: '1.2rem' },
              maxWidth: 560,
              animation: 'fadeInUp 0.7s ease 0.2s both',
            }}
          >
            {subtitle || 'Discover a wide range of authentic automotive spare parts and solutions, sourced directly from trusted manufacturers.'}
          </Typography>

          {content && (
            <Typography
              variant="body1"
              sx={{
                color: 'rgba(255,255,255,0.55)',
                mb: 3,
                lineHeight: 1.7,
                maxWidth: 520,
                animation: 'fadeInUp 0.7s ease 0.3s both',
              }}
            >
              {content}
            </Typography>
          )}

          {/* CTA Buttons */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ animation: 'fadeInUp 0.7s ease 0.4s both' }}
          >
            <Button
              component={RouterLink}
              to={buttonUrl || '/products'}
              variant="contained"
              size="large"
              endIcon={<ArrowRight size={18} />}
              sx={{
                px: 4,
                py: 1.6,
                fontWeight: 700,
                fontSize: '1rem',
                borderRadius: 3,
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                boxShadow: '0 8px 30px rgba(99,102,241,0.45)',
                textTransform: 'none',
                transition: 'all 0.25s',
                '&:hover': {
                  background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)',
                  transform: 'translateY(-2px)',
                  boxShadow: '0 12px 35px rgba(99,102,241,0.55)',
                },
              }}
            >
              {buttonText || 'Shop Now'}
            </Button>
            <Button
              component={RouterLink}
              to="/products"
              variant="outlined"
              size="large"
              sx={{
                px: 4,
                py: 1.6,
                fontWeight: 600,
                fontSize: '1rem',
                borderRadius: 3,
                borderColor: 'rgba(255,255,255,0.25)',
                color: 'white',
                textTransform: 'none',
                backdropFilter: 'blur(10px)',
                transition: 'all 0.25s',
                '&:hover': {
                  borderColor: 'rgba(255,255,255,0.6)',
                  bgcolor: 'rgba(255,255,255,0.08)',
                },
              }}
            >
              Browse Catalogue
            </Button>
          </Stack>

          {/* Stats row */}
          <Stack
            direction="row"
            spacing={4}
            sx={{
              mt: 6,
              pt: 4,
              borderTop: '1px solid rgba(255,255,255,0.1)',
              animation: 'fadeInUp 0.7s ease 0.5s both',
            }}
          >
            {[
              { value: '10K+', label: 'Products' },
              { value: '500+', label: 'Brands' },
              { value: '50K+', label: 'Happy Customers' },
            ].map((stat) => (
              <Box key={stat.label}>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'white', lineHeight: 1 }}>
                  {stat.value}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                  {stat.label}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Container>

      {/* Bottom fade */}
      <Box sx={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
        background: 'linear-gradient(to top, #ffffff, transparent)',
      }} />
    </Box>
  );
};

export default Hero;

import React from 'react';
import { Box, Container, Typography, Grid } from '@mui/material';
import { ShieldCheck, Truck, Headphones, RotateCcw } from 'lucide-react';

const defaultFeatures = [
  {
    icon: ShieldCheck,
    title: 'Genuine Parts',
    desc: '100% authentic products sourced directly from trusted manufacturers.',
    gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    glow: 'rgba(99,102,241,0.25)',
  },
  {
    icon: Truck,
    title: 'Fast Delivery',
    desc: 'Quick and reliable shipping across all major cities and regions.',
    gradient: 'linear-gradient(135deg, #10b981, #059669)',
    glow: 'rgba(16,185,129,0.25)',
  },
  {
    icon: Headphones,
    title: '24/7 Support',
    desc: 'Our dedicated support team is always ready to assist you anytime.',
    gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
    glow: 'rgba(245,158,11,0.25)',
  },
  {
    icon: RotateCcw,
    title: 'Easy Returns',
    desc: 'Hassle-free 30-day return policy for your complete peace of mind.',
    gradient: 'linear-gradient(135deg, #ec4899, #db2777)',
    glow: 'rgba(236,72,153,0.25)',
  },
];

const WhyChooseUs = ({ data }) => {
  return (
    <Box
      sx={{
        py: { xs: 8, md: 14 },
        background: 'linear-gradient(180deg, #ffffff 0%, #f8faff 50%, #ffffff 100%)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Subtle background decoration */}
      <Box sx={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 800, height: 800, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.04) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      <Container maxWidth="lg" sx={{ position: 'relative' }}>
        {/* Section Header */}
        <Box sx={{ textAlign: 'center', mb: { xs: 6, md: 10 } }}>
          <Typography
            variant="overline"
            sx={{
              color: '#6366f1',
              fontWeight: 700,
              letterSpacing: 3,
              fontSize: '0.75rem',
              display: 'block',
              mb: 1.5,
            }}
          >
            OUR PROMISE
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
            {data.title || 'Why Choose Us?'}
          </Typography>
          <Typography
            variant="h6"
            color="text.secondary"
            sx={{ maxWidth: 580, mx: 'auto', fontWeight: 400, lineHeight: 1.7 }}
          >
            {data.subtitle || 'We are committed to delivering the best automotive parts and services to our valued customers.'}
          </Typography>
        </Box>

        <Grid container spacing={{ xs: 3, md: 4 }}>
          {defaultFeatures.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Grid item xs={12} sm={6} md={3} key={idx}>
                <Box
                  sx={{
                    p: { xs: 3, md: 4 },
                    borderRadius: 4,
                    background: 'white',
                    border: '1px solid rgba(0,0,0,0.06)',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
                    height: '100%',
                    textAlign: 'center',
                    transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
                    cursor: 'default',
                    '&:hover': {
                      transform: 'translateY(-10px)',
                      boxShadow: `0 20px 50px ${item.glow}`,
                      borderColor: 'transparent',
                    },
                    '&:hover .icon-box': {
                      transform: 'scale(1.1) rotate(-5deg)',
                    },
                  }}
                >
                  <Box
                    className="icon-box"
                    sx={{
                      width: 72,
                      height: 72,
                      borderRadius: 3,
                      background: item.gradient,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mx: 'auto',
                      mb: 3,
                      boxShadow: `0 8px 20px ${item.glow}`,
                      transition: 'transform 0.3s ease',
                      color: 'white',
                    }}
                  >
                    <Icon size={30} strokeWidth={1.8} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontWeight: 700, mb: 1.5, color: '#0f172a', fontSize: '1.05rem' }}
                  >
                    {item.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ lineHeight: 1.7, fontSize: '0.9rem' }}
                  >
                    {item.desc}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
};

export default WhyChooseUs;

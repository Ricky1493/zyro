import { Outlet } from 'react-router-dom';
import { Box, Typography, useTheme, alpha } from '@mui/material';
import {
  TrendingUp, Groups, ShoppingBag, Leaderboard,
} from '@mui/icons-material';

const features = [
  { icon: <Leaderboard sx={{ fontSize: 20 }} />, label: 'CRM & Lead Management' },
  { icon: <ShoppingBag sx={{ fontSize: 20 }} />, label: 'Commerce & Orders' },
  { icon: <Groups sx={{ fontSize: 20 }} />, label: 'Dealer & Customer Portals' },
  { icon: <TrendingUp sx={{ fontSize: 20 }} />, label: 'Analytics & Reports' },
];

export default function AuthLayout() {
  const theme = useTheme();
  const isLight = theme.palette.mode === 'light';

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      {/* Left Panel — Brand */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          width: { md: '45%', lg: '50%' },
          flexShrink: 0,
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'flex-start',
          p: { md: 6, lg: 8 },
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(145deg, #1565C0 0%, #1976D2 40%, #00ACC1 100%)',
        }}
      >
        {/* Decorative circles */}
        <Box sx={{
          position: 'absolute', width: 400, height: 400, borderRadius: '4px',
          background: 'rgba(255,255,255,0.05)', top: -120, right: -120,
          pointerEvents: 'none',
        }} />
        <Box sx={{
          position: 'absolute', width: 250, height: 250, borderRadius: '4px',
          background: 'rgba(255,255,255,0.04)', bottom: 60, left: -80,
          pointerEvents: 'none',
        }} />
        <Box sx={{
          position: 'absolute', width: 120, height: 120, borderRadius: '4px',
          background: 'rgba(255,255,255,0.06)', bottom: '30%', right: '10%',
          pointerEvents: 'none',
        }} />

        {/* Logo */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 6 }}>
          <Box sx={{
            width: 44, height: 44, borderRadius: '12px',
            background: 'rgba(255,255,255,0.2)',
            backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.3)',
          }}>
            <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: '1.25rem', lineHeight: 1 }}>Z</Typography>
          </Box>
          <Box>
            <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1.5rem', lineHeight: 1 }}>Zyro</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.65rem', letterSpacing: '0.15em', fontWeight: 600 }}>
              SUPER ADMIN
            </Typography>
          </Box>
        </Box>

        {/* Headline */}
        <Box sx={{ mb: 5 }}>
          <Typography variant="h3" sx={{ color: '#fff', fontWeight: 800, lineHeight: 1.15, mb: 2 }}>
            Enterprise CRM +<br />Commerce Platform
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '1rem', lineHeight: 1.7, maxWidth: 380 }}>
            Manage companies, leads, orders, and dealer networks from a single, powerful admin panel.
          </Typography>
        </Box>

        {/* Feature list */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {features.map((f) => (
            <Box key={f.label} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{
                width: 36, height: 36, borderRadius: '8px',
                background: 'rgba(255,255,255,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', flexShrink: 0,
              }}>
                {f.icon}
              </Box>
              <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.875rem', fontWeight: 500 }}>
                {f.label}
              </Typography>
            </Box>
          ))}
        </Box>

        {/* Bottom tagline */}
        <Box sx={{ position: 'absolute', bottom: 32, left: { md: 48, lg: 64 } }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>
            © {new Date().getFullYear()} Zyro — Powering Modern Businesses
          </Typography>
        </Box>
      </Box>

      {/* Right Panel — Form */}
      <Box sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: isLight ? '#F5F7FA' : '#0f1117',
        p: { xs: 3, sm: 6 },
        position: 'relative',
        minHeight: '100vh',
      }}>
        <Outlet />
      </Box>
    </Box>
  );
}

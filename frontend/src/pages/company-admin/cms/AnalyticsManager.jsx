import React from 'react';
import { Box, Typography, Grid, Paper } from '@mui/material';
import { TrendingUp, Visibility, People, AccessTime, Assessment } from '@mui/icons-material';

const StatCard = ({ title, value, icon, trend, color }) => (
  <Paper sx={{ p: 3, borderRadius: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
    <Box sx={{ p: 1.5, borderRadius: 1, bgcolor: `${color}.light`, color: `${color}.dark` }}>
      {icon}
    </Box>
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>{title}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>{value}</Typography>
      <Typography variant="caption" sx={{ color: trend > 0 ? 'success.main' : 'error.main', fontWeight: 600 }}>
        {trend > 0 ? '+' : ''}{trend}% this week
      </Typography>
    </Box>
  </Paper>
);

export default function AnalyticsManager() {
  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>Website Analytics</Typography>
      
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Total Views" value="12,450" icon={<Visibility />} trend={12.5} color="info" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Unique Visitors" value="8,234" icon={<People />} trend={8.2} color="primary" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Avg Session" value="2m 45s" icon={<AccessTime />} trend={-2.1} color="warning" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Bounce Rate" value="42.3%" icon={<TrendingUp />} trend={-5.4} color="success" />
        </Grid>
      </Grid>

      <Paper sx={{ p: 4, borderRadius: 1, minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px dashed', borderColor: 'divider' }} elevation={0}>
        <Box sx={{ textAlign: 'center', color: 'text.secondary' }}>
          <Assessment sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
          <Typography variant="h6" sx={{ mb: 1 }}>Google Analytics Integration Coming Soon</Typography>
          <Typography variant="body2" sx={{ maxWidth: 400, mx: 'auto' }}>
            In a future update, you will be able to connect your Google Analytics Measurement ID to see detailed charts and real-time visitor data directly within this dashboard.
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
}

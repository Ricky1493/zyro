import React from 'react';
import { Box, Typography, Paper } from '@mui/material';

export default function SeoManager() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 3 }}>SEO Settings</Typography>
      <Paper sx={{ p: 3 }}>
        <Typography variant="body1">Global SEO settings, robots.txt, and XML sitemap configuration.</Typography>
      </Paper>
    </Box>
  );
}

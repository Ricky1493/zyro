import React from 'react';
import { Box, Typography, Skeleton, useTheme, useMediaQuery, Stack } from '@mui/material';

export default function PageHeader({ 
  title, 
  description, 
  subtitle,
  actions, 
  action,
  loading = false,
  sx = {}
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const headerDesc = description || subtitle;
  const headerActions = actions || action;

  if (loading) {
    return (
      <Box sx={{ mb: 3, display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: 2, ...sx }}>
        <Box>
          <Skeleton variant="text" width={250} height={40} />
          <Skeleton variant="text" width={350} height={20} />
        </Box>
        <Stack direction="row" spacing={1}>
          <Skeleton variant="rectangular" width={100} height={36} sx={{ borderRadius: 1 }} />
          <Skeleton variant="rectangular" width={100} height={36} sx={{ borderRadius: 1 }} />
        </Stack>
      </Box>
    );
  }

  return (
    <Box 
      sx={{ 
        mb: 3, 
        display: 'flex', 
        flexDirection: isMobile ? 'column' : 'row', 
        justifyContent: 'space-between', 
        alignItems: isMobile ? 'flex-start' : 'center', 
        gap: 2,
        ...sx 
      }}
    >
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
          {title}
        </Typography>
        {headerDesc && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {headerDesc}
          </Typography>
        )}
      </Box>

      {headerActions && (
        <Stack direction="row" spacing={1} sx={{ width: isMobile ? '100%' : 'auto', flexWrap: 'wrap', gap: 1 }}>
          {headerActions}
        </Stack>
      )}
    </Box>
  );
}

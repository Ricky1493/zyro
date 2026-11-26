import React from 'react';
import { Card, CardContent, Box, Typography, alpha, useTheme } from '@mui/material';

export default function DashboardCard({
  title,
  subtitle,
  action,
  children,
  sx = {},
  contentSx = {},
  headerSx = {},
  noPadding = false
}) {
  const theme = useTheme();

  return (
    <Card
      sx={{
        borderRadius: 1,
        bgcolor: '#ffffff',
        border: '1px solid rgba(226, 232, 240, 0.8)',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.035), 0 1px 3px rgba(0, 0, 0, 0.02)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        '&:hover': {
          boxShadow: '0 8px 26px rgba(0, 0, 0, 0.055), 0 2px 6px rgba(0, 0, 0, 0.03)',
        },
        ...sx,
      }}
    >
      {(title || action) && (
        <Box
          sx={{
            px: 3,
            pt: 2.5,
            pb: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            ...headerSx,
          }}
        >
          <Box>
            {title && (
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  color: '#1e293b',
                  letterSpacing: -0.2,
                }}
              >
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography
                variant="caption"
                sx={{
                  color: '#64748b',
                  fontSize: '0.75rem',
                  display: 'block',
                  mt: 0.2,
                }}
              >
                {subtitle}
              </Typography>
            )}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Box>
      )}

      <CardContent
        sx={{
          p: noPadding ? 0 : 3,
          pt: title ? (noPadding ? 0 : 1) : (noPadding ? 0 : 3),
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          '&:last-child': { pb: noPadding ? 0 : 3 },
          ...contentSx,
        }}
      >
        {children}
      </CardContent>
    </Card>
  );
}

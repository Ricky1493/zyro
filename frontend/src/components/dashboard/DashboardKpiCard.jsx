import React from 'react';
import { Card, Box, Typography, alpha, useTheme } from '@mui/material';

export default function DashboardKpiCard({
  title,
  value,
  icon,
  trend,
  trendLabel = 'Trend:',
  color,
  onClick,
  sx = {}
}) {
  const theme = useTheme();
  const accentColor = color || theme.palette.primary.main;

  const isNumericTrend = typeof trend === 'number';
  const isPositive = isNumericTrend ? trend >= 0 : (typeof trend === 'string' && trend.startsWith('+'));
  const isNegative = isNumericTrend ? trend < 0 : (typeof trend === 'string' && trend.startsWith('-'));

  let trendColor = '#64748b';
  if (isPositive) trendColor = '#10b981';
  if (isNegative) trendColor = '#ef4444';

  return (
    <Card
      onClick={onClick}
      sx={{
        borderRadius: 1.5,
        bgcolor: 'background.paper',
        border: `1px solid ${theme.palette.divider}`,
        boxShadow: theme.palette.mode === 'light'
          ? '0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)'
          : '0 4px 16px rgba(0,0,0,0.25)',
        p: 1.8,
        height: '100%',
        minHeight: 112,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease',
        '&:hover': onClick ? {
          transform: 'translateY(-3px)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
          borderColor: alpha(accentColor, 0.45),
        } : {},
        ...sx,
      }}
    >
      {/* Top Icon Box */}
      <Box sx={{ mb: 1 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: 1,
            bgcolor: alpha(accentColor, 0.1),
            color: accentColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            '& svg': { fontSize: 18 },
          }}
        >
          {icon}
        </Box>
      </Box>

      {/* Metric & Label */}
      <Box sx={{ mb: 0.8 }}>
        <Typography
          variant="caption"
          sx={{
            color: 'text.secondary',
            fontSize: '0.74rem',
            fontWeight: 600,
            textTransform: 'capitalize',
            display: 'block',
            mb: 0.2,
          }}
        >
          {title}
        </Typography>
        <Typography
          variant="h6"
          className="basalt-mono"
          sx={{
            fontWeight: 800,
            fontSize: '1.3rem',
            color: 'text.primary',
            letterSpacing: -0.5,
            lineHeight: 1.15,
          }}
        >
          {value}
        </Typography>
      </Box>

      {/* Trend Row */}
      {trend !== undefined && trend !== null && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 'auto' }}>
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#94a3b8',
            }}
          >
            {trendLabel}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: trendColor,
            }}
          >
            {isNumericTrend ? `${trend > 0 ? '+' : ''}${trend}%` : trend}
          </Typography>
        </Box>
      )}
    </Card>
  );
}

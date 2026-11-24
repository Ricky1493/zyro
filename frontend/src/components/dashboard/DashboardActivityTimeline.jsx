import React from 'react';
import { Box, Typography, Avatar, Stack, alpha, useTheme } from '@mui/material';

export default function DashboardActivityTimeline({
  items = [],
  emptyText = 'No recent activity logged.'
}) {
  const theme = useTheme();

  if (!items || items.length === 0) {
    return (
      <Box sx={{ py: 4, textAlign: 'center', color: '#94a3b8' }}>
        <Typography variant="body2">{emptyText}</Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={0} sx={{ position: 'relative' }}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const nodeColor = item.color || theme.palette.primary.main;

        return (
          <Box
            key={item.id || index}
            sx={{
              display: 'flex',
              gap: 2,
              position: 'relative',
              pb: isLast ? 0 : 2.5,
            }}
          >
            {/* Vertical connector line */}
            {!isLast && (
              <Box
                sx={{
                  position: 'absolute',
                  left: 14,
                  top: 28,
                  bottom: 0,
                  width: 2,
                  bgcolor: '#e2e8f0',
                }}
              />
            )}

            {/* Avatar / Node Icon */}
            <Box sx={{ position: 'relative', zIndex: 1, flexShrink: 0 }}>
              {item.avatar ? (
                <Avatar
                  src={item.avatar}
                  sx={{ width: 30, height: 30, border: '2px solid #ffffff', boxShadow: '0 2px 6px rgba(0,0,0,0.06)' }}
                />
              ) : (
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    bgcolor: alpha(nodeColor, 0.12),
                    color: nodeColor,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    border: '2px solid #ffffff',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                  }}
                >
                  {item.icon || (item.user ? item.user.charAt(0).toUpperCase() : '•')}
                </Avatar>
              )}
            </Box>

            {/* Content Details */}
            <Box sx={{ flex: 1, pt: 0.2 }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  color: '#1e293b',
                  lineHeight: 1.3,
                }}
              >
                {item.title}
              </Typography>
              {item.subtitle && (
                <Typography
                  variant="caption"
                  sx={{
                    color: '#64748b',
                    fontSize: '0.74rem',
                    display: 'block',
                    mt: 0.2,
                  }}
                >
                  {item.subtitle}
                </Typography>
              )}
              <Typography
                variant="caption"
                sx={{
                  color: '#94a3b8',
                  fontSize: '0.7rem',
                  fontWeight: 500,
                  display: 'block',
                  mt: 0.3,
                }}
              >
                {item.time}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}

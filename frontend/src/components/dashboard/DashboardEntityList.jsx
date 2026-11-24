import React from 'react';
import { Box, Typography, Avatar, Stack, Chip, alpha, useTheme } from '@mui/material';

export default function DashboardEntityList({
  items = [],
  emptyText = 'No items found.',
  onItemClick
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
    <Stack spacing={1.5}>
      {items.map((item, index) => {
        const itemColor = item.statusColor || '#10b981';

        return (
          <Box
            key={item.id || index}
            onClick={() => onItemClick && onItemClick(item)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 1.2,
              borderRadius: 3,
              cursor: onItemClick ? 'pointer' : 'default',
              transition: 'background 0.15s ease',
              '&:hover': onItemClick ? { bgcolor: '#f8fafc' } : {},
            }}
          >
            {/* Left: Avatar + Details */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <Avatar
                src={item.avatar}
                sx={{
                  width: 36,
                  height: 36,
                  bgcolor: alpha(item.avatarColor || theme.palette.primary.main, 0.1),
                  color: item.avatarColor || theme.palette.primary.main,
                  fontWeight: 700,
                  fontSize: '0.82rem',
                }}
              >
                {item.initials || (item.name ? item.name.charAt(0).toUpperCase() : '?')}
              </Avatar>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  noWrap
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    color: '#1e293b',
                  }}
                >
                  {item.name}
                </Typography>
                {item.subtitle && (
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{
                      color: '#64748b',
                      fontSize: '0.74rem',
                      display: 'block',
                    }}
                  >
                    {item.subtitle}
                  </Typography>
                )}
              </Box>
            </Box>

            {/* Right: Status Pill Tag */}
            {item.status && (
              <Chip
                label={item.status}
                size="small"
                sx={{
                  bgcolor: alpha(itemColor, 0.1),
                  color: itemColor,
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  borderRadius: 20,
                  height: 24,
                  border: `1px solid ${alpha(itemColor, 0.2)}`,
                  flexShrink: 0,
                  ml: 1,
                }}
              />
            )}
          </Box>
        );
      })}
    </Stack>
  );
}

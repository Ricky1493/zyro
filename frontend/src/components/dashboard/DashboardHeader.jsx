import React, { useState } from 'react';
import { Box, Typography, Button, Menu, MenuItem, Stack, alpha, useTheme } from '@mui/material';
import { KeyboardArrowDown, CalendarToday, Refresh } from '@mui/icons-material';

export default function DashboardHeader({
  title = 'Dashboard Overview',
  subtitle,
  dateFilter,
  onDateFilterChange,
  dateOptions = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'week' },
    { label: 'This Month', value: 'month' },
    { label: 'This Year', value: 'year' },
  ],
  onRefresh,
  refreshing = false,
  extraActions,
  sx = {}
}) {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState(null);

  const activeOption = dateOptions.find(o => o.value === dateFilter) || dateOptions[2] || { label: 'Date Filter' };

  const handleOpen = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleSelect = (val) => {
    if (onDateFilterChange) onDateFilterChange(val);
    handleClose();
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2,
        mb: 3,
        ...sx,
      }}
    >
      {/* Title & Date Filter Pill */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 800,
              color: '#0f172a',
              letterSpacing: -0.5,
              fontSize: { xs: '1.25rem', md: '1.45rem' },
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: '#64748b', fontSize: '0.82rem', mt: 0.2 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        {onDateFilterChange && (
          <>
            <Button
              onClick={handleOpen}
              endIcon={<KeyboardArrowDown sx={{ fontSize: 18 }} />}
              startIcon={<CalendarToday sx={{ fontSize: 15, color: '#64748b' }} />}
              sx={{
                bgcolor: '#ffffff',
                color: '#334155',
                border: '1px solid #e2e8f0',
                borderRadius: 20,
                px: 2,
                py: 0.7,
                fontSize: '0.82rem',
                fontWeight: 600,
                textTransform: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
                '&:hover': {
                  bgcolor: '#f8fafc',
                  borderColor: '#cbd5e1',
                },
              }}
            >
              {activeOption.label}
            </Button>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              PaperProps={{
                sx: {
                  borderRadius: 3,
                  boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                  border: '1px solid #e2e8f0',
                  minWidth: 150,
                  p: 0.5,
                },
              }}
            >
              {dateOptions.map((opt) => (
                <MenuItem
                  key={opt.value}
                  selected={opt.value === dateFilter}
                  onClick={() => handleSelect(opt.value)}
                  sx={{
                    borderRadius: 2,
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    my: 0.2,
                    '&.Mui-selected': {
                      bgcolor: alpha(theme.palette.primary.main, 0.1),
                      color: theme.palette.primary.main,
                    },
                  }}
                >
                  {opt.label}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
      </Box>

      {/* Right Controls */}
      <Stack direction="row" spacing={1.5} alignItems="center">
        {onRefresh && (
          <Button
            onClick={onRefresh}
            disabled={refreshing}
            startIcon={<Refresh sx={{ fontSize: 16 }} />}
            sx={{
              bgcolor: '#ffffff',
              color: '#64748b',
              border: '1px solid #e2e8f0',
              borderRadius: 20,
              px: 1.8,
              py: 0.7,
              fontSize: '0.8rem',
              fontWeight: 600,
              textTransform: 'none',
              '&:hover': { bgcolor: '#f8fafc', color: '#1e293b' },
            }}
          >
            {refreshing ? 'Updating…' : 'Refresh'}
          </Button>
        )}
        {extraActions}
      </Stack>
    </Box>
  );
}

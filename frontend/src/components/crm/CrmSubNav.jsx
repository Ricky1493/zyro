import React from 'react';
import { Box, Button, alpha, useTheme } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Contacts, PhoneCallback, Speed, History,
  Assessment, TrackChanges, TrendingUp
} from '@mui/icons-material';

export const LEAD_SUB_NAV_ITEMS = [
  { label: 'All Leads', path: '/ca/crm/leads', icon: Contacts },
  { label: 'Follow-Ups', path: '/ca/crm/follow-ups', icon: PhoneCallback },
  { label: 'Lead Scoring', path: '/ca/crm/scoring', icon: Speed },
  { label: 'Lead Aging', path: '/ca/crm/aging', icon: History },
];

export const REPORTS_SUB_NAV_ITEMS = [
  { label: 'CRM Reports', path: '/ca/crm/reports', icon: Assessment },
  { label: 'Target Setting', path: '/ca/crm/targets', icon: TrackChanges },
  { label: 'Performance Tracking', path: '/ca/crm/performance', icon: TrendingUp },
  { label: 'Activity & Follow-Ups', path: '/ca/crm/follow-ups', icon: PhoneCallback },
];

/**
 * Basalt-inspired segmented sub-navigation bar for switching between related CRM workspaces.
 */
export default function CrmSubNav({ items = LEAD_SUB_NAV_ITEMS }) {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Box
      sx={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        gap: 0.75,
        p: 0.6,
        mb: 2.5,
        borderRadius: 2,
        bgcolor: alpha(theme.palette.primary.main, 0.05),
        border: '1px solid',
        borderColor: alpha(theme.palette.primary.main, 0.12),
      }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          location.pathname === item.path ||
          (item.path === '/ca/crm/leads' &&
            location.pathname.startsWith('/ca/crm/leads/') &&
            !location.pathname.includes('/aging') &&
            !location.pathname.includes('/scoring'));

        return (
          <Button
            key={item.path}
            size="small"
            startIcon={Icon ? <Icon sx={{ fontSize: 16 }} /> : null}
            onClick={() => navigate(item.path)}
            variant={active ? 'contained' : 'text'}
            sx={{
              borderRadius: 1.5,
              px: 1.75,
              py: 0.65,
              textTransform: 'none',
              fontWeight: active ? 800 : 600,
              fontSize: '0.8rem',
              color: active ? '#fff' : 'text.secondary',
              bgcolor: active ? 'primary.main' : 'transparent',
              boxShadow: active ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
              '&:hover': {
                bgcolor: active
                  ? 'primary.dark'
                  : alpha(theme.palette.primary.main, 0.08),
              },
            }}
          >
            {item.label}
          </Button>
        );
      })}
    </Box>
  );
}

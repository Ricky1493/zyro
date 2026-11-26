import React from 'react';
import { Grid, Paper, Typography, Box, alpha, useTheme, CircularProgress } from '@mui/material';
import { Group, PersonAdd, HourglassEmpty, CheckCircle, Cancel, TrendingUp, TrendingDown, ContactPhone, Assessment, AccessTime } from '@mui/icons-material';

export default function LeadKPIs({ metrics, loading }) {
  const theme = useTheme();
  
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  const cards = [
    { label: 'Total Leads', value: metrics?.totalLeads || 0, icon: <Group />, color: '#6366f1', trend: '+12.5%', trendUp: true },
    { label: 'New Leads', value: metrics?.newLeads || 0, icon: <PersonAdd />, color: '#3b82f6', trend: '+8.3%', trendUp: true },
    { label: 'Contacted', value: metrics?.contactedLeads || 0, icon: <ContactPhone />, color: '#f59e0b', trend: '+4.7%', trendUp: true },
    { label: 'Qualified', value: metrics?.qualifiedLeads || 0, icon: <Assessment />, color: '#8b5cf6', trend: '+1.2%', trendUp: true },
    { label: 'Convert to Deal', value: metrics?.convertedLeads || 0, icon: <CheckCircle />, color: '#10b981', trend: '+15.2%', trendUp: true },
    { label: 'Lost Leads', value: metrics?.lostLeads || 0, icon: <Cancel />, color: '#ef4444', trend: '-3.1%', trendUp: false },
    { label: 'Follow-up Due', value: metrics?.followUpDueLeads || 0, icon: <AccessTime />, color: '#f97316', trend: '+2.4%', trendUp: false },
  ];

  return (
    <Grid container spacing={2.5} sx={{ mb: 3 }}>
      {cards.map((card, idx) => (
        <Grid item xs={12} sm={6} md={4} lg={3} key={idx}>
          <Paper sx={{ 
            p: 3, 
            borderRadius: '16px',
            border: '1px solid',
            borderColor: theme.palette.divider,
            display: 'flex',
            alignItems: 'center',
            gap: 2.5,
            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
            transition: 'transform 0.2s, box-shadow 0.2s',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: `0 8px 24px ${alpha(card.color, 0.12)}`,
            }
          }}>
            <Box sx={{ 
              width: 64, height: 64, borderRadius: '4px', flexShrink: 0,
              bgcolor: alpha(card.color, 0.1), color: card.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              '& svg': { fontSize: 32 }
            }}>
              {card.icon}
            </Box>
            <Box>
              <Typography variant="body1" sx={{ color: 'text.secondary', fontWeight: 600, mb: 0.5 }}>
                {card.label}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1, mb: 1 }}>
                {card.value.toLocaleString()}
              </Typography>

            </Box>
          </Paper>
        </Grid>
      ))}
    </Grid>
  );
}

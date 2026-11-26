import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Grid, LinearProgress, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip, Button, IconButton,
  Tooltip, alpha, useTheme, TextField
} from '@mui/material';
import {
  TrendingUp, EmojiEvents, TrackChanges, Scale, Refresh, Person,
  CheckCircle, ArrowUpward, ArrowDownward
} from '@mui/icons-material';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { REPORTS_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import { crmService } from '../../services/crmServices';

export default function PerformanceTrackingPage() {
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const [periodKey, setPeriodKey] = useState(currentMonthKey);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    periodKey: currentMonthKey,
    totalTargetRevenue: 0,
    totalActualRevenue: 0,
    revenueAchievementRate: 0,
    totalTargetDeals: 0,
    totalWonDeals: 0,
    totalLostDeals: 0,
    winLossRatio: 0,
    totalNewLeads: 0,
    repAchievements: []
  });

  const loadData = async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await crmService.getPerformanceTrackingSummary(companyId, periodKey);
      const result = res.data?.data || res.data || {};
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [companyId, periodKey]);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Performance Tracking & Leaderboard"
        subtitle="Evaluate sales team achievements, actual vs. target quota revenue, and conversion velocity"
        action={
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TextField
              type="month"
              size="small"
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
            />
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadData} size="small">
              Refresh
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={REPORTS_SUB_NAV_ITEMS} />

      {/* 4 Executive KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha(theme.palette.primary.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.2) }}>
            <Typography variant="caption" color="primary.main" fontWeight={800}>
              REVENUE ACHIEVEMENT %
            </Typography>
            <Typography variant="h3" fontWeight={900} color="primary.main" sx={{ mt: 0.5 }}>
              {data.revenueAchievementRate}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ₹{Number(data.totalActualRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })} of ₹{Number(data.totalTargetRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#10b981', 0.05), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" color="#059669" fontWeight={800}>
              WON DEALS (CLOSED)
            </Typography>
            <Typography variant="h3" fontWeight={900} color="#059669" sx={{ mt: 0.5 }}>
              {data.totalWonDeals}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Against target of {data.totalTargetDeals} deals
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#8b5cf6', 0.05), border: '1px solid', borderColor: alpha('#8b5cf6', 0.2) }}>
            <Typography variant="caption" color="#7c3aed" fontWeight={800}>
              WIN / LOSS RATIO
            </Typography>
            <Typography variant="h3" fontWeight={900} color="#7c3aed" sx={{ mt: 0.5 }}>
              {data.winLossRatio}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {data.totalWonDeals} Won • {data.totalLostDeals} Lost
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#f59e0b', 0.05), border: '1px solid', borderColor: alpha('#f59e0b', 0.2) }}>
            <Typography variant="caption" color="#d97706" fontWeight={800}>
              TOTAL NEW PIPELINE LEADS
            </Typography>
            <Typography variant="h3" fontWeight={900} color="#d97706" sx={{ mt: 0.5 }}>
              {data.totalNewLeads}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Created in {periodKey}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Sales Leaderboard */}
      <Card sx={{ borderRadius: 1 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <EmojiEvents sx={{ color: '#f59e0b', fontSize: 28 }} />
            <Box>
              <Typography variant="h6" fontWeight={800}>
                Sales Representative Leaderboard
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Individual target attainment and deal closures for {periodKey}
              </Typography>
            </Box>
          </Box>
        </Box>

        {(data.repAchievements || []).length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <TrackChanges sx={{ fontSize: 48, color: 'text.secondary', mb: 1, opacity: 0.5 }} />
            <Typography variant="h6" fontWeight={700}>No Target Quotas Configured</Typography>
            <Typography variant="caption" color="text.secondary">
              Assign sales targets to employees in the Target Setting module to unlock the leaderboard.
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Rank</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Sales Representative</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Revenue Achievement</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actual Rev (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Target Rev (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Deals Won / Target</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Leads Generated</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.repAchievements.map((rep, idx) => {
                  const pct = rep.revenueAchievementPercent || 0;
                  const isTop = idx === 0 && pct > 0;
                  const isExceeded = pct >= 100;
                  const isGood = pct >= 70 && pct < 100;
                  const barColor = isExceeded ? '#10b981' : isGood ? '#3b82f6' : '#f59e0b';

                  return (
                    <TableRow key={rep.id} hover>
                      <TableCell sx={{ width: 60 }}>
                        <Typography variant="body2" fontWeight={900} color={isTop ? 'primary.main' : 'text.secondary'}>
                          {isTop ? '🏆 #1' : `#${idx + 1}`}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Person sx={{ fontSize: 18, color: 'primary.main' }} />
                          <Typography variant="body2" fontWeight={800}>
                            {rep.employeeName}
                          </Typography>
                        </Box>
                      </TableCell>

                      <TableCell sx={{ width: 220 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                          <Typography variant="caption" fontWeight={800} sx={{ color: barColor }}>
                            {pct}% Attained
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, pct)}
                          sx={{
                            height: 8,
                            borderRadius: 4,
                            bgcolor: alpha(barColor, 0.15),
                            '& .MuiLinearProgress-bar': { bgcolor: barColor, borderRadius: 4 }
                          }}
                        />
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={800}>
                          ₹{Number(rep.actualRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" color="text.secondary">
                          ₹{Number(rep.targetRevenue || 0).toLocaleString('en-IN')}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={700}>
                          {rep.actualDeals || 0} / {rep.targetDeals || 0}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2">
                          {rep.actualLeads || 0}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        {isExceeded ? (
                          <Chip label="Quota Exceeded 🎉" size="small" color="success" sx={{ fontSize: '0.68rem', fontWeight: 800 }} />
                        ) : isGood ? (
                          <Chip label="On Track 👍" size="small" color="primary" sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                        ) : (
                          <Chip label="Needs Push ⚠️" size="small" color="warning" sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}

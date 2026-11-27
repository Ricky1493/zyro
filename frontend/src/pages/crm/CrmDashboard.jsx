import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Box, Typography, Grid, Card, Button, Stack, Chip, alpha, useTheme,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, LinearProgress, Tooltip, CircularProgress
} from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { fetchDashboardMetrics } from '../../redux/slices/crmSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer
} from 'recharts';
import {
  Group, TrendingUp, CheckCircle, Add, ContactMail, EmojiEvents,
  ViewSidebar, ArrowForward, ViewKanban, Refresh
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import LeadModal from './LeadModal';
import DealModal from './deals/DealModal';
import CrmQuickViewDrawer from '../../components/crm/CrmQuickViewDrawer';
import { crmService } from '../../services/crmServices';
import { DashboardKpiCard } from '../../components/dashboard';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';
import { useAppTheme } from '../../contexts/ThemeContext';

export default function CrmDashboard() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { metricsLoading } = useSelector(s => s.crm);
  const { items: employees } = useSelector(s => s.employees);

  const [dateFilter, setDateFilter] = useState('month');
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [quickViewDeal, setQuickViewDeal] = useState(null);
  const [periodLeads, setPeriodLeads] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);
  const [deals, setDeals] = useState([]);
  const [pipelines, setPipelines] = useState([]);

  const companyId = user?.companyId || user?.company_id || 1;
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary?.main || '#0ea5e9';
  const successColor = theme.palette.success?.main || '#10b981';
  const warningColor = theme.palette.warning?.main || '#f59e0b';

  const chartPalette = useMemo(() => (
    chartSeries && chartSeries.length > 0
      ? chartSeries
      : ['#dc2b3f', '#e8772e', '#f0a63a', '#1ca878', '#3b82f6', '#8b5cf6']
  ), [chartSeries]);

  const loadDashboardData = useCallback(async () => {
    if (!companyId) return;
    setLoadingData(true);
    try {
      const range = getDateRange(dateFilter);
      const isRestricted = user?.roleName !== 'Company Admin' && user?.roleName !== 'Super Admin';
      const actualEmployeeId = isRestricted ? user?.id : 0;

      const [leadsRes, dealsRes, pipesRes] = await Promise.all([
        crmService.getAllLeads(companyId, {
          fromDate: range.fromDate,
          toDate: range.toDate,
          assignedEmployeeId: actualEmployeeId,
          page: 1,
          pageSize: 500,
        }),
        crmService.getDealsList(companyId, { page: 1, pageSize: 200 }).catch(() => null),
        crmService.getPipelines(companyId).catch(() => null),
      ]);

      const dealItems = dealsRes?.data?.data?.items || dealsRes?.data?.items || [];
      setDeals(Array.isArray(dealItems) ? dealItems : []);

      const pipeItems = pipesRes?.data?.data || pipesRes?.data || [];
      setPipelines(Array.isArray(pipeItems) ? pipeItems : []);

      if (leadsRes?.data?.data?.items) {
        const rawItems = leadsRes.data.data.items;
        setPeriodLeads(filterItemsByRange(rawItems, 'createdAt', range));

        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const upcoming = rawItems
          .filter(lead => {
            if (!lead.nextFollowUpDate) return false;
            const followDate = new Date(lead.nextFollowUpDate);
            if (dateFilter === 'today') {
              return followDate >= range.start && followDate <= range.end;
            }
            return followDate >= now;
          })
          .sort((a, b) => new Date(a.nextFollowUpDate) - new Date(b.nextFollowUpDate))
          .slice(0, 6);
        setUpcomingFollowUps(upcoming);
      } else {
        setPeriodLeads([]);
        setUpcomingFollowUps([]);
      }
    } catch (err) {
      console.error('Error loading CRM dashboard:', err);
      setPeriodLeads([]);
      setUpcomingFollowUps([]);
    } finally {
      setLoadingData(false);
    }
  }, [companyId, user, dateFilter]);

  useEffect(() => {
    if (companyId) {
      const isRestricted = user?.roleName !== 'Company Admin' && user?.roleName !== 'Super Admin';
      const actualEmployeeId = isRestricted ? user?.id : 0;
      dispatch(fetchDashboardMetrics({ companyId, employeeId: actualEmployeeId }));
      dispatch(fetchEmployees({ companyId, params: { page: 1, pageSize: 100 } }));
    }
  }, [dispatch, companyId, user]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // ── Lead KPIs ──
  const totalLeads = periodLeads.length;
  const newLeads = useMemo(() => periodLeads.filter(l => (l.status || '').toLowerCase() === 'new').length, [periodLeads]);
  const convertedLeads = useMemo(
    () => periodLeads.filter(l => ['converted', 'convert to deal', 'won'].includes((l.status || '').toLowerCase())).length,
    [periodLeads]
  );
  const conversionRate = totalLeads > 0 ? `${Math.round((convertedLeads / totalLeads) * 100)}%` : '0%';

  // ── Trend Chart Data ──
  const trendData = useMemo(() => {
    if (periodLeads.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, leads: 0, converted: 0 }));
    }
    const leadBuckets = generateTimeBuckets(dateFilter, periodLeads, item => item.createdAt);
    const convBuckets = generateTimeBuckets(
      dateFilter,
      periodLeads.filter(l => ['converted', 'convert to deal', 'won'].includes((l.status || '').toLowerCase())),
      item => item.updatedAt || item.createdAt
    );
    return leadBuckets.map((b, idx) => ({
      name: b.name,
      leads: b.count,
      converted: convBuckets[idx] ? convBuckets[idx].count : 0,
    }));
  }, [dateFilter, periodLeads]);

  // ── Deal Computations ──
  const wonDeals = useMemo(() => deals.filter(d => d.status === 'Won'), [deals]);
  const openDeals = useMemo(() => deals.filter(d => d.status === 'Open'), [deals]);
  const closedDeals = useMemo(() => deals.filter(d => d.status === 'Won' || d.status === 'Lost'), [deals]);

  const wonRevenue = useMemo(() => wonDeals.reduce((s, d) => s + Number(d.dealValue || 0), 0), [wonDeals]);
  const openValue = useMemo(() => openDeals.reduce((s, d) => s + Number(d.dealValue || 0), 0), [openDeals]);
  const weightedForecast = useMemo(
    () => Math.round(openDeals.reduce((s, d) => s + (Number(d.dealValue || 0) * Number(d.winProbability || d.probability || 0)) / 100, 0)),
    [openDeals]
  );
  const winRatePct = closedDeals.length > 0 ? Math.round((wonDeals.length / closedDeals.length) * 100) : 0;

  // Top 3 Winners + Who is closing
  const repLeaderboard = useMemo(() => {
    const map = {};
    deals.forEach(d => {
      const owner = d.dealOwnerName || 'Unassigned';
      if (!map[owner]) map[owner] = { name: owner, wonValue: 0, wonCount: 0, openCount: 0, openValue: 0 };
      if (d.status === 'Won') {
        map[owner].wonValue += Number(d.dealValue || 0);
        map[owner].wonCount += 1;
      } else if (d.status === 'Open') {
        map[owner].openCount += 1;
        map[owner].openValue += Number(d.dealValue || 0);
      }
    });
    return Object.values(map).sort((a, b) => b.wonValue - a.wonValue || b.openValue - a.openValue);
  }, [deals]);

  const topPodium = repLeaderboard.slice(0, 3);
  const maxRepVal = Math.max(1, ...repLeaderboard.map(r => r.wonValue || r.openValue));

  // Open Pipeline Stage Tiles
  const stageTiles = useMemo(() => {
    const stages = pipelines[0]?.stages?.filter(s => !s.isLost && !s.isWon) || [];
    if (stages.length === 0) {
      const map = {};
      openDeals.forEach(d => {
        const st = d.stageName || 'Open';
        if (!map[st]) map[st] = { name: st, count: 0, value: 0 };
        map[st].count += 1;
        map[st].value += Number(d.dealValue || 0);
      });
      return Object.values(map);
    }
    return stages.map(st => {
      const matching = openDeals.filter(d => d.stageId === st.id || d.stageName === st.stageName);
      return {
        id: st.id,
        name: st.stageName,
        count: matching.length,
        value: matching.reduce((s, d) => s + Number(d.dealValue || 0), 0),
      };
    });
  }, [pipelines, openDeals]);

  const closingSoonDeals = useMemo(() => (
    openDeals
      .slice()
      .sort((a, b) => {
        const da = a.expectedCloseDate ? new Date(a.expectedCloseDate).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.expectedCloseDate ? new Date(b.expectedCloseDate).getTime() : Number.MAX_SAFE_INTEGER;
        return da - db;
      })
      .slice(0, 6)
  ), [openDeals]);

  const getInitials = (name = '') =>
    name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'SR';

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      {/* ── Basalt Page Header ── */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
            CRM
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
            Work the sales pipeline: today&apos;s follow-ups, deals about to close and who is closing.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          <Box sx={{ display: 'inline-flex', p: 0.35, borderRadius: '10px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper' }}>
            {[
              { key: 'today', label: 'Today' },
              { key: 'week', label: '7D' },
              { key: 'month', label: 'Month' },
              { key: 'all', label: 'All' },
            ].map(f => (
              <Button
                key={f.key}
                size="small"
                variant={dateFilter === f.key ? 'contained' : 'text'}
                onClick={() => setDateFilter(f.key)}
                sx={{ minWidth: 52, py: 0.35, borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700 }}
              >
                {f.label}
              </Button>
            ))}
          </Box>
          <Button
            variant="outlined"
            size="small"
            startIcon={<ViewKanban fontSize="small" />}
            onClick={() => navigate('/ca/crm/deals/kanban')}
            sx={{ borderRadius: '10px' }}
          >
            Deal pipeline
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Add />}
            onClick={() => setLeadModalOpen(true)}
            sx={{ borderRadius: '10px' }}
          >
            Add Lead
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            onClick={() => setDealModalOpen(true)}
            sx={{ borderRadius: '10px', fontWeight: 700 }}
          >
            Add deal
          </Button>
          <IconButton
            size="small"
            onClick={loadDashboardData}
            disabled={loadingData || metricsLoading}
            sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '10px', bgcolor: 'background.paper' }}
          >
            {loadingData ? <CircularProgress size={16} /> : <Refresh fontSize="small" />}
          </IconButton>
        </Box>
      </Box>

      {/* ── Section 1: Full-Width "This week's winners" Podium (.pipe-wins) ── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2.5 }}>
          <Box>
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>This week&apos;s winners</Typography>
            <Typography variant="body2" color="text.secondary">
              Who brought in the most new revenue from signed deals.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Won revenue</Typography>
              <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                ₹{wonRevenue.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Deals signed</Typography>
              <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {wonDeals.length}
              </Typography>
            </Box>
          </Box>
        </Box>

        {topPodium.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
            No deals recorded yet. Convert a lead or add a deal to light up the winners podium.
          </Typography>
        ) : (
          (() => {
            // Arrange podium in [2nd, 1st, 3rd] visual order
            const podiumSlots = [
              topPodium[1] ? { rep: topPodium[1], rank: 2, barH: 76, avSize: 48, isFirst: false } : null,
              topPodium[0] ? { rep: topPodium[0], rank: 1, barH: 106, avSize: 60, isFirst: true } : null,
              topPodium[2] ? { rep: topPodium[2], rank: 3, barH: 54, avSize: 48, isFirst: false } : null,
            ].filter(Boolean);

            const formatCompactInr = (v) => {
              const num = Number(v || 0);
              if (num >= 100000) return `₹${(num / 100000).toFixed(2).replace(/\.00$/, '')}L`;
              if (num >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
              return `₹${num.toLocaleString('en-IN')}`;
            };

            return (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'flex-end',
                  gap: { xs: 1.5, sm: 2.5 },
                  pt: 1.5,
                  mb: -3,
                  overflowX: 'auto',
                }}
              >
                {podiumSlots.map(({ rep, rank, barH, avSize, isFirst }) => {
                  const val = rep.wonValue || rep.openValue;
                  const blockBg = isFirst
                    ? (theme.basalt?.gradActive || primaryColor)
                    : rank === 2
                      ? alpha(primaryColor, 0.48)
                      : alpha(primaryColor, 0.22);
                  return (
                    <Box
                      key={rep.name}
                      sx={{
                        flex: '0 1 210px',
                        minWidth: 140,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                      }}
                    >
                      <Box
                        sx={{
                          width: avSize,
                          height: avSize,
                          borderRadius: '50%',
                          bgcolor: isFirst ? primaryColor : alpha(primaryColor, 0.16),
                          color: isFirst ? '#fff' : primaryColor,
                          border: isFirst ? `2px solid ${theme.palette.background.paper}` : 'none',
                          boxShadow: isFirst ? `0 0 0 2px ${primaryColor}` : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: isFirst ? '1.05rem' : '0.88rem',
                          mb: 1.25,
                        }}
                      >
                        {getInitials(rep.name)}
                      </Box>
                      <Typography variant="body2" fontWeight={700} noWrap sx={{ maxWidth: '100%' }}>
                        {rep.name}
                      </Typography>
                      <Typography
                        sx={{
                          fontSize: isFirst ? '1.65rem' : '1.4rem',
                          fontWeight: 800,
                          lineHeight: 1.15,
                          mt: 0.25,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatCompactInr(val)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5 }}>
                        {rep.wonCount} {rep.wonCount === 1 ? 'deal' : 'deals'} won
                      </Typography>
                      <Box
                        sx={{
                          width: '100%',
                          height: barH,
                          borderRadius: '14px 14px 0 0',
                          background: blockBg,
                          display: 'flex',
                          justifyContent: 'center',
                          pt: 1.5,
                        }}
                      >
                        <Typography
                          sx={{
                            fontSize: '1.25rem',
                            fontWeight: 800,
                            color: isFirst ? '#fff' : 'text.primary',
                            lineHeight: 1,
                          }}
                        >
                          {rank}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            );
          })()
        )}
      </Card>

      {/* ── Section 2: Full-Width "Open pipeline" Stage Flow (.pipe-flow) ── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2.5 }}>
          <Box>
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Open pipeline</Typography>
            <Typography variant="body2" color="text.secondary">
              {openDeals.length} open deal{openDeals.length === 1 ? '' : 's'} worth ₹{openValue.toLocaleString('en-IN')}, from first call to contract.
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Forecast</Typography>
              <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                ₹{weightedForecast.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Win rate</Typography>
              <Typography sx={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {winRatePct}%
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
          {stageTiles.map((st, idx) => {
            const col = chartPalette[idx % chartPalette.length];
            const share = openValue > 0 ? Math.max(1, Math.round((st.value / openValue) * 10)) : 1;
            return (
              <Box
                key={st.id || st.name}
                onClick={() => navigate('/ca/crm/deals/kanban')}
                sx={{
                  flex: `${share} 1 150px`,
                  p: 2,
                  borderRadius: '12px',
                  border: `1px solid ${theme.palette.divider}`,
                  borderTop: `3px solid ${col}`,
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease',
                  '&:hover': { borderColor: col },
                }}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={700} noWrap display="block">
                  {st.name}
                </Typography>
                <Typography sx={{ fontSize: '1.25rem', fontWeight: 800, mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
                  ₹{st.value.toLocaleString('en-IN')}
                </Typography>
                <Typography variant="caption" className="basalt-mono" color="text.secondary">
                  {st.count} deal{st.count === 1 ? '' : 's'}
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Card>

      {/* ── Section 3: 2-Column Analytics Row (7 + 5) ── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, xl: 7 }}>
          <Card sx={{ p: 3, height: '100%', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box>
                <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Lead &amp; conversion trajectory</Typography>
                <Typography variant="body2" color="text.secondary">
                  New inquiries vs. converted deals across the selected period.
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'right' }}>
                <Typography sx={{ fontSize: '1.35rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {totalLeads}
                </Typography>
                <Typography variant="caption" color="text.secondary">total leads</Typography>
              </Box>
            </Box>
            <Box sx={{ height: 260, width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: theme.palette.background.paper,
                      borderColor: theme.palette.divider,
                      borderRadius: 10,
                    }}
                  />
                  <Bar dataKey="leads" name="Leads" fill={chartPalette[0]} radius={[6, 6, 0, 0]} />
                  <Bar dataKey="converted" name="Converted" fill={chartPalette[3] || '#1ca878'} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, xl: 5 }}>
          <Card sx={{ p: 3, height: '100%', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
            <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Who is closing</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Deal volume won and active pipeline per sales representative.
            </Typography>
            {repLeaderboard.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No sales rep deal activity yet.</Typography>
            ) : (
              <Stack spacing={2}>
                {repLeaderboard.slice(0, 5).map((r, idx) => {
                  const col = chartPalette[idx % chartPalette.length];
                  const val = r.wonValue || r.openValue;
                  const pct = Math.min(100, Math.round((val / maxRepVal) * 100));
                  return (
                    <Box key={r.name} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          bgcolor: alpha(col, 0.15),
                          color: col,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.75rem',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(r.name)}
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>{r.name}</Typography>
                          <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                            ₹{val.toLocaleString('en-IN')}
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 6,
                            borderRadius: 999,
                            bgcolor: alpha(col, 0.14),
                            '& .MuiLinearProgress-bar': { bgcolor: col, borderRadius: 999 },
                          }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {r.wonCount} won • {r.openCount} open
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Card>
        </Grid>
      </Grid>

      {/* ── Section 4: 2-Column Action Row (5 + 7) ── */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, xl: 5 }}>
          <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box>
                <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Today&apos;s follow-ups</Typography>
                <Typography variant="body2" color="text.secondary">
                  {dayjs().format('dddd, MMMM D')}
                </Typography>
              </Box>
              <Button size="small" onClick={() => navigate('/ca/crm/follow-ups')}>
                Workspace
              </Button>
            </Box>
            {upcomingFollowUps.length === 0 ? (
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 3 }}>
                <Typography variant="body2" color="text.secondary">No upcoming follow-ups scheduled.</Typography>
              </Box>
            ) : (
              <Stack spacing={1.25}>
                {upcomingFollowUps.map((f, idx) => (
                  <Box
                    key={f.id || idx}
                    onClick={() => navigate(`/ca/crm/leads/${f.id}`)}
                    sx={{
                      p: 1.4,
                      borderRadius: '12px',
                      border: `1px solid ${theme.palette.divider}`,
                      display: 'grid',
                      gridTemplateColumns: '68px 1fr auto',
                      alignItems: 'center',
                      gap: 1.25,
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                  >
                    <Typography variant="caption" className="basalt-mono" fontWeight={700} color="primary.main">
                      {dayjs(f.nextFollowUpDate).format('h:mm A')}
                    </Typography>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} noWrap>{f.leadName}</Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {f.companyName || f.requirement || 'Lead outreach'}
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      {f.assignedEmployeeName?.split(' ')[0] || 'Sales'}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Card>
        </Grid>

        <Grid size={{ xs: 12, xl: 7 }}>
          <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
              <Box>
                <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Closing soon</Typography>
                <Typography variant="body2" color="text.secondary">
                  Open deals sorted by expected close date, soonest first.
                </Typography>
              </Box>
              <Button
                size="small"
                variant="outlined"
                endIcon={<ArrowForward fontSize="small" />}
                onClick={() => navigate('/ca/crm/deals/list')}
                sx={{ borderRadius: '9px' }}
              >
                All open deals
              </Button>
            </Box>
            {closingSoonDeals.length === 0 ? (
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 3 }}>
                <Typography variant="body2" color="text.secondary">No open deals in the pipeline yet.</Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Deal</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Owner</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Closes</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Value</TableCell>
                      <TableCell align="right" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {closingSoonDeals.map((d, idx) => {
                      const col = chartPalette[idx % chartPalette.length];
                      return (
                        <TableRow key={d.id} hover onClick={() => navigate(`/ca/crm/deals/${d.id}`)} sx={{ cursor: 'pointer' }}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{d.dealName}</Typography>
                            <Typography variant="caption" color="text.secondary">{d.customerName || d.dealCode}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={d.stageName || d.status}
                              size="small"
                              sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700, bgcolor: alpha(col, 0.14), color: col }}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">{d.dealOwnerName || 'Unassigned'}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" className="basalt-mono">
                              {d.expectedCloseDate ? dayjs(d.expectedCloseDate).format('MMM D') : '—'}
                            </Typography>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                              ₹{Number(d.dealValue || 0).toLocaleString('en-IN')}
                            </Typography>
                          </TableCell>
                          <TableCell align="right" onClick={(e) => { e.stopPropagation(); setQuickViewDeal(d); }}>
                            <Tooltip title="Quick View">
                              <IconButton size="small">
                                <ViewSidebar fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Card>
        </Grid>
      </Grid>

      {/* ── Section 5: Compact Lead KPIs Strip ── */}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardKpiCard title="Total Leads" value={totalLeads} icon={<Group />} accentColor={primaryColor} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardKpiCard title="New Inquiries" value={newLeads} icon={<ContactMail />} accentColor={secondaryColor} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardKpiCard title="Converted" value={convertedLeads} icon={<CheckCircle />} accentColor={successColor} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <DashboardKpiCard title="Conversion Rate" value={conversionRate} icon={<TrendingUp />} accentColor={warningColor} />
        </Grid>
      </Grid>

      {/* Modals & Quick View */}
      <LeadModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        onSuccess={() => { setLeadModalOpen(false); loadDashboardData(); }}
        employees={employees}
      />
      <DealModal
        open={dealModalOpen}
        onClose={() => setDealModalOpen(false)}
        companyId={companyId}
        pipelines={pipelines}
        onSuccess={loadDashboardData}
      />
      <CrmQuickViewDrawer
        open={Boolean(quickViewDeal)}
        onClose={() => setQuickViewDeal(null)}
        entityType="deal"
        entity={quickViewDeal}
      />
    </Box>
  );
}

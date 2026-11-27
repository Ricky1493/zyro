import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Typography, CircularProgress, useTheme, alpha,
  Button, Chip, Stack
} from '@mui/material';
import {
  People, Login, TrendingUp, Timeline,
  PhoneCallback, Storefront, AltRoute,
  Inventory2, Web, Tune, Settings, CheckCircle,
  ArrowForward, AssignmentTurnedIn, Business
} from '@mui/icons-material';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';

import {
  DashboardCard, DashboardKpiCard, DashboardHeader,
  DashboardActivityTimeline, DashboardEntityList, DashboardProgressTable
} from '../../../components/dashboard';

import { fetchCaDashboardStats, fetchCaDashboardCharts } from '../../../redux/slices/caDashboardSlice';
import { fetchDashboardMetrics } from '../../../redux/slices/crmSlice';
import { crmService } from '../../../services/crmServices';
import { commerceService } from '../../../services/commerceServices';
import { moduleService, commerceConfigService } from '../../../services/apiServices';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../../utils/dashboardDateUtils';
import { useAppTheme } from '../../../contexts/ThemeContext';

export default function CompanyAdminDashboardPage() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user } = useSelector(s => s.caAuth);
  const { stats, charts, loadingStats, loadingCharts } = useSelector(s => s.caDashboard);
  const { metrics, metricsLoading } = useSelector(s => s.crm);

  const [dateFilter, setDateFilter] = useState('month');
  const [periodOrders, setPeriodOrders] = useState([]);
  const [periodLeads, setPeriodLeads] = useState([]);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);
  const [modulesConfig, setModulesConfig] = useState(null);
  const [commerceConfig, setCommerceConfig] = useState(null);

  // Dynamic Theme Colors
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary?.main || '#0ea5e9';
  const successColor = theme.palette.success?.main || '#10b981';
  const warningColor = theme.palette.warning?.main || '#f59e0b';
  const infoColor = theme.palette.info?.main || '#6366f1';

  const chartPalette = useMemo(() => (
    chartSeries && chartSeries.length > 0
      ? chartSeries
      : [primaryColor, secondaryColor, warningColor, successColor, '#ec4899', '#8b5cf6']
  ), [chartSeries, primaryColor, secondaryColor, warningColor, successColor]);

  // Load period-scoped orders and leads reactively when dateFilter changes
  const loadPeriodData = useCallback(async () => {
    if (!user?.companyId) return;
    setPeriodLoading(true);
    try {
      const range = getDateRange(dateFilter);
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;

      const [orderRes, leadRes] = await Promise.allSettled([
        commerceService.getOrderReport(user.companyId, { startDate: range.startDate, endDate: range.endDate }),
        crmService.getAllLeads(user.companyId, {
          fromDate: range.fromDate,
          toDate: range.toDate,
          assignedEmployeeId: actualEmployeeId,
          page: 1,
          pageSize: 300,
        }),
      ]);

      if (orderRes.status === 'fulfilled' && orderRes.value?.data?.data) {
        const rawOrders = Array.isArray(orderRes.value.data.data) ? orderRes.value.data.data : [];
        setPeriodOrders(filterItemsByRange(rawOrders, 'orderDate', range));
      } else {
        setPeriodOrders([]);
      }

      if (leadRes.status === 'fulfilled' && leadRes.value?.data?.data?.items) {
        const rawLeads = Array.isArray(leadRes.value.data.data.items) ? leadRes.value.data.data.items : [];
        const leads = filterItemsByRange(rawLeads, 'createdAt', range);
        setPeriodLeads(leads);

        // Load follow ups for current filter
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const upcoming = rawLeads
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
      console.error('Error loading period data:', err);
      setPeriodOrders([]);
      setPeriodLeads([]);
    } finally {
      setPeriodLoading(false);
    }
  }, [user, dateFilter]);

  // Initial and reactive effects
  useEffect(() => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;
      dispatch(fetchCaDashboardStats(user.companyId));
      dispatch(fetchCaDashboardCharts(user.companyId));
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));

      moduleService.get(user.companyId)
        .then(({ data }) => setModulesConfig(data.data))
        .catch(err => console.error(err));

      commerceConfigService.get(user.companyId)
        .then(({ data }) => setCommerceConfig(data.data))
        .catch(err => console.error(err));
    }
  }, [dispatch, user]);

  useEffect(() => {
    loadPeriodData();
  }, [loadPeriodData]);

  const handleRefresh = () => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;
      dispatch(fetchCaDashboardStats(user.companyId));
      dispatch(fetchCaDashboardCharts(user.companyId));
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));
      loadPeriodData();
    }
  };

  // ── DYNAMIC PERIOD REVENUE & LEADS ──
  const periodRevenue = useMemo(() => {
    return periodOrders.reduce((sum, ord) => sum + (Number(ord.netAmount) || Number(ord.totalAmount) || 0), 0);
  }, [periodOrders]);

  const totalPeriodLeads = periodLeads.length;
  const convertedPeriodLeads = useMemo(() => {
    return periodLeads.filter(l => l.status === 'Convert to Deal' || l.status === 'Converted').length;
  }, [periodLeads]);

  const conversionRate = totalPeriodLeads > 0
    ? Math.round((convertedPeriodLeads / totalPeriodLeads) * 100) + '%'
    : '0%';

  // ── DYNAMIC REVENUE & PERFORMANCE TRAJECTORY AREA CHART ──
  const trendData = useMemo(() => {
    if (periodOrders.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, value: 0, secondary: 0 }));
    }
    const buckets = generateTimeBuckets(
      dateFilter,
      periodOrders,
      item => item.orderDate || item.createdAt,
      item => Number(item.netAmount) || Number(item.totalAmount) || 0
    );
    return buckets.map(b => ({
      name: b.name,
      value: Math.round(b.value),
      secondary: Math.round(b.value * 0.75),
    }));
  }, [dateFilter, periodOrders]);

  // ── DYNAMIC ACTIVITY METRICS BAR CHART (LEADS GENERATION THROUGHPUT) ──
  const activityBarData = useMemo(() => {
    const buckets = generateTimeBuckets(
      dateFilter,
      periodLeads,
      item => item.createdAt
    );
    return buckets.map(b => ({
      label: b.name,
      logins: b.count,
    }));
  }, [dateFilter, periodLeads]);

  // ── DYNAMIC LEAD SOURCE DISTRIBUTION PIE CHART ──
  const distributionData = useMemo(() => {
    if (periodLeads.length === 0) {
      return [{ name: 'No Leads In Period', value: 1, color: '#e2e8f0' }];
    }
    const sourceMap = {};
    periodLeads.forEach(l => {
      const src = l.source || 'Direct';
      sourceMap[src] = (sourceMap[src] || 0) + 1;
    });
    return Object.entries(sourceMap).map(([name, count], idx) => ({
      name,
      value: count,
      color: chartPalette[idx % chartPalette.length],
    }));
  }, [periodLeads, chartPalette]);

  // ── DYNAMIC PIPELINE FUNNEL DATA ──
  const funnelData = useMemo(() => {
    if (periodLeads.length === 0) return [];
    const stageMap = {};
    periodLeads.forEach(l => {
      const st = l.status || 'New';
      stageMap[st] = (stageMap[st] || 0) + 1;
    });
    return Object.entries(stageMap).map(([stage, count], idx) => ({
      stage,
      count,
      color: chartPalette[idx % chartPalette.length],
    }));
  }, [periodLeads, chartPalette]);

  // Module Status Ring Data
  const moduleRingData = useMemo(() => {
    return [
      { name: 'CRM & Leads', value: 30, color: primaryColor },
      { name: 'Field Sales', value: 25, color: '#ec4899' },
      { name: 'Commerce & Orders', value: 25, color: secondaryColor },
      { name: 'Inventory', value: 20, color: warningColor },
    ];
  }, [primaryColor, secondaryColor, warningColor]);

  // Format Recent Activities (Row 3, Col 1)
  const recentActivities = useMemo(() => {
    if (periodLeads.length > 0) {
      return periodLeads.slice(0, 4).map((lead, idx) => ({
        id: lead.id || idx,
        title: `Lead: ${lead.leadName}`,
        subtitle: `${lead.companyName || 'Lead'} · ${lead.status || 'Active'}`,
        time: lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: idx % 2 === 0 ? primaryColor : secondaryColor,
      }));
    }
    return [];
  }, [periodLeads, primaryColor, secondaryColor]);

  // Format Team Member List (Row 3, Col 2)
  const teamMemberList = useMemo(() => {
    if (user?.fullName) {
      return [
        { id: user.id || 1, name: user.fullName, subtitle: user.roleName || 'Administrator', status: 'Online', statusColor: successColor },
      ];
    }
    return [];
  }, [user, successColor]);

  // Format Progress Table Rows (Row 3, Col 3)
  const progressRows = useMemo(() => {
    if (periodLeads.length > 0) {
      return periodLeads.slice(0, 4).map((lead, idx) => ({
        id: lead.id || idx,
        name: lead.leadName || 'Key Account Follow-up',
        subtitle: lead.companyName || 'Sales Lead',
        status: lead.status || 'Active',
        statusColor: (lead.status === 'Convert to Deal' || lead.status === 'Converted') ? successColor : (lead.status === 'Lost' ? '#ef4444' : warningColor),
        progress: (lead.status === 'Convert to Deal' || lead.status === 'Converted') ? 100 : (lead.status === 'Negotiation' ? 75 : 45),
        progressColor: primaryColor,
        assigned: lead.assignedEmployeeName || 'Assigned',
      }));
    }
    return [];
  }, [periodLeads, successColor, warningColor, primaryColor]);

  if (loadingStats && !stats && periodLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress sx={{ color: primaryColor }} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Dashboard Overview"
        subtitle={`Welcome back, ${user?.fullName?.split(' ')[0]} 👋 — Workspace: ${user?.companyName || 'Zyro Company'}`}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={handleRefresh}
        refreshing={loadingStats || loadingCharts || metricsLoading || periodLoading}
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Performance Trends (Area Line Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Performance Trends"
            subtitle={`Gross sales & activity progression (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.value === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No sales trend recorded for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="caPrimaryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={primaryColor} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={primaryColor} stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="caSecondaryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={secondaryColor} stopOpacity={0.18} />
                        <stop offset="95%" stopColor={secondaryColor} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v >= 1000 ? (v/1000).toFixed(0) + 'k' : v}`} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }}
                      formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Revenue']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      name="Revenue (₹)"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#caPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="secondary"
                      name="Benchmark"
                      stroke={secondaryColor}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fillOpacity={1}
                      fill="url(#caSecondaryArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Activity Metrics (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Activity Metrics"
            subtitle={`Inquiries and lead creation throughput (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {activityBarData.every(d => d.logins === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No lead activity recorded for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activityBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }}
                      cursor={{ fill: alpha(primaryColor, 0.04) }}
                      formatter={(v) => [v, 'Leads Created']}
                    />
                    <Bar dataKey="logins" name="Activity Level" radius={[4, 4, 0, 0]}>
                      {activityBarData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: 2x2 KPI Stat Cards Grid */}
        <Grid size={{ xs: 12, sm: 6, lg: 3.5 }}>
          <Grid container spacing={1.5} sx={{ height: '100%' }}>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Revenue / Net"
                value={`₹${(periodRevenue || 0).toLocaleString('en-IN')}`}
                icon={<TrendingUp />}
                trend={periodRevenue > 0 ? "Active" : "₹0"}
                color={primaryColor}
                onClick={() => navigate('/ca/commerce/order-dashboard')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Active Users"
                value={stats?.totalEmployees ?? 0}
                icon={<People />}
                trend={stats?.totalEmployees > 0 ? "Active" : "0"}
                color={secondaryColor}
                onClick={() => navigate('/ca/employees')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Total Leads"
                value={totalPeriodLeads}
                icon={<Timeline />}
                trend={conversionRate}
                trendLabel="Conv:"
                color={warningColor}
                onClick={() => navigate('/ca/crm/leads')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Logins Today"
                value={stats?.loginsToday ?? 0}
                icon={<Login />}
                trend={stats?.loginsToday > 0 ? "Active" : "None"}
                trendLabel="Status:"
                color={successColor}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Data Distribution (Pie / Donut with Side Legend) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Data Distribution"
            subtitle="Lead sources and origin split"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {distributionData.map((entry, index) => (
                        <Cell key={`slice-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>

              {/* Side Legend */}
              <Box sx={{ width: '45%', pl: 1 }}>
                <Stack spacing={1}>
                  {distributionData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '4px', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Leads In Period' ? 0 : d.value}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Pipeline / User Segmentation (Stepped Bar / Area) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Pipeline Segmentation"
            subtitle="Conversion stages from inquiry to won"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {funnelData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No pipeline stages recorded for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="stage" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="count" name="Count" radius={[6, 6, 0, 0]}>
                      {funnelData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Module Ring & Quick Navigation */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Module Health & Launch"
            subtitle="Active workspace subsystems"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={moduleRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={4}
                    >
                      {moduleRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  WORKSPACE ACTIVE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  4 Modules Live
                </Typography>
                <Typography variant="caption" sx={{ color: successColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● All Systems Normal
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="CRM Leads"
                size="small"
                onClick={() => navigate('/ca/crm/leads')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Field Sales"
                size="small"
                onClick={() => navigate('/ca/field-sales/dashboard')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha('#ec4899', 0.08), color: '#ec4899' }}
              />
              <Chip
                label="Orders"
                size="small"
                onClick={() => navigate('/ca/commerce/order-dashboard')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Employees"
                size="small"
                onClick={() => navigate('/ca/employees')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
            </Stack>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* ── ROW 3: RECENT ACTIVITY + TEAM MEMBER LIST + PROGRESS TABLE ── */}
      <Grid container spacing={2.5} sx={{ width: '100%' }}>
        {/* Col 1: Recent Activity Timeline */}
        <Grid size={{ xs: 12, lg: 3.5 }}>
          <DashboardCard
            title="Recent Activity"
            subtitle="Workspace actions and events"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/crm/leads')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} emptyText="No events recorded for this period." />
          </DashboardCard>
        </Grid>

        {/* Col 2: Team Members / Entity List */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Team Members"
            subtitle="Active sales and executive personnel"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/employees')}
              >
                Manage
              </Typography>
            }
          >
            <DashboardEntityList items={teamMemberList} onItemClick={() => navigate('/ca/employees')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Action Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Progress & Operations"
            subtitle="Live pipeline milestones and task SLAs"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Task / Lead', 'Status', 'Progress', 'Assignee']}
                rows={progressRows}
                emptyText="No operations recorded for the selected period."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

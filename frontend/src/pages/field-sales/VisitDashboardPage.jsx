import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Typography, CircularProgress, useTheme, alpha,
  Button, Chip, Stack, TextField, MenuItem, Divider
} from '@mui/material';
import {
  Assessment, CheckCircle, Schedule, Today, Add,
  TrendingUp, PeopleAlt, LocationOn, DirectionsCar,
  ShoppingCart, Store as StoreIcon, AltRoute as RouteIcon,
  Refresh as RefreshIcon, Timer as TimerIcon, EmojiEvents as TrophyIcon
} from '@mui/icons-material';
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip as RechartsTooltip,
  CartesianGrid
} from 'recharts';

import {
  DashboardCard, DashboardKpiCard, DashboardHeader,
  DashboardActivityTimeline, DashboardEntityList, DashboardProgressTable
} from '../../components/dashboard';

import { fieldSalesService } from '../../services/fieldSalesServices';

export default function VisitDashboardPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.caAuth);
  const companyId = user?.companyId;

  // Filter states
  const [dateRangePreset, setDateRangePreset] = useState('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [routeFilter, setRouteFilter] = useState('');

  // Dropdown lists
  const [teamEmployees, setTeamEmployees] = useState([]);
  const [routes, setRoutes] = useState([]);

  // Dashboard data
  const [data, setData] = useState(null);
  const [telemetry, setTelemetry] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dynamic Theme Colors
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary?.main || '#0ea5e9';
  const successColor = theme.palette.success?.main || '#10b981';
  const warningColor = theme.palette.warning?.main || '#f59e0b';
  const infoColor = theme.palette.info?.main || '#6366f1';

  const chartPalette = useMemo(() => [
    primaryColor,
    '#ec4899',
    secondaryColor,
    successColor,
    warningColor,
    '#8b5cf6',
  ], [primaryColor, secondaryColor, successColor, warningColor]);

  // Set default dates based on preset
  const applyPreset = useCallback((preset) => {
    setDateRangePreset(preset);
    const now = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];

    if (preset === 'today') {
      const today = formatDate(now);
      setFromDate(today);
      setToDate(today);
    } else if (preset === 'week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay() + 1);
      setFromDate(formatDate(startOfWeek));
      setToDate(formatDate(now));
    } else if (preset === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      setFromDate(formatDate(startOfMonth));
      setToDate(formatDate(now));
    } else if (preset === 'year') {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      setFromDate(formatDate(startOfYear));
      setToDate(formatDate(now));
    }
  }, []);

  useEffect(() => {
    applyPreset('month');
  }, [applyPreset]);

  // Load dropdowns
  useEffect(() => {
    if (companyId) {
      Promise.allSettled([
        fieldSalesService.getTeamEmployees(companyId),
        fieldSalesService.getRoutes(companyId, { page: 1, pageSize: 200, status: 'Active' }),
      ]).then(([empRes, routeRes]) => {
        if (empRes.status === 'fulfilled') {
          setTeamEmployees(empRes.value.data?.data || []);
        }
        if (routeRes.status === 'fulfilled') {
          setRoutes(routeRes.value.data?.data?.items || []);
        }
      });
    }
  }, [companyId]);

  // Load dashboard V2 data
  const fetchDashboard = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await fieldSalesService.getVisitDashboardV2(companyId, {
        filterEmployeeId: employeeFilter ? parseInt(employeeFilter) : 0,
        routeId: routeFilter ? parseInt(routeFilter) : 0,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      setData(res.data?.data || null);

      fieldSalesService.getManagerTelemetry(companyId, { date: fromDate || undefined })
        .then(r => setTelemetry(r.data?.data || []))
        .catch(() => {});
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [companyId, employeeFilter, routeFilter, fromDate, toDate]);

  useEffect(() => {
    if (fromDate && toDate) {
      fetchDashboard();
    }
  }, [fetchDashboard, fromDate, toDate]);

  const kpis = data?.kpis || {};
  const totalVisits = kpis.totalVisits || 0;
  const totalCompleted = kpis.totalCompleted || 0;
  const completionRate = totalVisits > 0 ? Math.round((totalCompleted / totalVisits) * 100) : 0;
  const todaysTotal = kpis.todaysScheduled || 0;
  const todaysDone = kpis.todaysCompleted || 0;
  const todaysRate = todaysTotal > 0 ? Math.round((todaysDone / todaysTotal) * 100) : 0;

  // Trend Data for Area Chart
  const trendData = useMemo(() => {
    if (data?.dailyTrend && data.dailyTrend.length > 0) {
      return data.dailyTrend.map((t) => ({
        name: new Date(t.visitDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
        value: t.completedCount || 0,
        planned: t.totalPlanned || 0,
      }));
    }
    return [];
  }, [data?.dailyTrend]);

  // Route Performance for Bar Chart
  const routeData = useMemo(() => {
    if (data?.routePerformance && data.routePerformance.length > 0) {
      return data.routePerformance.slice(0, 7).map((r) => ({
        label: r.routeName.length > 12 ? r.routeName.substring(0, 12) + '…' : r.routeName,
        completed: r.completedVisits || 0,
        total: r.totalVisits || 0,
      }));
    }
    return [];
  }, [data?.routePerformance]);

  // Outcome Stats for Donut Chart
  const outcomeData = useMemo(() => {
    if (data?.outcomeStats && data.outcomeStats.length > 0) {
      return data.outcomeStats.map((o, idx) => ({
        name: o.outcome || 'Visit Done',
        value: o.count,
        color: chartPalette[idx % chartPalette.length],
      }));
    }
    return [{ name: 'No Visits Recorded', value: 1, color: '#e2e8f0' }];
  }, [data?.outcomeStats, chartPalette]);

  // Target Achievement Ring Data
  const targetRingData = useMemo(() => {
    const done = completionRate;
    const remaining = Math.max(0, 100 - done);
    if (totalVisits === 0) {
      return [{ name: 'No Target', value: 100, color: '#e2e8f0' }];
    }
    return [
      { name: 'Completed', value: done, color: primaryColor },
      { name: 'Pending', value: remaining, color: '#e2e8f0' },
    ];
  }, [completionRate, totalVisits, primaryColor]);

  // Recent Check-in Timeline Data
  const recentActivities = useMemo(() => {
    if (data?.recentCheckIns && data.recentCheckIns.length > 0) {
      return data.recentCheckIns.slice(0, 4).map((c, idx) => ({
        id: c.id || idx,
        title: `${c.customerName || 'Store Check-in'} · ${c.employeeName || 'Rep'}`,
        subtitle: `${c.routeName || 'Route'} · Status: ${c.status || 'Completed'}`,
        time: c.checkInTime ? new Date(c.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Just now',
        color: idx % 2 === 0 ? primaryColor : successColor,
      }));
    }
    return [];
  }, [data?.recentCheckIns, primaryColor, successColor]);

  // Field Team Leaderboard Entity List Data
  const repList = useMemo(() => {
    if (data?.teamLeaderboard && data.teamLeaderboard.length > 0) {
      return data.teamLeaderboard.slice(0, 4).map((rep, idx) => {
        const rate = rep.totalAssignedVisits > 0 ? Math.round((rep.completedVisits / rep.totalAssignedVisits) * 100) : 0;
        return {
          id: rep.employeeId || idx,
          name: rep.employeeName,
          subtitle: `${rep.designation || 'Field Rep'} · ${rep.completedVisits}/${rep.totalAssignedVisits} Visits`,
          status: `${rate}% Done`,
          statusColor: rate >= 80 ? successColor : (rate >= 50 ? primaryColor : warningColor),
        };
      });
    }
    return [];
  }, [data?.teamLeaderboard, successColor, primaryColor, warningColor]);

  // Route Progress Table Data
  const progressRows = useMemo(() => {
    if (data?.routePerformance && data.routePerformance.length > 0) {
      return data.routePerformance.slice(0, 4).map((r, idx) => {
        const rate = r.totalVisits > 0 ? Math.round((r.completedVisits / r.totalVisits) * 100) : 0;
        return {
          id: r.routeId || idx,
          name: r.routeName,
          subtitle: `${r.completedVisits} of ${r.totalVisits} outlets visited`,
          status: rate >= 80 ? 'Optimal' : (rate >= 50 ? 'In Progress' : 'Pending'),
          statusColor: rate >= 80 ? successColor : (rate >= 50 ? primaryColor : warningColor),
          progress: rate,
          progressColor: primaryColor,
          assigned: r.assignedEmployeesCount ? `${r.assignedEmployeesCount} Reps` : 'Field Team',
        };
      });
    }
    return [];
  }, [data?.routePerformance, successColor, primaryColor, warningColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Field Sales Overview"
        subtitle="Role-scoped telemetry, route productivity, and live field check-ins"
        dateFilter={dateRangePreset}
        onDateFilterChange={applyPreset}
        onRefresh={fetchDashboard}
        refreshing={loading}
        extraActions={
          <Stack direction="row" spacing={1.5} alignItems="center">
            {teamEmployees && teamEmployees.length > 1 && (
              <TextField
                select
                size="small"
                value={employeeFilter}
                onChange={(e) => setEmployeeFilter(e.target.value)}
                sx={{
                  bgcolor: '#ffffff',
                  minWidth: 150,
                  '& .MuiOutlinedInput-root': { borderRadius: 1, fontSize: '0.82rem' },
                }}
              >
                <MenuItem value="">All Team Reps</MenuItem>
                {teamEmployees.map((e) => (
                  <MenuItem key={e.id} value={e.id}>{e.fullName}</MenuItem>
                ))}
              </TextField>
            )}
            <Button
              variant="outlined"
              startIcon={<LocationOn />}
              onClick={() => navigate('/ca/field-sales/map-view')}
              sx={{
                borderRadius: 1,
                textTransform: 'none',
                fontWeight: 700,
                px: 2,
              }}
            >
              Live Map
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/field-sales/visits/new')}
              sx={{
                borderRadius: 1,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
                bgcolor: primaryColor,
                '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
              }}
            >
              Plan Visit
            </Button>
          </Stack>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Performance Trends (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Performance Trends"
            subtitle="Completed vs planned visit trajectory"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No visit activity recorded for this period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="visitPrimaryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={primaryColor} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={primaryColor} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Area
                      type="monotone"
                      dataKey="value"
                      name="Completed Visits"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#visitPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="planned"
                      name="Planned Visits"
                      stroke="#ec4899"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fill="none"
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
            title="Route Activity Metrics"
            subtitle="Completed store visits by route"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {routeData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No route activity recorded for this period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={routeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="completed" name="Completed Visits" radius={[4, 4, 0, 0]}>
                      {routeData.map((_, index) => (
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
                title="Total Visits"
                value={totalVisits}
                icon={<LocationOn />}
                trend={totalVisits > 0 ? "Active" : "No Data"}
                color={primaryColor}
                onClick={() => navigate('/ca/field-sales/visits')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Completed"
                value={totalCompleted}
                icon={<CheckCircle />}
                trend={`${completionRate}%`}
                trendLabel="Rate:"
                color={successColor}
                onClick={() => navigate('/ca/field-sales/visits')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Today's Target"
                value={`${todaysDone}/${todaysTotal}`}
                icon={<Schedule />}
                trend={`${todaysRate}%`}
                trendLabel="SLA:"
                color={warningColor}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Orders Booked"
                value={kpis.ordersCollected || 0}
                icon={<ShoppingCart />}
                trend={totalVisits > 0 ? `${Math.round(((kpis.ordersCollected || 0) / totalVisits) * 100)}%` : '0%'}
                trendLabel="Conv:"
                color={infoColor}
                onClick={() => navigate('/ca/commerce/orders')}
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
            title="Visit Outcomes"
            subtitle="Distribution of meeting resolutions"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={outcomeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {outcomeData.map((entry, index) => (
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
                  {outcomeData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '4px', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.value}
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
            title="Beat Coverage Ratio"
            subtitle="Progress across scheduled route outlets"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {routeData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No scheduled route data for this period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={routeData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="completed" name="Completed" radius={[6, 6, 0, 0]}>
                      {routeData.map((_, index) => (
                        <Cell key={`bar-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Target Achievement Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Field Target Velocity"
            subtitle="Overall visit SLA completion"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={targetRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={2}
                    >
                      {targetRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  MONTHLY TARGET
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {completionRate}% Reached
                </Typography>
                <Typography variant="caption" sx={{ color: successColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● Team Operational
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="Routes"
                size="small"
                onClick={() => navigate('/ca/field-sales/routes')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Beat Plans"
                size="small"
                onClick={() => navigate('/ca/field-sales/beat-plans')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha('#ec4899', 0.08), color: '#ec4899' }}
              />
              <Chip
                label="Customers"
                size="small"
                onClick={() => navigate('/ca/field-sales/customers')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Visits List"
                size="small"
                onClick={() => navigate('/ca/field-sales/visits')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
            </Stack>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* ── ROW 2.5: FSO LIVE GROUND TELEMETRY & FIELD SHIFT MONITORING ── */}
      {telemetry && telemetry.length > 0 && (
        <Box sx={{ mb: 2.5 }}>
          <DashboardCard
            title="Field Sales Telemetry & Shift Monitoring"
            subtitle="Real-time attendance, active check-in store, and on-field sales & collections"
            action={
              <Chip
                label={`● ${telemetry.filter(t => t.punchInTime && !t.punchOutTime).length} Reps Active Now`}
                size="small"
                sx={{ bgcolor: alpha(successColor, 0.1), color: successColor, fontWeight: 700, borderRadius: 1 }}
              />
            }
          >
            <Box sx={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', textAlign: 'left' }}>
                    <th style={{ padding: '8px 12px' }}>Executive</th>
                    <th style={{ padding: '8px 12px' }}>Shift Punch-In</th>
                    <th style={{ padding: '8px 12px' }}>Distance (KM)</th>
                    <th style={{ padding: '8px 12px' }}>Current Status</th>
                    <th style={{ padding: '8px 12px' }}>Visits Done</th>
                    <th style={{ padding: '8px 12px' }}>Booked Volume</th>
                    <th style={{ padding: '8px 12px' }}>Collections</th>
                  </tr>
                </thead>
                <tbody>
                  {telemetry.map((rep) => {
                    const isPunchedIn = Boolean(rep.punchInTime && !rep.punchOutTime);
                    return (
                      <tr key={rep.employeeId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0f172a' }}>
                          {rep.fullName}
                          <span style={{ display: 'block', fontSize: '0.72rem', color: '#64748b', fontWeight: 400 }}>{rep.mobile || rep.email}</span>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          {rep.punchInTime ? (
                            <span style={{ color: '#0f172a', fontWeight: 500 }}>
                              {new Date(rep.punchInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>Not Punched In</span>
                          )}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: primaryColor }}>
                          {rep.totalKmTraveled ? `${rep.totalKmTraveled} km` : '—'}
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          {rep.currentActiveOutlet ? (
                            <Chip
                              label={`📍 At ${rep.currentActiveOutlet}`}
                              size="small"
                              sx={{ bgcolor: alpha(primaryColor, 0.1), color: primaryColor, fontWeight: 600, fontSize: '0.72rem' }}
                            />
                          ) : isPunchedIn ? (
                            <Chip
                              label="Active On-Field"
                              size="small"
                              sx={{ bgcolor: alpha(successColor, 0.1), color: successColor, fontWeight: 600, fontSize: '0.72rem' }}
                            />
                          ) : (
                            <Chip
                              label={rep.punchOutTime ? "Shift Ended" : "Off-Duty"}
                              size="small"
                              sx={{ bgcolor: '#f1f5f9', color: '#64748b', fontSize: '0.72rem' }}
                            />
                          )}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>
                          {rep.completedVisits || 0} / {rep.plannedVisits || 0}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: successColor }}>
                          ₹{Number(rep.bookedVolume || 0).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: warningColor }}>
                          ₹{Number(rep.collectedVolume || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Box>
          </DashboardCard>
        </Box>
      )}

      {/* ── ROW 3: RECENT ACTIVITY + TEAM MEMBER LIST + PROGRESS TABLE ── */}
      <Grid container spacing={2.5} sx={{ width: '100%' }}>
        {/* Col 1: Recent Activity Timeline */}
        <Grid size={{ xs: 12, lg: 3.5 }}>
          <DashboardCard
            title="Live Field Activity"
            subtitle="Store check-ins and client interactions"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/field-sales/visits')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} />
          </DashboardCard>
        </Grid>

        {/* Col 2: Field Reps Leaderboard (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Field Team Leaderboard"
            subtitle="Top executing sales personnel"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/field-sales/visits')}
              >
                Scorecard
              </Typography>
            }
          >
            <DashboardEntityList items={repList} onItemClick={() => navigate('/ca/field-sales/visits')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Action Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Route Execution Progress"
            subtitle="Active beat plans and route outlet completion"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Route Name', 'Status', 'Coverage', 'Assignee']}
                rows={progressRows}
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

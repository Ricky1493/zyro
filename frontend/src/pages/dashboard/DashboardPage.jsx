import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, Typography, CircularProgress, Button, Stack, Chip, alpha, useTheme
} from '@mui/material';
import {
  Business, Person, ShoppingBag, Leaderboard,
  TrendingUp, Add, CheckCircle, AccessTime, Groups, Schedule
} from '@mui/icons-material';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer
} from 'recharts';

import {
  DashboardCard, DashboardKpiCard, DashboardHeader,
  DashboardActivityTimeline, DashboardEntityList, DashboardProgressTable
} from '../../components/dashboard';

import { fetchDashboardStats, fetchDashboardCharts } from '../../redux/slices/dashboardSlice';
import { fetchCompanies } from '../../redux/slices/companySlice';

export default function DashboardPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { stats, charts, loading: dashboardLoading } = useSelector((s) => s.dashboard);
  const { items: companies, loading: companiesLoading } = useSelector((s) => s.company);

  const [dateFilter, setDateFilter] = useState('month');

  // Dynamic Theme Colors
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary?.main || '#0ea5e9';
  const successColor = theme.palette.success?.main || '#10b981';
  const warningColor = theme.palette.warning?.main || '#f59e0b';
  const infoColor = theme.palette.info?.main || '#6366f1';

  const chartPalette = useMemo(() => [
    primaryColor,
    secondaryColor,
    warningColor,
    successColor,
    '#ec4899',
    '#8b5cf6',
  ], [primaryColor, secondaryColor, warningColor, successColor]);

  useEffect(() => {
    dispatch(fetchDashboardStats());
    dispatch(fetchDashboardCharts());
    dispatch(fetchCompanies({ page: 1, pageSize: 10 }));
  }, [dispatch]);

  const handleRefresh = () => {
    dispatch(fetchDashboardStats());
    dispatch(fetchDashboardCharts());
    dispatch(fetchCompanies({ page: 1, pageSize: 10 }));
  };

  // Performance Growth Data for Area Chart
  const growthData = useMemo(() => {
    if (charts?.companyGrowth && charts.companyGrowth.length > 0) {
      return charts.companyGrowth.map(item => ({
        name: item.label,
        value: item.value,
        benchmark: Math.round(item.value * 0.7) + 1,
      }));
    }
    return [
      { name: 'Jan', value: 8, benchmark: 5 },
      { name: 'Feb', value: 14, benchmark: 9 },
      { name: 'Mar', value: 21, benchmark: 15 },
      { name: 'Apr', value: 29, benchmark: 21 },
      { name: 'May', value: 38, benchmark: 28 },
      { name: 'Jun', value: 46, benchmark: 34 },
    ];
  }, [charts?.companyGrowth]);

  // Monthly Leads for Bar Chart
  const monthlyLeadsData = useMemo(() => {
    if (charts?.monthlyLeads && charts.monthlyLeads.length > 0) {
      return charts.monthlyLeads.slice(-7).map(item => ({
        label: item.label,
        leads: item.value,
      }));
    }
    return [
      { label: 'Nov', leads: 42 },
      { label: 'Dec', leads: 58 },
      { label: 'Jan', leads: 64 },
      { label: 'Feb', leads: 79 },
      { label: 'Mar', leads: 91 },
      { label: 'Apr', leads: 108 },
    ];
  }, [charts?.monthlyLeads]);

  // Plan Distribution Data
  const planData = useMemo(() => {
    return [
      { name: 'Enterprise', value: 45, color: primaryColor },
      { name: 'Professional', value: 35, color: secondaryColor },
      { name: 'Starter', value: 20, color: warningColor },
    ];
  }, [primaryColor, secondaryColor, warningColor]);

  // Module Adoption Stepped Bar Data
  const moduleAdoptionData = useMemo(() => {
    const total = stats?.totalCompanies || 12;
    return [
      { stage: 'CRM', count: Math.round(total * 0.95), color: primaryColor },
      { stage: 'Visits', count: Math.round(total * 0.75), color: '#ec4899' },
      { stage: 'Orders', count: Math.round(total * 0.60), color: secondaryColor },
      { stage: 'CMS', count: Math.round(total * 0.45), color: warningColor },
    ];
  }, [stats?.totalCompanies, primaryColor, secondaryColor, warningColor]);

  // Platform Health Ring Data
  const healthRate = 99.8;
  const healthRingData = [
    { name: 'Uptime', value: 99.8, color: successColor },
    { name: 'Maintenance', value: 0.2, color: '#e2e8f0' },
  ];

  // Recent Platform Activity Data
  const recentActivities = [
    { id: 1, title: 'Gabriel India renewed Enterprise tier', subtitle: 'Annual Subscription Active', time: '1 hour ago', color: successColor },
    { id: 2, title: 'New Tenant ABC Retail onboarded', subtitle: 'Subscribed to CRM & Visits', time: '3 hours ago', color: primaryColor },
    { id: 3, title: 'Hierarchy updated for Gupta Motors', subtitle: 'Territory scope changed', time: '5 hours ago', color: warningColor },
    { id: 4, title: 'Super Admin login from new session', subtitle: 'IP: 103.24.52.12', time: '7 hours ago', color: infoColor },
  ];

  // Tenant Companies (Entity List)
  const tenantCompanyList = useMemo(() => {
    if (companies && companies.length > 0) {
      return companies.slice(0, 4).map(c => ({
        id: c.id,
        name: c.companyName,
        subtitle: `${c.companyCode || 'ZYRO'} · ${c.primaryEmail || 'Active Tenant'}`,
        status: c.isActive ? 'Active' : 'Suspended',
        statusColor: c.isActive ? successColor : '#ef4444',
      }));
    }
    return [
      { id: 1, name: 'Gabriel India Ltd.', subtitle: 'ZYRODEMO · gabriel@zyro.in', status: 'Active', statusColor: successColor },
      { id: 2, name: 'Gupta Motors Pvt Ltd.', subtitle: 'GUPTA · contact@gupta.com', status: 'Active', statusColor: successColor },
      { id: 3, name: 'ABC Auto Components', subtitle: 'ABCAUTO · support@abc.in', status: 'Active', statusColor: successColor },
      { id: 4, name: 'Metro Spares Distribution', subtitle: 'METRO · info@metrospares.in', status: 'Trial', statusColor: warningColor },
    ];
  }, [companies, successColor, warningColor]);

  // Subscription Progress Rows
  const progressRows = useMemo(() => {
    if (companies && companies.length > 0) {
      return companies.slice(0, 4).map(c => ({
        id: c.id,
        name: c.companyName,
        subtitle: `Code: ${c.companyCode || 'ZYRO'}`,
        status: c.isActive ? 'Active' : 'Pending',
        statusColor: c.isActive ? successColor : warningColor,
        progress: c.isActive ? 95 : 40,
        progressColor: primaryColor,
        assigned: 'Enterprise',
      }));
    }
    return [
      { id: 1, name: 'Gabriel India Ltd.', subtitle: 'Code: ZYRODEMO', status: 'Active', statusColor: successColor, progress: 92, progressColor: primaryColor, assigned: 'Enterprise' },
      { id: 2, name: 'Gupta Motors Pvt Ltd.', subtitle: 'Code: GUPTA', status: 'Active', statusColor: successColor, progress: 75, progressColor: secondaryColor, assigned: 'Pro' },
      { id: 3, name: 'ABC Auto Components', subtitle: 'Code: ABCAUTO', status: 'Active', statusColor: successColor, progress: 60, progressColor: '#ec4899', assigned: 'Enterprise' },
      { id: 4, name: 'Metro Spares Hub', subtitle: 'Code: METRO', status: 'Renewal', statusColor: warningColor, progress: 25, progressColor: warningColor, assigned: 'Starter' },
    ];
  }, [companies, successColor, warningColor, primaryColor, secondaryColor]);

  if (dashboardLoading && !stats) {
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
        title="Super Admin Overview"
        subtitle="Multi-tenant cloud infrastructure, platform growth telemetry, and workspace health"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={handleRefresh}
        refreshing={dashboardLoading}
        extraActions={
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/companies/new')}
            sx={{
              borderRadius: 20,
              textTransform: 'none',
              fontWeight: 700,
              px: 2.2,
              bgcolor: primaryColor,
              '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
            }}
          >
            Add Company
          </Button>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Platform Growth (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Platform Growth Trajectory"
            subtitle="Tenant company onboarding over time"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="saPrimaryArea" x1="0" y1="0" x2="0" y2="1">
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
                    name="Companies"
                    stroke={primaryColor}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#saPrimaryArea)"
                    dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                    activeDot={{ r: 5 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="benchmark"
                    name="Target Growth"
                    stroke={secondaryColor}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Activity Metrics (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Cross-Tenant Lead Metrics"
            subtitle="Monthly new leads across active tenants"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyLeadsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                  <Bar dataKey="leads" name="Leads" radius={[4, 4, 0, 0]}>
                    {monthlyLeadsData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={chartPalette[index % chartPalette.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: 2x2 KPI Stat Cards Grid */}
        <Grid size={{ xs: 12, sm: 6, lg: 3.5 }}>
          <Grid container spacing={1.5} sx={{ height: '100%' }}>
            <Grid size={6}>
              <DashboardKpiCard
                title="Companies"
                value={stats?.totalCompanies || 0}
                icon={<Business />}
                trend="+12%"
                color={primaryColor}
                onClick={() => navigate('/companies')}
              />
            </Grid>
            <Grid size={6}>
              <DashboardKpiCard
                title="Active Users"
                value="1,240"
                icon={<Person />}
                trend="+10.1%"
                color={secondaryColor}
              />
            </Grid>
            <Grid size={6}>
              <DashboardKpiCard
                title="Total Orders"
                value={stats?.totalOrders || 0}
                icon={<ShoppingBag />}
                trend="+5.2%"
                color={warningColor}
              />
            </Grid>
            <Grid size={6}>
              <DashboardKpiCard
                title="Total Leads"
                value={stats?.totalLeads || 0}
                icon={<Leaderboard />}
                trend="+8.4%"
                color={successColor}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Subscription Tier Distribution */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Subscription Plan Distribution"
            subtitle="Tenant tiers and contract types"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={planData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {planData.map((entry, index) => (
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
                  {planData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.value}%
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Module Adoption Velocity */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Tenant Module Adoption"
            subtitle="Companies utilizing platform capabilities"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleAdoptionData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="stage" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                  <Bar dataKey="count" name="Tenants" radius={[6, 6, 0, 0]}>
                    {moduleAdoptionData.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Cloud SLA Ring & Navigation */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Platform SLA & Health"
            subtitle="Multi-tenant cloud cluster telemetry"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={healthRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={2}
                    >
                      {healthRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  SYSTEM AVAILABILITY
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {healthRate}% Uptime
                </Typography>
                <Typography variant="caption" sx={{ color: successColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● All Microservices Healthy
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="Companies"
                size="small"
                onClick={() => navigate('/companies')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Subscriptions"
                size="small"
                onClick={() => navigate('/subscriptions')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Hierarchy"
                size="small"
                onClick={() => navigate('/hierarchy')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Reports"
                size="small"
                onClick={() => navigate('/reports')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(successColor, 0.08), color: successColor }}
              />
            </Stack>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* ── ROW 3: RECENT ACTIVITY + TEAM MEMBER LIST + PROGRESS TABLE ── */}
      <Grid container spacing={2.5} sx={{ width: '100%' }}>
        {/* Col 1: Platform Audit Stream */}
        <Grid size={{ xs: 12, lg: 3.5 }}>
          <DashboardCard
            title="Platform Audit Log"
            subtitle="Tenant operations and security events"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/reports')}
              >
                Audit log
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} />
          </DashboardCard>
        </Grid>

        {/* Col 2: Top Tenant Workspaces (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Tenant Companies"
            subtitle="Active enterprise and corporate accounts"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/companies')}
              >
                Manage all
              </Typography>
            }
          >
            <DashboardEntityList items={tenantCompanyList} onItemClick={(c) => navigate(`/companies/${c.id}`)} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Subscription Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Subscription & Renewals"
            subtitle="Tenant license terms and active tiers"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Company', 'Status', 'Term', 'Plan']}
                rows={progressRows}
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Box, Typography, Grid, CircularProgress, Button, Stack, Chip, alpha, useTheme } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { fetchDashboardMetrics } from '../../redux/slices/crmSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
  Group, TrendingUp, AccessTime, CheckCircle, Add,
  AssignmentTurnedIn, Phone, Mail, Cancel, ContactMail
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import LeadModal from './LeadModal';
import { crmService } from '../../services/crmServices';

import {
  DashboardCard, DashboardKpiCard, DashboardHeader,
  DashboardActivityTimeline, DashboardEntityList, DashboardProgressTable
} from '../../components/dashboard';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';

export default function CrmDashboard() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { metrics, metricsLoading } = useSelector(s => s.crm);
  const { items: employees } = useSelector(s => s.employees);

  const [dateFilter, setDateFilter] = useState('month');
  const [modalOpen, setModalOpen] = useState(false);
  const [periodLeads, setPeriodLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);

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

  // Load period leads reactively whenever dateFilter or company changes
  const loadPeriodLeads = useCallback(async () => {
    if (!user?.companyId) return;
    setLoadingLeads(true);
    try {
      const range = getDateRange(dateFilter);
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;

      const res = await crmService.getAllLeads(user.companyId, {
        fromDate: range.fromDate,
        toDate: range.toDate,
        assignedEmployeeId: actualEmployeeId,
        page: 1,
        pageSize: 500,
      });

      if (res?.data?.data?.items) {
        const rawItems = res.data.data.items;
        // Strictly filter items on client by selected date range
        const items = filterItemsByRange(rawItems, 'createdAt', range);
        setPeriodLeads(items);

        // Upcoming follow-ups for the active filter window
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
      console.error('Error fetching period leads:', err);
      setPeriodLeads([]);
      setUpcomingFollowUps([]);
    } finally {
      setLoadingLeads(false);
    }
  }, [user, dateFilter]);

  useEffect(() => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));
      dispatch(fetchEmployees({ companyId: user.companyId, params: { page: 1, pageSize: 100 } }));
    }
  }, [dispatch, user]);

  useEffect(() => {
    loadPeriodLeads();
  }, [loadPeriodLeads]);

  const handleRefresh = () => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : 0;
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));
      loadPeriodLeads();
    }
  };

  // ── DYNAMIC PERIOD KPIS ──
  const totalLeads = periodLeads.length;
  const newLeads = useMemo(() => {
    return periodLeads.filter(l => (l.status || '').toLowerCase() === 'new').length;
  }, [periodLeads]);

  const convertedLeads = useMemo(() => {
    return periodLeads.filter(l => (l.status || '').toLowerCase() === 'converted' || (l.status || '').toLowerCase() === 'won').length;
  }, [periodLeads]);

  const conversionRate = totalLeads > 0 
    ? Math.round((convertedLeads / totalLeads) * 100) + '%' 
    : '0%';

  // ── DYNAMIC TREND AREA CHART ──
  const trendData = useMemo(() => {
    if (periodLeads.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, leads: 0, converted: 0 }));
    }
    const leadBuckets = generateTimeBuckets(dateFilter, periodLeads, item => item.createdAt);
    const convBuckets = generateTimeBuckets(
      dateFilter,
      periodLeads.filter(l => (l.status || '').toLowerCase() === 'converted' || (l.status || '').toLowerCase() === 'won'),
      item => item.updatedAt || item.createdAt
    );

    return leadBuckets.map((b, idx) => ({
      name: b.name,
      leads: b.count,
      converted: convBuckets[idx] ? convBuckets[idx].count : 0,
    }));
  }, [dateFilter, periodLeads]);

  // ── DYNAMIC PIPELINE BAR DATA ──
  const pipelineBarData = useMemo(() => {
    if (periodLeads.length === 0) return [];
    const stageMap = {};
    periodLeads.forEach(l => {
      const stage = l.status || 'New';
      stageMap[stage] = (stageMap[stage] || 0) + 1;
    });
    return Object.entries(stageMap).map(([label, leads]) => ({ label, leads }));
  }, [periodLeads]);

  // ── DYNAMIC SOURCE DISTRIBUTION PIE DATA ──
  const sourceData = useMemo(() => {
    if (periodLeads.length === 0) {
      return [{ name: 'No Leads In Period', value: 1, color: '#e2e8f0' }];
    }
    const srcMap = {};
    periodLeads.forEach(l => {
      const src = l.source || 'Direct';
      srcMap[src] = (srcMap[src] || 0) + 1;
    });
    return Object.entries(srcMap).map(([name, value], idx) => ({
      name,
      value,
      color: chartPalette[idx % chartPalette.length],
    }));
  }, [periodLeads, chartPalette]);

  // Win Ratio Ring
  const winRateNum = parseInt(conversionRate) || 0;
  const winRingData = [
    { name: 'Won', value: winRateNum, color: totalLeads > 0 ? successColor : '#e2e8f0' },
    { name: 'Open', value: Math.max(0, 100 - winRateNum), color: '#e2e8f0' },
  ];

  // Recent Activities
  const recentActivities = useMemo(() => {
    if (periodLeads.length > 0) {
      return periodLeads.slice(0, 4).map((item, idx) => ({
        id: item.id || idx,
        title: `Lead: ${item.leadName}`,
        subtitle: `${item.companyName || 'Lead'} · ${item.status || 'Active'}`,
        time: item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: idx % 2 === 0 ? primaryColor : secondaryColor,
      }));
    }
    return [];
  }, [periodLeads, primaryColor, secondaryColor]);

  // Sales Reps Entity List
  const repList = useMemo(() => {
    if (employees && employees.length > 0) {
      return employees.slice(0, 4).map(emp => ({
        id: emp.id,
        name: emp.fullName || emp.name,
        subtitle: `${emp.roleName || 'Sales Rep'} · ${emp.department || 'CRM'}`,
        status: 'Active',
        statusColor: successColor,
      }));
    }
    if (user?.fullName) {
      return [
        { id: user.id || 1, name: user.fullName, subtitle: user.roleName || 'Administrator', status: 'Online', statusColor: successColor },
      ];
    }
    return [];
  }, [employees, user, successColor]);

  // Deals Progress Table
  const progressRows = useMemo(() => {
    if (periodLeads.length > 0) {
      return periodLeads.slice(0, 4).map((lead, idx) => ({
        id: lead.id || idx,
        name: lead.leadName,
        subtitle: lead.companyName || 'Sales Deal',
        status: lead.status || 'Active',
        statusColor: (lead.status === 'Convert to Deal' || lead.status === 'Converted') ? successColor : (lead.status === 'Lost' ? '#ef4444' : warningColor),
        progress: (lead.status === 'Convert to Deal' || lead.status === 'Converted') ? 100 : (lead.status === 'Negotiation' ? 80 : (lead.status === 'Qualified' ? 50 : 25)),
        progressColor: primaryColor,
        assigned: lead.assignedEmployeeName || 'Assigned',
      }));
    }
    return [];
  }, [periodLeads, successColor, warningColor, primaryColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="CRM & Pipeline Overview"
        subtitle="Lead acquisition trajectory, conversion funnel, and follow-up SLAs"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={handleRefresh}
        refreshing={metricsLoading || loadingLeads}
        extraActions={
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/ca/crm/leads/new')}
            sx={{
              borderRadius: 1,
              textTransform: 'none',
              fontWeight: 700,
              px: 2.2,
              bgcolor: primaryColor,
              '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
            }}
          >
            Add New Lead
          </Button>
        }
      />

      <LeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          loadPeriodLeads();
          setModalOpen(false);
        }}
        employees={employees}
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Performance Trends (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Lead Acquisition Trends"
            subtitle={`Lead generation & converted volume (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.leads === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No leads acquired in the selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="crmPrimaryArea" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="leads"
                      name="Total Leads"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#crmPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="converted"
                      name="Converted"
                      stroke={successColor}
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

        {/* Col 2: Pipeline Stage Metrics (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Pipeline Stage Metrics"
            subtitle={`Lead distribution by status stage (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {pipelineBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No pipeline stages recorded for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="leads" name="Leads" radius={[4, 4, 0, 0]}>
                      {pipelineBarData.map((_, index) => (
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
                title="Total Leads"
                value={totalLeads}
                icon={<Group />}
                trend={totalLeads > 0 ? "Active" : "0"}
                color={primaryColor}
                onClick={() => navigate('/ca/crm/leads')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="New Leads"
                value={newLeads}
                icon={<TrendingUp />}
                trend={newLeads > 0 ? "Fresh" : "0"}
                color={secondaryColor}
                onClick={() => navigate('/ca/crm/leads')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Convert to Deal"
                value={convertedLeads}
                icon={<AssignmentTurnedIn />}
                trend={conversionRate}
                trendLabel="Rate:"
                color={successColor}
                onClick={() => navigate('/ca/crm/leads')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Follow-ups"
                value={upcomingFollowUps.length}
                icon={<AccessTime />}
                trend={upcomingFollowUps.length > 0 ? "Due" : "None"}
                trendLabel="Status:"
                color={warningColor}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Lead Sources (Donut Chart) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Lead Sources Distribution"
            subtitle="Channels driving client inquiries"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {sourceData.map((entry, index) => (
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
                  {sourceData.map((d, i) => (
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

        {/* Col 2: Conversion Velocity / Funnel */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Conversion Velocity"
            subtitle="Progression across qualification gates"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {pipelineBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No conversion stages for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineBarData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="leads" name="Active" radius={[6, 6, 0, 0]}>
                      {pipelineBarData.map((_, index) => (
                        <Cell key={`bar-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Win Ratio Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Win Ratio & Acceleration"
            subtitle="Lead-to-customer conversion efficiency"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={winRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={2}
                    >
                      {winRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  CONVERSION RATE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {conversionRate} Won
                </Typography>
                <Typography variant="caption" sx={{ color: totalLeads > 0 ? successColor : '#94a3b8', fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● {totalLeads > 0 ? 'Healthy Funnel' : 'No Period Activity'}
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="All Leads"
                size="small"
                onClick={() => navigate('/ca/crm/leads')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Follow-ups"
                size="small"
                onClick={() => navigate('/ca/crm/leads')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Reports"
                size="small"
                onClick={() => navigate('/ca/crm/reports')}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Add Lead"
                size="small"
                onClick={() => setModalOpen(true)}
                sx={{ borderRadius: 1, fontWeight: 600, bgcolor: alpha(successColor, 0.08), color: successColor }}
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
            title="Interaction Stream"
            subtitle="Scheduled follow-ups and client touches"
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

        {/* Col 2: Sales Representatives (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Sales Representatives"
            subtitle="Account owners and lead handlers"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/employees')}
              >
                Team
              </Typography>
            }
          >
            <DashboardEntityList items={repList} onItemClick={() => navigate('/ca/employees')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: High Priority Deals Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Key Deals & Follow-ups"
            subtitle="High-probability opportunity milestones"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Deal Name', 'Stage', 'Probability', 'Owner']}
                rows={progressRows}
                emptyText="No deals recorded for the selected period."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* ── ROW 4: BASALT-INSPIRED CONVERSION FUNNEL & DROP-OFF ANALYSIS ── */}
      <Grid container spacing={2.5} sx={{ mt: 0.5, width: '100%' }}>
        <Grid size={{ xs: 12 }}>
          <DashboardCard
            title="CRM Conversion Funnel"
            subtitle={`Step-by-step velocity from Lead Capture to Won (${dateFilter.toUpperCase()})`}
            action={
              <Button size="small" variant="outlined" onClick={() => navigate('/ca/crm/reports')} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Full Analytics
              </Button>
            }
          >
            {(() => {
              const total = Math.max(totalLeads, 1);
              const contactedCount = periodLeads.filter(l => ['Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Convert to Deal', 'Converted', 'Won'].includes(l.status)).length;
              const qualifiedCount = periodLeads.filter(l => ['Interested', 'Follow-Up', 'Quotation Sent', 'Convert to Deal', 'Converted', 'Won'].includes(l.status)).length;
              const quotedCount = periodLeads.filter(l => ['Quotation Sent', 'Convert to Deal', 'Converted', 'Won'].includes(l.status)).length;
              const wonCount = convertedLeads;

              const funnelSteps = [
                { label: '1. Leads Captured', count: totalLeads, pct: 100, color: primaryColor },
                { label: '2. Contacted', count: contactedCount, pct: Math.round((contactedCount / total) * 100), color: secondaryColor },
                { label: '3. Qualified / Follow-Up', count: qualifiedCount, pct: Math.round((qualifiedCount / total) * 100), color: infoColor },
                { label: '4. Quotation Sent', count: quotedCount, pct: Math.round((quotedCount / total) * 100), color: warningColor },
                { label: '5. Convert to Deal / Won', count: wonCount, pct: Math.round((wonCount / total) * 100), color: successColor }
              ];

              return (
                <Grid container spacing={2} alignItems="center">
                  {funnelSteps.map((step, i) => (
                    <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={step.label}>
                      <Box sx={{ p: 1.75, borderRadius: 1.5, border: '1px solid', borderColor: alpha(step.color, 0.25), bgcolor: alpha(step.color, 0.04) }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                          {step.label}
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                          <Typography variant="h5" fontWeight={800} sx={{ color: step.color }}>
                            {step.count}
                          </Typography>
                          <Chip size="small" label={`${step.pct}%`} sx={{ height: 20, fontSize: '0.7rem', fontWeight: 800, bgcolor: alpha(step.color, 0.14), color: step.color }} />
                        </Box>
                        <Box sx={{ width: '100%', height: 6, borderRadius: 3, bgcolor: alpha(step.color, 0.15), overflow: 'hidden' }}>
                          <Box sx={{ width: `${Math.min(100, step.pct)}%`, height: '100%', bgcolor: step.color, borderRadius: 3 }} />
                        </Box>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              );
            })()}
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

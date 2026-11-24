import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, CircularProgress, Button, Stack, Chip, alpha, useTheme
} from '@mui/material';
import {
  Business, Contacts, TrendingUp, AccountBalance,
  Receipt, Add, Storefront, LocalShipping, CheckCircle, WarningAmber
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

import { commerceService } from '../../services/commerceServices';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';

export default function NetworkDashboardPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const [dashboardData, setDashboardData] = useState(null);
  const [dealersList, setDealersList] = useState([]);
  const [customersList, setCustomersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('month');

  // Dynamic Theme Colors
  const primaryColor = theme.palette.primary.main;
  const secondaryColor = theme.palette.secondary?.main || '#0ea5e9';
  const successColor = theme.palette.success?.main || '#10b981';
  const warningColor = theme.palette.warning?.main || '#f59e0b';
  const infoColor = theme.palette.info?.main || '#6366f1';
  const dangerColor = '#ef4444';

  const chartPalette = useMemo(() => [
    primaryColor,
    secondaryColor,
    warningColor,
    successColor,
    '#ec4899',
    '#8b5cf6',
  ], [primaryColor, secondaryColor, warningColor, successColor]);

  const loadData = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const [dashRes, dealersRes, custRes] = await Promise.allSettled([
        commerceService.getCustomerDealerDashboard(companyId),
        commerceService.getDealers(companyId, { page: 1, pageSize: 300 }),
        commerceService.getCustomers(companyId, { page: 1, pageSize: 300 }),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.data?.data) {
        setDashboardData(dashRes.value.data.data);
      }

      if (dealersRes.status === 'fulfilled' && dealersRes.value?.data?.data?.items) {
        setDealersList(dealersRes.value.data.data.items);
      } else if (Array.isArray(dealersRes.value?.data?.data)) {
        setDealersList(dealersRes.value.data.data);
      } else {
        setDealersList([]);
      }

      if (custRes.status === 'fulfilled' && custRes.value?.data?.data?.items) {
        setCustomersList(custRes.value.data.data.items);
      } else if (Array.isArray(custRes.value?.data?.data)) {
        setCustomersList(custRes.value.data.data);
      } else {
        setCustomersList([]);
      }
    } catch (err) {
      console.error('Failed to load network dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const range = useMemo(() => getDateRange(dateFilter), [dateFilter]);

  const periodDealers = useMemo(() => {
    return filterItemsByRange(dealersList, 'createdAt', range);
  }, [dealersList, range]);

  const periodCustomers = useMemo(() => {
    return filterItemsByRange(customersList, 'createdAt', range);
  }, [customersList, range]);

  const metrics = dashboardData?.Metrics || dashboardData?.metrics || {};
  const topDealers = dashboardData?.TopDealers || dashboardData?.topDealers || [];

  // Truly dynamic counts with zero-state handling
  const totalDealers = periodDealers.length;
  const totalCustomers = periodCustomers.length;
  const totalOutstanding = metrics.totalOutstanding || metrics.TotalOutstanding || 0;
  const totalCreditLimit = metrics.totalCreditLimit || metrics.TotalCreditLimit || 0;

  // ── DYNAMIC B2B NETWORK GROWTH AREA CHART ──
  const trendData = useMemo(() => {
    const combined = [...periodDealers, ...periodCustomers];
    if (combined.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, dealers: 0, customers: 0 }));
    }
    const dealerBuckets = generateTimeBuckets(dateFilter, periodDealers, 'createdAt');
    const customerBuckets = generateTimeBuckets(dateFilter, periodCustomers, 'createdAt');

    return dealerBuckets.map((b, idx) => ({
      name: b.name,
      dealers: b.count,
      customers: customerBuckets[idx] ? customerBuckets[idx].count : 0,
    }));
  }, [dateFilter, periodDealers, periodCustomers]);

  // Bar Chart: Top Dealers by Outstanding
  const dealerBarData = useMemo(() => {
    if (topDealers && topDealers.length > 0) {
      return topDealers.slice(0, 6).map(d => ({
        label: d.dealerName?.length > 12 ? d.dealerName.substring(0, 12) + '…' : (d.dealerName || 'Dealer'),
        outstanding: Number(d.outstandingBalance) || 0,
      }));
    }
    return [];
  }, [topDealers]);

  // Donut: Network Composition
  const networkDistribution = useMemo(() => {
    const list = [];
    if (totalDealers > 0) list.push({ name: 'Authorized Dealers', value: totalDealers, color: primaryColor });
    if (totalCustomers > 0) list.push({ name: 'Direct B2B Customers', value: totalCustomers, color: secondaryColor });
    if (list.length === 0) list.push({ name: 'No Network Accounts In Period', value: 1, color: '#e2e8f0' });
    return list;
  }, [totalDealers, totalCustomers, primaryColor, secondaryColor]);

  // Credit SLA Ring
  const creditHealthRate = totalCreditLimit > 0 ? Math.max(0, 100 - Math.round((totalOutstanding / totalCreditLimit) * 100)) : 0;
  const healthRingData = [
    { name: 'Healthy Credit', value: creditHealthRate, color: totalCreditLimit > 0 ? successColor : '#e2e8f0' },
    { name: 'Utilized Exposure', value: Math.max(0, 100 - creditHealthRate), color: '#e2e8f0' },
  ];

  // Recent Network Activity Timeline
  const recentActivities = useMemo(() => {
    if (periodDealers.length > 0) {
      return periodDealers.slice(0, 4).map((d, idx) => ({
        id: d.id || idx,
        title: `Dealer Onboarded: ${d.name || d.dealerName}`,
        subtitle: `${d.city || 'Regional'} · Code: ${d.dealerCode || d.code || 'DLR'}`,
        time: d.createdAt ? new Date(d.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: idx % 2 === 0 ? primaryColor : secondaryColor,
      }));
    }
    if (periodCustomers.length > 0) {
      return periodCustomers.slice(0, 4).map((c, idx) => ({
        id: c.id || idx,
        title: `Client Onboarded: ${c.name || c.companyName}`,
        subtitle: `${c.city || 'Direct'} · Phone: ${c.phone || 'N/A'}`,
        time: c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: successColor,
      }));
    }
    return [];
  }, [periodDealers, periodCustomers, primaryColor, secondaryColor, successColor]);

  // Top Dealers Entity List
  const topDealersEntityList = useMemo(() => {
    if (topDealers && topDealers.length > 0) {
      return topDealers.slice(0, 4).map((d, idx) => ({
        id: d.id || idx + 1,
        name: d.dealerName || 'Authorized Dealer',
        subtitle: `${d.city || 'Regional'} · Code: ${d.dealerCode || 'DLR'}`,
        status: `₹${(d.outstandingBalance || 0).toLocaleString('en-IN')}`,
        statusColor: primaryColor,
      }));
    }
    return [];
  }, [topDealers, primaryColor]);

  // Dealer Credit Exposure Progress Table Rows
  const progressRows = useMemo(() => {
    if (topDealers && topDealers.length > 0) {
      return topDealers.slice(0, 4).map((d, idx) => {
        const limit = Number(d.creditLimit) || 1;
        const out = Number(d.outstandingBalance) || 0;
        const pct = Math.min(100, Math.round((out / limit) * 100));
        return {
          id: d.id || idx + 1,
          name: d.dealerName || 'Authorized Dealer',
          subtitle: `Credit Limit: ₹${Number(d.creditLimit || 0).toLocaleString('en-IN')}`,
          status: pct > 80 ? 'High' : (pct > 50 ? 'Moderate' : 'Safe'),
          statusColor: pct > 80 ? '#ef4444' : (pct > 50 ? warningColor : successColor),
          progress: pct,
          progressColor: pct > 80 ? '#ef4444' : (pct > 50 ? warningColor : successColor),
          assigned: `₹${out.toLocaleString('en-IN')}`,
        };
      });
    }
    return [];
  }, [topDealers, successColor, warningColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="B2B Network & Dealer Overview"
        subtitle="Dealer accounts, wholesale customer network, credit limits, and outstanding ledger tracking"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={loadData}
        refreshing={loading}
        extraActions={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button
              variant="outlined"
              startIcon={<Contacts />}
              onClick={() => navigate('/ca/commerce/customers/new')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 600,
                borderColor: alpha(primaryColor, 0.4),
                color: primaryColor,
              }}
            >
              Add Customer
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/commerce/dealers/new')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
                bgcolor: primaryColor,
                '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
              }}
            >
              Add Dealer
            </Button>
          </Stack>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: B2B Network Growth Trajectory (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="B2B Network Expansion"
            subtitle={`Dealer and client additions (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.dealers === 0 && d.customers === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No account onboarding in selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dealerPrimaryArea" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="dealers"
                      name="Dealers"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#dealerPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="customers"
                      name="Customers"
                      stroke={secondaryColor}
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

        {/* Col 2: Dealer Outstanding Receivables (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Dealer Ledger Balances"
            subtitle="Outstanding receivable dues by key dealer"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {dealerBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No dealer outstanding balances recorded</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dealerBarData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="outstanding" name="Outstanding (₹)" radius={[4, 4, 0, 0]}>
                      {dealerBarData.map((_, index) => (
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
                title="Dealers"
                value={totalDealers}
                icon={<Business />}
                trend={totalDealers > 0 ? "Active" : "0"}
                color={primaryColor}
                onClick={() => navigate('/ca/commerce/dealers')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="B2B Clients"
                value={totalCustomers}
                icon={<Contacts />}
                trend={totalCustomers > 0 ? "Active" : "0"}
                color={secondaryColor}
                onClick={() => navigate('/ca/commerce/customers')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Outstanding"
                value={`₹${(totalOutstanding || 0).toLocaleString('en-IN')}`}
                icon={<AccountBalance />}
                trend={totalOutstanding > 0 ? "Receivables" : "₹0"}
                trendLabel="Ledger:"
                color={warningColor}
                onClick={() => navigate('/ca/commerce/dealers/outstanding')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Credit Limit"
                value={`₹${(totalCreditLimit || 0).toLocaleString('en-IN')}`}
                icon={<Receipt />}
                trend={totalCreditLimit > 0 ? "Approved" : "₹0"}
                trendLabel="Limit:"
                color={successColor}
                onClick={() => navigate('/ca/commerce/dealers/credit')}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Network Composition (Donut Chart) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Network Composition"
            subtitle="Channel proportion between dealers and clients"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={networkDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {networkDistribution.map((entry, index) => (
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
                  {networkDistribution.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Network Accounts In Period' ? 0 : d.value}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Top Dealers Bar */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Credit Exposure Funnel"
            subtitle="Receivables by major dealer account"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {dealerBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No receivables recorded</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dealerBarData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="outstanding" name="Exposure" radius={[6, 6, 0, 0]}>
                      {dealerBarData.map((_, index) => (
                        <Cell key={`bar-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Credit SLA Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Credit Exposure & SLA"
            subtitle="Portfolio credit limit utilization"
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
                  HEALTHY CREDIT
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {creditHealthRate}% Buffer
                </Typography>
                <Typography variant="caption" sx={{ color: creditHealthRate > 50 ? successColor : dangerColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● {creditHealthRate > 50 ? 'Low Default Risk' : 'High Utilization'}
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="Dealers"
                size="small"
                onClick={() => navigate('/ca/commerce/dealers')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Customers"
                size="small"
                onClick={() => navigate('/ca/commerce/customers')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Outstanding"
                size="small"
                onClick={() => navigate('/ca/commerce/dealers/outstanding')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Credit Limit"
                size="small"
                onClick={() => navigate('/ca/commerce/dealers/credit')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(successColor, 0.08), color: successColor }}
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
            title="Recent Onboardings"
            subtitle="Newly verified dealers and registered buyers"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/commerce/dealers')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} emptyText="No network accounts onboarded in this period." />
          </DashboardCard>
        </Grid>

        {/* Col 2: Top Authorized Dealers (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Top Dealer Outlets"
            subtitle="Highest volume trade partners"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/commerce/dealers')}
              >
                Manage
              </Typography>
            }
          >
            <DashboardEntityList items={topDealersEntityList} emptyText="No dealer accounts registered." onItemClick={() => navigate('/ca/commerce/dealers')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Dealer Credit Exposure Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Credit Risk & Exposure Monitored"
            subtitle="Outstanding balances relative to approved credit caps"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Dealer Outlet', 'Risk State', 'Utilization', 'Outstanding']}
                rows={progressRows}
                emptyText="No credit risk accounts flagged for monitoring."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

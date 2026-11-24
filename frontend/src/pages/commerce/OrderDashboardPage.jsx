import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, CircularProgress, Button, Stack, Chip, alpha, useTheme
} from '@mui/material';
import {
  Assignment, LocalShipping, CheckCircle, TrendingUp,
  Receipt, ShoppingBag, Storefront, Add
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
import { getDateRange, filterItemsByRange } from '../../utils/dashboardDateUtils';

export default function OrderDashboardPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const [dateFilter, setDateFilter] = useState('month');
  const [periodOrders, setPeriodOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dashboardOverview, setDashboardOverview] = useState(null);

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

  // Fetch real order report for the selected date range
  const loadPeriodOrders = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const range = getDateRange(dateFilter);
      const [reportRes, dashRes] = await Promise.allSettled([
        commerceService.getOrderReport(companyId, { startDate: range.startDate, endDate: range.endDate }),
        commerceService.getOrderDashboard(companyId)
      ]);

      if (reportRes.status === 'fulfilled' && reportRes.value?.data?.data) {
        const raw = Array.isArray(reportRes.value.data.data) ? reportRes.value.data.data : [];
        setPeriodOrders(filterItemsByRange(raw, 'orderDate', range));
      } else {
        setPeriodOrders([]);
      }

      if (dashRes.status === 'fulfilled' && dashRes.value?.data?.data) {
        setDashboardOverview(dashRes.value.data.data);
      }
    } catch (err) {
      console.error('Failed to load orders for period:', err);
      setPeriodOrders([]);
    } finally {
      setLoading(false);
    }
  }, [companyId, dateFilter]);

  useEffect(() => {
    loadPeriodOrders();
  }, [loadPeriodOrders]);

  // ── DYNAMIC METRICS FROM REAL PERIOD ORDERS ──
  const totalOrders = periodOrders.length;
  const totalRevenue = useMemo(() => {
    return periodOrders.reduce((sum, ord) => sum + (Number(ord.netAmount) || Number(ord.totalAmount) || 0), 0);
  }, [periodOrders]);

  const dispatchedCount = useMemo(() => {
    return periodOrders.filter(o => o.orderStatus === 'Dispatched' || o.orderStatus === 'Partially Dispatched').length;
  }, [periodOrders]);

  const deliveredCount = useMemo(() => {
    return periodOrders.filter(o => o.orderStatus === 'Delivered').length;
  }, [periodOrders]);

  const fulfillmentRate = totalOrders > 0 ? Math.round((deliveredCount / totalOrders) * 100) : 0;

  // ── DYNAMIC REVENUE & SALES TRAJECTORY AREA CHART ──
  const trendData = useMemo(() => {
    if (dateFilter === 'today') {
      const slots = [
        { name: '08:00', startH: 0, endH: 8, revenue: 0, orders: 0 },
        { name: '11:00', startH: 8, endH: 11, revenue: 0, orders: 0 },
        { name: '14:00', startH: 11, endH: 14, revenue: 0, orders: 0 },
        { name: '17:00', startH: 14, endH: 17, revenue: 0, orders: 0 },
        { name: '20:00', startH: 17, endH: 20, revenue: 0, orders: 0 },
        { name: '23:59', startH: 20, endH: 24, revenue: 0, orders: 0 },
      ];
      periodOrders.forEach(o => {
        if (!o.orderDate) return;
        const h = new Date(o.orderDate).getHours();
        const amt = Number(o.netAmount) || Number(o.totalAmount) || 0;
        const slot = slots.find(s => h >= s.startH && h < s.endH) || slots[slots.length - 1];
        slot.revenue += amt;
        slot.orders += 1;
      });
      return slots.map(s => ({ name: s.name, revenue: s.revenue, orders: s.orders }));
    }

    if (dateFilter === 'week') {
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const map = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
      const orderCountMap = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
      periodOrders.forEach(o => {
        if (!o.orderDate) return;
        const day = dayNames[new Date(o.orderDate).getDay()];
        if (map[day] !== undefined) {
          map[day] += (Number(o.netAmount) || Number(o.totalAmount) || 0);
          orderCountMap[day] += 1;
        }
      });
      return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => ({
        name: d,
        revenue: map[d],
        orders: orderCountMap[d]
      }));
    }

    if (dateFilter === 'year') {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const revMap = {};
      const ordMap = {};
      monthNames.forEach(m => { revMap[m] = 0; ordMap[m] = 0; });
      periodOrders.forEach(o => {
        if (!o.orderDate) return;
        const m = monthNames[new Date(o.orderDate).getMonth()];
        if (revMap[m] !== undefined) {
          revMap[m] += (Number(o.netAmount) || Number(o.totalAmount) || 0);
          ordMap[m] += 1;
        }
      });
      return monthNames.map(m => ({ name: m, revenue: revMap[m], orders: ordMap[m] }));
    }

    // Default 'month'
    const weeks = [
      { name: 'Week 1', startD: 1, endD: 7, revenue: 0, orders: 0 },
      { name: 'Week 2', startD: 8, endD: 14, revenue: 0, orders: 0 },
      { name: 'Week 3', startD: 15, endD: 21, revenue: 0, orders: 0 },
      { name: 'Week 4', startD: 22, endD: 31, revenue: 0, orders: 0 },
    ];
    periodOrders.forEach(o => {
      if (!o.orderDate) return;
      const d = new Date(o.orderDate).getDate();
      const amt = Number(o.netAmount) || Number(o.totalAmount) || 0;
      const w = weeks.find(wk => d >= wk.startD && d <= wk.endD) || weeks[3];
      w.revenue += amt;
      w.orders += 1;
    });
    return weeks.map(w => ({ name: w.name, revenue: w.revenue, orders: w.orders }));
  }, [dateFilter, periodOrders]);

  // ── DYNAMIC ORDER VOLUME BAR CHART ──
  const dailyBarData = useMemo(() => {
    if (dateFilter === 'today') {
      const hours = ['09 AM', '11 AM', '01 PM', '03 PM', '05 PM', '07 PM', '09 PM'];
      const map = {};
      hours.forEach(h => { map[h] = 0; });
      periodOrders.forEach(o => {
        if (!o.orderDate) return;
        const h = new Date(o.orderDate).getHours();
        if (h <= 9) map['09 AM'] += 1;
        else if (h <= 11) map['11 AM'] += 1;
        else if (h <= 13) map['01 PM'] += 1;
        else if (h <= 15) map['03 PM'] += 1;
        else if (h <= 17) map['05 PM'] += 1;
        else if (h <= 19) map['07 PM'] += 1;
        else map['09 PM'] += 1;
      });
      return hours.map(h => ({ label: h, orders: map[h] }));
    }

    if (dateFilter === 'year') {
      const quarters = [
        { label: 'Q1 (Jan-Mar)', mStart: 0, mEnd: 2, orders: 0 },
        { label: 'Q2 (Apr-Jun)', mStart: 3, mEnd: 5, orders: 0 },
        { label: 'Q3 (Jul-Sep)', mStart: 6, mEnd: 8, orders: 0 },
        { label: 'Q4 (Oct-Dec)', mStart: 9, mEnd: 11, orders: 0 },
      ];
      periodOrders.forEach(o => {
        if (!o.orderDate) return;
        const m = new Date(o.orderDate).getMonth();
        const q = quarters.find(qtr => m >= qtr.mStart && m <= qtr.mEnd);
        if (q) q.orders += 1;
      });
      return quarters.map(q => ({ label: q.label, orders: q.orders }));
    }

    // 'week' and 'month'
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const map = {};
    days.forEach(d => { map[d] = 0; });
    periodOrders.forEach(o => {
      if (!o.orderDate) return;
      const d = dayNames[new Date(o.orderDate).getDay()];
      if (map[d] !== undefined) map[d] += 1;
    });
    return days.map(d => ({ label: d, orders: map[d] }));
  }, [dateFilter, periodOrders]);

  // ── DYNAMIC STATUS DISTRIBUTION DONUT ──
  const distributionData = useMemo(() => {
    if (periodOrders.length === 0) {
      return [{ name: 'No Orders', value: 1, color: '#e2e8f0' }];
    }
    const counts = {};
    periodOrders.forEach(o => {
      const st = o.orderStatus || 'Pending';
      counts[st] = (counts[st] || 0) + 1;
    });
    return Object.keys(counts).map((st, idx) => ({
      name: st,
      value: counts[st],
      color: chartPalette[idx % chartPalette.length]
    }));
  }, [periodOrders, chartPalette]);

  // ── DYNAMIC FULFILLMENT FUNNEL BAR DATA ──
  const funnelData = useMemo(() => {
    if (periodOrders.length === 0) {
      return [
        { stage: 'Placed', count: 0, color: primaryColor },
        { stage: 'Approved', count: 0, color: secondaryColor },
        { stage: 'Dispatched', count: 0, color: warningColor },
        { stage: 'Delivered', count: 0, color: successColor },
      ];
    }
    const placed = periodOrders.length;
    const approved = periodOrders.filter(o => o.orderStatus !== 'Pending' && o.orderStatus !== 'Cancelled').length;
    return [
      { stage: 'Placed', count: placed, color: primaryColor },
      { stage: 'Approved', count: approved, color: secondaryColor },
      { stage: 'Dispatched', count: dispatchedCount, color: warningColor },
      { stage: 'Delivered', count: deliveredCount, color: successColor },
    ];
  }, [periodOrders, dispatchedCount, deliveredCount, primaryColor, secondaryColor, warningColor, successColor]);

  // SLA Ring Data
  const fulfillmentRingData = [
    { name: 'Delivered', value: fulfillmentRate, color: successColor },
    { name: 'In Pipeline', value: Math.max(0, 100 - fulfillmentRate), color: '#e2e8f0' },
  ];

  // ── DYNAMIC RECENT ACTIVITIES FROM REAL ORDERS ──
  const recentActivities = useMemo(() => {
    if (periodOrders.length === 0) return [];
    return periodOrders.slice(0, 4).map((ord, idx) => ({
      id: ord.id || idx,
      title: `Order #${ord.orderNumber} · ${ord.orderStatus}`,
      subtitle: `${ord.dealerName || ord.customerName || 'Customer'} · ₹${(Number(ord.netAmount) || Number(ord.totalAmount) || 0).toLocaleString('en-IN')}`,
      time: ord.orderDate ? new Date(ord.orderDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Today',
      color: ord.orderStatus === 'Delivered' ? successColor : (ord.orderStatus === 'Dispatched' ? primaryColor : warningColor)
    }));
  }, [periodOrders, successColor, primaryColor, warningColor]);

  // ── DYNAMIC TOP ACCOUNTS LIST FROM REAL ORDERS ──
  const partyList = useMemo(() => {
    if (periodOrders.length === 0) return [];
    const parties = {};
    periodOrders.forEach(ord => {
      const name = ord.dealerName || ord.customerName || 'Direct Customer';
      if (!parties[name]) parties[name] = { count: 0, amount: 0, code: ord.dealerCode || ord.customerCode || 'B2B' };
      parties[name].count += 1;
      parties[name].amount += (Number(ord.netAmount) || Number(ord.totalAmount) || 0);
    });
    return Object.keys(parties).slice(0, 4).map((name, idx) => ({
      id: idx + 1,
      name: name,
      subtitle: `${parties[name].code} · ${parties[name].count} Orders`,
      status: `₹${parties[name].amount.toLocaleString('en-IN')}`,
      statusColor: primaryColor,
    }));
  }, [periodOrders, primaryColor]);

  // ── DYNAMIC PROGRESS TABLE FROM REAL ORDERS ──
  const progressRows = useMemo(() => {
    if (periodOrders.length === 0) return [];
    return periodOrders.slice(0, 5).map((ord) => {
      const st = ord.orderStatus || 'Pending';
      const isDone = st === 'Delivered';
      const isDisp = st === 'Dispatched' || st === 'Partially Dispatched';
      const progress = isDone ? 100 : (isDisp ? 75 : (st === 'Approved' ? 50 : 25));
      return {
        id: ord.id,
        name: ord.orderNumber,
        subtitle: ord.dealerName || ord.customerName || 'Customer',
        status: st,
        statusColor: isDone ? successColor : (isDisp ? primaryColor : warningColor),
        progress: progress,
        progressColor: isDone ? successColor : primaryColor,
        assigned: `₹${(Number(ord.netAmount) || Number(ord.totalAmount) || 0).toLocaleString('en-IN')}`,
      };
    });
  }, [periodOrders, successColor, primaryColor, warningColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Orders & Fulfillment Overview"
        subtitle="Gross revenue, dispatch throughput, and Shiprocket delivery status"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={loadPeriodOrders}
        refreshing={loading}
        extraActions={
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/ca/commerce/orders/new')}
            sx={{
              borderRadius: 20,
              textTransform: 'none',
              fontWeight: 700,
              px: 2.2,
              bgcolor: primaryColor,
              '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
            }}
          >
            Create Order
          </Button>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Performance Trends (Area Line Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Revenue & Sales Trajectory"
            subtitle={`Gross commerce revenue progression (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="orderPrimaryArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={primaryColor} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={primaryColor} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} />
                  <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue (₹)"
                    stroke={primaryColor}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#orderPrimaryArea)"
                    dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Activity Metrics (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Order Volume Breakdown"
            subtitle={`Orders throughput for selected ${dateFilter}`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                  <Bar dataKey="orders" name="Orders" radius={[4, 4, 0, 0]}>
                    {dailyBarData.map((_, index) => (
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
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Gross Revenue"
                value={`₹${(totalRevenue || 0).toLocaleString('en-IN')}`}
                icon={<TrendingUp />}
                trend={totalOrders > 0 ? `₹${Math.round(totalRevenue / totalOrders).toLocaleString('en-IN')}` : '₹0'}
                trendLabel="Avg:"
                color={primaryColor}
                onClick={() => navigate('/ca/commerce/orders')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Total Orders"
                value={totalOrders}
                icon={<Assignment />}
                trend={totalOrders > 0 ? 'Live' : '0'}
                trendLabel="Orders:"
                color={secondaryColor}
                onClick={() => navigate('/ca/commerce/orders')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Dispatched"
                value={dispatchedCount}
                icon={<LocalShipping />}
                trend="Shiprocket"
                trendLabel="AWB:"
                color={warningColor}
                onClick={() => navigate('/ca/commerce/orders')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Delivered"
                value={deliveredCount}
                icon={<CheckCircle />}
                trend={`${fulfillmentRate}%`}
                trendLabel="SLA:"
                color={successColor}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Order Status Distribution (Donut Chart) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Order Status Breakdown"
            subtitle="Pipeline proportion by lifecycle status"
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
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Orders' ? '0' : d.value}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Fulfillment Pipeline Funnel */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Fulfillment Velocity"
            subtitle="Orders traversing fulfillment gates"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="stage" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                  <Bar dataKey="count" name="Orders" radius={[6, 6, 0, 0]}>
                    {funnelData.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Delivery SLA Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Delivery SLA & Velocity"
            subtitle="Shiprocket courier transit performance"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={fulfillmentRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={2}
                    >
                      {fulfillmentRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  FULFILLMENT RATE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {fulfillmentRate}% Success
                </Typography>
                <Typography variant="caption" sx={{ color: totalOrders > 0 ? successColor : '#94a3b8', fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● {totalOrders > 0 ? 'Logistics Active' : 'No Open Shipments'}
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="Orders List"
                size="small"
                onClick={() => navigate('/ca/commerce/orders')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Customers"
                size="small"
                onClick={() => navigate('/ca/commerce/customers')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Dealers"
                size="small"
                onClick={() => navigate('/ca/commerce/dealers')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Settings"
                size="small"
                onClick={() => navigate('/ca/website')}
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
            title="Order & Dispatch Events"
            subtitle="Latest transitions and courier updates"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/commerce/orders')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} emptyText="No orders recorded for this period." />
          </DashboardCard>
        </Grid>

        {/* Col 2: Key Customers & Dealers (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Top Accounts & Outlets"
            subtitle="Highest volume ordering parties"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/commerce/dealers')}
              >
                Accounts
              </Typography>
            }
          >
            <DashboardEntityList items={partyList} emptyText="No active ordering accounts for this period." onItemClick={() => navigate('/ca/commerce/orders')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Fulfillment Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Live Order Fulfillment"
            subtitle="Fulfillment completion across open orders"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Order No', 'Status', 'Fulfillment', 'Amount']}
                rows={progressRows}
                emptyText="No orders found for the selected time period."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

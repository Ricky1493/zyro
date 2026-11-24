import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Grid, Typography, Button, Stack, Chip, alpha, useTheme, CircularProgress
} from '@mui/material';
import {
  PointOfSale, Receipt, TrendingUp, AccountBalanceWallet,
  AccountBalance, Business, Add, Storefront, LocalMall,
  Assessment, CheckCircle, WarningAmber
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

import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';
import api from '../../services/api';

export default function BillingDashboardPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;

  const [dateFilter, setDateFilter] = useState('month');
  const [loading, setLoading] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [purchases, setPurchases] = useState([]);

  // Theme Colors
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

  // Load Billing Data
  const loadData = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const range = getDateRange(dateFilter);
      // Fetch billing sales and purchases from API
      const [invRes, purRes] = await Promise.allSettled([
        api.get(`/companies/${companyId}/billing/sales?fromDate=${range.fromDate}&toDate=${range.toDate}&pageSize=500`),
        api.get(`/companies/${companyId}/billing/purchases?fromDate=${range.fromDate}&toDate=${range.toDate}&pageSize=500`),
      ]);

      if (invRes.status === 'fulfilled' && invRes.value?.data?.data?.items) {
        setInvoices(filterItemsByRange(invRes.value.data.data.items, 'invoiceDate', range));
      } else {
        setInvoices([]);
      }

      if (purRes.status === 'fulfilled' && purRes.value?.data?.data?.items) {
        setPurchases(filterItemsByRange(purRes.value.data.data.items, 'billDate', range));
      } else {
        setPurchases([]);
      }
    } catch {
      setInvoices([]);
      setPurchases([]);
    } finally {
      setLoading(false);
    }
  }, [companyId, dateFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Dynamic KPIs
  const totalSalesAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (Number(inv.grandTotal) || 0), 0);
  }, [invoices]);

  const totalPurchaseAmount = useMemo(() => {
    return purchases.reduce((sum, p) => sum + (Number(p.grandTotal) || 0), 0);
  }, [purchases]);

  const totalReceivables = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (Number(inv.balanceAmount) || 0), 0);
  }, [invoices]);

  const totalPayables = useMemo(() => {
    return purchases.reduce((sum, p) => sum + (Number(p.balanceAmount) || 0), 0);
  }, [purchases]);

  // Row 1 Col 1: Performance Area Chart
  const trendData = useMemo(() => {
    if (invoices.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, sales: 0, purchases: 0 }));
    }
    const salesBuckets = generateTimeBuckets(dateFilter, invoices, item => item.invoiceDate, item => item.grandTotal);
    const purBuckets = generateTimeBuckets(dateFilter, purchases, item => item.billDate, item => item.grandTotal);

    return salesBuckets.map((b, idx) => ({
      name: b.name,
      sales: b.value,
      purchases: purBuckets[idx] ? purBuckets[idx].value : 0,
    }));
  }, [dateFilter, invoices, purchases]);

  // Row 1 Col 2: Activity Bar Chart (Daily sales throughput)
  const throughputBarData = useMemo(() => {
    if (invoices.length === 0) return [];
    const buckets = generateTimeBuckets(dateFilter, invoices, item => item.invoiceDate);
    return buckets.map(b => ({ label: b.name, bills: b.count }));
  }, [dateFilter, invoices]);

  // Row 2 Col 1: Payment Mode Distribution
  const paymentModeData = useMemo(() => {
    if (invoices.length === 0) {
      return [{ name: 'No Transactions', value: 1, color: '#e2e8f0' }];
    }
    const modeMap = {};
    invoices.forEach(inv => {
      const mode = inv.paymentMethod || 'Cash';
      modeMap[mode] = (modeMap[mode] || 0) + (Number(inv.grandTotal) || 0);
    });
    return Object.entries(modeMap).map(([name, val], idx) => ({
      name,
      value: Math.round(val),
      color: chartPalette[idx % chartPalette.length],
    }));
  }, [invoices, chartPalette]);

  // Row 2 Col 2: GST Breakdown Bar Chart
  const gstBreakdownData = useMemo(() => {
    const cgst = invoices.reduce((sum, i) => sum + (Number(i.totalCgst) || 0), 0);
    const sgst = invoices.reduce((sum, i) => sum + (Number(i.totalSgst) || 0), 0);
    const igst = invoices.reduce((sum, i) => sum + (Number(i.totalIgst) || 0), 0);

    return [
      { label: 'CGST', tax: Math.round(cgst), color: primaryColor },
      { label: 'SGST', tax: Math.round(sgst), color: secondaryColor },
      { label: 'IGST', tax: Math.round(igst), color: warningColor },
    ];
  }, [invoices, primaryColor, secondaryColor, warningColor]);

  // Row 2 Col 3: Collection Target Ring
  const collectionRate = totalSalesAmount > 0 
    ? Math.min(100, Math.round(((totalSalesAmount - totalReceivables) / totalSalesAmount) * 100))
    : 100;

  const targetRingData = [
    { name: 'Collected', value: collectionRate, color: successColor },
    { name: 'Pending', value: Math.max(0, 100 - collectionRate), color: '#e2e8f0' },
  ];

  // Row 3 Col 1: Recent Activity Timeline
  const recentActivities = useMemo(() => {
    if (invoices.length > 0) {
      return invoices.slice(0, 4).map((inv, idx) => ({
        id: inv.id || idx,
        title: `${inv.invoiceType || 'POS Bill'} · ${inv.invoiceNo}`,
        subtitle: `${inv.customerName || 'Walk-in'} — ₹${Number(inv.grandTotal).toLocaleString('en-IN')}`,
        time: inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Today',
        color: idx % 2 === 0 ? primaryColor : successColor,
      }));
    }
    return [];
  }, [invoices, primaryColor, successColor]);

  // Row 3 Col 2: Quick Status List
  const quickStatusList = useMemo(() => {
    return [
      { id: 1, name: 'Active POS Register', subtitle: 'Store Counter #1 · Online', status: 'Active', statusColor: successColor },
      { id: 2, name: 'GST Invoice Engine', subtitle: 'Auto-Numbering Series Active', status: 'Operational', statusColor: successColor },
      { id: 3, name: 'Double-Entry Ledger', subtitle: 'Voucher Engine Balanced', status: 'Balanced', statusColor: infoColor },
      { id: 4, name: 'Receivables Watch', subtitle: `₹${totalReceivables.toLocaleString('en-IN')} Due`, status: totalReceivables > 0 ? 'Pending' : 'Settled', statusColor: totalReceivables > 0 ? warningColor : successColor },
    ];
  }, [totalReceivables, successColor, infoColor, warningColor]);

  // Row 3 Col 3: Invoices Progress Table
  const progressRows = useMemo(() => {
    if (invoices.length > 0) {
      return invoices.slice(0, 5).map((inv) => {
        const isPaid = inv.paymentStatus === 'Paid';
        const isPartial = inv.paymentStatus === 'Partial';
        return {
          id: inv.id,
          name: inv.invoiceNo,
          subtitle: inv.customerName || 'Walk-in Customer',
          status: inv.paymentStatus || 'Paid',
          statusColor: isPaid ? successColor : (isPartial ? warningColor : dangerColor),
          progress: isPaid ? 100 : (isPartial ? 50 : 15),
          progressColor: isPaid ? successColor : warningColor,
          assigned: `₹${Number(inv.grandTotal).toLocaleString('en-IN')}`,
        };
      });
    }
    return [];
  }, [invoices, successColor, warningColor, dangerColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Billing & Accounting Overview"
        subtitle="Retail POS counter revenue, wholesale tax invoices, stock valuation, and double-entry health"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={loadData}
        refreshing={loading}
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<Storefront />}
              onClick={() => navigate('/ca/billing/pos')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 700,
                px: 2,
                borderColor: '#e2e8f0',
                color: '#334155',
                '&:hover': { bgcolor: '#f8fafc', borderColor: '#cbd5e1' },
              }}
            >
              Open POS
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/billing/sales')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
                bgcolor: primaryColor,
                '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
              }}
            >
              New Invoice
            </Button>
          </Stack>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Sales & Purchase Progression (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Revenue & Collection Trajectory"
            subtitle={`Gross billing sales vs purchases (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.sales === 0 && d.purchases === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No billing transactions recorded in this period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="billPrimaryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={primaryColor} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={primaryColor} stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="billSecondaryArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={warningColor} stopOpacity={0.20} />
                        <stop offset="95%" stopColor={warningColor} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v >= 1000 ? (v/1000).toFixed(0) + 'k' : v}`} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }}
                      formatter={(v, name) => [`₹${Number(v).toLocaleString('en-IN')}`, name]}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      name="Sales (₹)"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#billPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="purchases"
                      name="Purchases (₹)"
                      stroke={warningColor}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      fillOpacity={1}
                      fill="url(#billSecondaryArea)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Daily Bill Throughput (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Bill Generation Throughput"
            subtitle="Invoices and POS tickets issued by timeframe"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {throughputBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No bills generated for selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={throughputBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="bills" name="Bills Issued" radius={[4, 4, 0, 0]}>
                      {throughputBarData.map((_, index) => (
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
                title="Gross Sales"
                value={`₹${Math.round(totalSalesAmount).toLocaleString('en-IN')}`}
                icon={<PointOfSale />}
                trend={totalSalesAmount > 0 ? "Active" : "₹0"}
                color={primaryColor}
                onClick={() => navigate('/ca/billing/sales')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Receivables"
                value={`₹${Math.round(totalReceivables).toLocaleString('en-IN')}`}
                icon={<TrendingUp />}
                trend={totalReceivables > 0 ? "Due" : "0"}
                trendLabel="Pending:"
                color={warningColor}
                onClick={() => navigate('/ca/billing/parties')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Purchases"
                value={`₹${Math.round(totalPurchaseAmount).toLocaleString('en-IN')}`}
                icon={<AccountBalanceWallet />}
                trend={totalPurchaseAmount > 0 ? "Active" : "₹0"}
                color={secondaryColor}
                onClick={() => navigate('/ca/billing/purchases')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Payables"
                value={`₹${Math.round(totalPayables).toLocaleString('en-IN')}`}
                icon={<AccountBalance />}
                trend={totalPayables > 0 ? "Due" : "0"}
                trendLabel="Creditors:"
                color={dangerColor}
                onClick={() => navigate('/ca/billing/parties')}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: PAYMENT DISTRIBUTION + GST BREAKDOWN + COLLECTION VELOCITY ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Payment Modes Donut Chart */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Tender Modes Split"
            subtitle="Receipt distribution across payment methods"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentModeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {paymentModeData.map((entry, index) => (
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
                  {paymentModeData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Transactions' ? '₹0' : `₹${d.value.toLocaleString('en-IN')}`}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: GST Taxes Breakdown Bar Chart */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="GST Liability Breakdown"
            subtitle="Output CGST, SGST, and IGST tax collected"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gstBreakdownData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v}`} />
                  <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Tax']} />
                  <Bar dataKey="tax" name="Tax Amount" radius={[6, 6, 0, 0]}>
                    {gstBreakdownData.map((entry, index) => (
                      <Cell key={`gst-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Collection Velocity Ring & Quick Action Pills */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Collection Velocity & Actions"
            subtitle="Invoice settlement rate & module shortcuts"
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
                  COLLECTION RATE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {collectionRate}% Realized
                </Typography>
                <Typography variant="caption" sx={{ color: successColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● Registers Operational
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="POS Counter"
                size="small"
                onClick={() => navigate('/ca/billing/pos')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor, cursor: 'pointer' }}
              />
              <Chip
                label="Sales Invoices"
                size="small"
                onClick={() => navigate('/ca/billing/sales')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor, cursor: 'pointer' }}
              />
              <Chip
                label="Purchase Bills"
                size="small"
                onClick={() => navigate('/ca/billing/purchases')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor, cursor: 'pointer' }}
              />
              <Chip
                label="Parties"
                size="small"
                onClick={() => navigate('/ca/billing/parties')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(infoColor, 0.08), color: infoColor, cursor: 'pointer' }}
              />
              <Chip
                label="Stock Balances"
                size="small"
                onClick={() => navigate('/ca/billing/stock')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor, cursor: 'pointer' }}
              />
              <Chip
                label="Accounting & Books"
                size="small"
                onClick={() => navigate('/ca/billing/accounting')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor, cursor: 'pointer' }}
              />
              <Chip
                label="GST Reports"
                size="small"
                onClick={() => navigate('/ca/billing/gst')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(infoColor, 0.08), color: infoColor, cursor: 'pointer' }}
              />
            </Stack>
          </DashboardCard>
        </Grid>
      </Grid>

      {/* ── ROW 3: RECENT ACTIVITY + OPERATIONAL HEALTH + RECENT INVOICES ── */}
      <Grid container spacing={2.5} sx={{ width: '100%' }}>
        {/* Col 1: Recent Activity Timeline */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <DashboardActivityTimeline
            title="Recent Billing Activity"
            subtitle="Latest POS bills, receipts, and returns"
            activities={recentActivities}
          />
        </Grid>

        {/* Col 2: Operational Health */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <DashboardEntityList
            title="Billing & Register Status"
            subtitle="Subsystems, cash drawers, and ledgers"
            entities={quickStatusList}
          />
        </Grid>

        {/* Col 3: Recent Invoices Table */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <DashboardProgressTable
            title="Recent Sales Invoices"
            subtitle="Payment realization by ticket"
            rows={progressRows}
          />
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, CircularProgress, Button, Stack, Chip, alpha, useTheme
} from '@mui/material';
import {
  Inventory2, TrendingUp, WarningAmber, ShoppingCart,
  AccountBalanceWallet, LocalMall, Storefront, Business,
  Add, LocalShipping, SwapHoriz, Tune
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

import { inventoryService } from '../../services/inventoryServices';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';

export default function InventoryDashboardPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('month');
  const [periodLedger, setPeriodLedger] = useState([]);
  const [periodTransfers, setPeriodTransfers] = useState([]);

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
      const range = getDateRange(dateFilter);
      const [dashRes, ledgerRes, transferRes] = await Promise.allSettled([
        inventoryService.getDashboard(companyId),
        inventoryService.getLedger(companyId, {
          fromDate: range.fromDate,
          toDate: range.toDate,
          page: 1,
          pageSize: 200,
        }),
        inventoryService.getTransfers(companyId, {
          fromDate: range.fromDate,
          toDate: range.toDate,
          page: 1,
          pageSize: 200,
        }),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.data?.data) {
        setStats(dashRes.value.data.data);
      }

      if (ledgerRes.status === 'fulfilled' && ledgerRes.value?.data?.data) {
        const raw = ledgerRes.value.data.data?.items || (Array.isArray(ledgerRes.value.data.data) ? ledgerRes.value.data.data : []);
        setPeriodLedger(filterItemsByRange(raw, 'createdAt', range));
      } else {
        setPeriodLedger([]);
      }

      if (transferRes.status === 'fulfilled' && transferRes.value?.data?.data) {
        const raw = transferRes.value.data.data?.items || (Array.isArray(transferRes.value.data.data) ? transferRes.value.data.data : []);
        setPeriodTransfers(filterItemsByRange(raw, 'createdAt', range));
      } else {
        setPeriodTransfers([]);
      }
    } catch (err) {
      console.error('Error loading inventory dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [companyId, dateFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalProducts = stats?.totalProducts || 0;
  const inStock = stats?.inStockProducts || 0;
  const outOfStock = stats?.outOfStockProducts || 0;
  const lowStock = stats?.lowStockProducts || 0;
  const inventoryValuation = stats?.inventoryValue ?? 0;
  const warehouseDistribution = stats?.warehouseStockDistribution || [];
  const lowStockList = stats?.lowStockProductsList || [];

  // Period movement metrics
  const periodMovementsCount = periodLedger.length;
  const periodTransfersCount = periodTransfers.length;

  // ── DYNAMIC INVENTORY VALUATION & MOVEMENT TRAJECTORY AREA CHART ──
  const trendData = useMemo(() => {
    if (periodLedger.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, valuation: 0 }));
    }
    const buckets = generateTimeBuckets(
      dateFilter,
      periodLedger,
      item => item.createdAt || item.entryDate || item.date,
      item => Math.abs(Number(item.quantity) || Number(item.qty) || 1)
    );
    return buckets.map(b => ({
      name: b.name,
      valuation: b.value,
    }));
  }, [dateFilter, periodLedger]);

  // Bar Chart: Warehouse Stock Distribution
  const warehouseBarData = useMemo(() => {
    if (warehouseDistribution && warehouseDistribution.length > 0) {
      return warehouseDistribution.map(item => ({
        label: item.label?.length > 12 ? item.label.substring(0, 12) + '…' : (item.label || 'Warehouse'),
        units: Math.max(0, Number(item.value) || 0),
      }));
    }
    return [];
  }, [warehouseDistribution]);

  // Donut: Stock Availability Distribution
  const stockStatusData = useMemo(() => {
    const list = [];
    if (inStock > 0) list.push({ name: 'In Stock', value: inStock, color: successColor });
    if (lowStock > 0) list.push({ name: 'Low Stock', value: lowStock, color: warningColor });
    if (outOfStock > 0) list.push({ name: 'Out of Stock', value: outOfStock, color: dangerColor });
    if (list.length === 0) list.push({ name: 'No Stock Recorded', value: 1, color: '#e2e8f0' });
    return list;
  }, [inStock, lowStock, outOfStock, successColor, warningColor, dangerColor]);

  // Stock Availability SLA Ring
  const totalTracked = inStock + lowStock + outOfStock;
  const stockHealthRate = totalTracked > 0 ? Math.round((inStock / totalTracked) * 100) : 0;
  const healthRingData = [
    { name: 'In Stock', value: stockHealthRate, color: totalTracked > 0 ? successColor : '#e2e8f0' },
    { name: 'Depleted', value: Math.max(0, 100 - stockHealthRate), color: '#e2e8f0' },
  ];

  // Recent Stock Activity Timeline
  const recentActivities = useMemo(() => {
    if (periodTransfers.length > 0) {
      return periodTransfers.slice(0, 4).map((t, idx) => ({
        id: t.id || idx,
        title: `Transfer #${t.transferNumber || t.id}`,
        subtitle: `${t.fromWarehouseName || 'Warehouse'} → ${t.toWarehouseName || 'Destination'} · ${t.status || 'Dispatched'}`,
        time: t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: idx % 2 === 0 ? primaryColor : secondaryColor,
      }));
    }
    if (periodLedger.length > 0) {
      return periodLedger.slice(0, 4).map((l, idx) => ({
        id: l.id || idx,
        title: `Stock ${l.entryType || (Number(l.quantity) >= 0 ? 'In' : 'Out')}: ${Math.abs(Number(l.quantity) || 0)} units`,
        subtitle: `${l.productName || 'Product'} · ${l.warehouseName || 'Warehouse'}`,
        time: l.createdAt ? new Date(l.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: Number(l.quantity) >= 0 ? successColor : warningColor,
      }));
    }
    return [];
  }, [periodTransfers, periodLedger, primaryColor, secondaryColor, successColor, warningColor]);

  // Top Warehouses Entity List
  const warehouseEntityList = useMemo(() => {
    if (warehouseDistribution && warehouseDistribution.length > 0) {
      return warehouseDistribution.slice(0, 4).map((wh, idx) => ({
        id: idx + 1,
        name: wh.label || `Warehouse ${idx + 1}`,
        subtitle: `${Math.max(0, Number(wh.value) || 0)} Units in Storage`,
        status: Number(wh.value) > 0 ? 'Active' : 'Empty',
        statusColor: Number(wh.value) > 0 ? successColor : warningColor,
      }));
    }
    return [];
  }, [warehouseDistribution, successColor, warningColor]);

  // Critical Low Stock Progress Table Rows
  const progressRows = useMemo(() => {
    if (lowStockList && lowStockList.length > 0) {
      return lowStockList.slice(0, 4).map((item, idx) => ({
        id: item.productId || idx,
        name: item.productName || item.sku || 'Product SKU',
        subtitle: `SKU: ${item.sku || 'N/A'} · Threshold: ${item.reorderLevel || 10}`,
        status: (item.availableQuantity || 0) <= 0 ? 'Out of Stock' : 'Low Stock',
        statusColor: (item.availableQuantity || 0) <= 0 ? dangerColor : warningColor,
        progress: Math.min(100, Math.round(((item.availableQuantity || 0) / (item.reorderLevel || 10 || 1)) * 100)),
        progressColor: (item.availableQuantity || 0) <= 0 ? dangerColor : warningColor,
        assigned: `${item.availableQuantity || 0} Units`,
      }));
    }
    return [];
  }, [lowStockList, dangerColor, warningColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Inventory & Warehouse Overview"
        subtitle="Monitor stock levels, valuations, warehouse capacity, and replenishment alerts"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={loadData}
        refreshing={loading}
        extraActions={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button
              variant="outlined"
              startIcon={<SwapHoriz />}
              onClick={() => navigate('/ca/inventory/transfers/new')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 600,
                borderColor: alpha(primaryColor, 0.4),
                color: primaryColor,
              }}
            >
              Stock Transfer
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/inventory/opening-stock')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
                bgcolor: primaryColor,
                '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
              }}
            >
              Opening Stock
            </Button>
          </Stack>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Valuation Progression (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Stock Movement Trajectory"
            subtitle={`Inventory volume & ledger throughput (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.valuation === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No inventory movement recorded in selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="invPrimaryArea" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="valuation"
                      name="Movement Units"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#invPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Warehouse Capacity Distribution (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Stock by Warehouse"
            subtitle="Unit counts distributed across storage facilities"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {warehouseBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No warehouse stock recorded</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={warehouseBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="units" name="Stock Units" radius={[4, 4, 0, 0]}>
                      {warehouseBarData.map((_, index) => (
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
                title="Valuation"
                value={`₹${(inventoryValuation || 0).toLocaleString('en-IN')}`}
                icon={<AccountBalanceWallet />}
                trend={inventoryValuation > 0 ? "Active" : "₹0"}
                color={primaryColor}
                onClick={() => navigate('/ca/inventory/reports')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Movements"
                value={periodMovementsCount}
                icon={<Inventory2 />}
                trend={periodMovementsCount > 0 ? "Active" : "0"}
                trendLabel="Ledger:"
                color={successColor}
                onClick={() => navigate('/ca/inventory/ledger')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Transfers"
                value={periodTransfersCount}
                icon={<SwapHoriz />}
                trend={periodTransfersCount > 0 ? "Active" : "0"}
                trendLabel="Volume:"
                color={secondaryColor}
                onClick={() => navigate('/ca/inventory/transfers')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Low Stock"
                value={lowStock}
                icon={<WarningAmber />}
                trend={lowStock > 0 ? "Action Req" : "Optimal"}
                trendLabel="Alert:"
                color={warningColor}
                onClick={() => navigate('/ca/inventory/reports')}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Stock Status Distribution (Donut Chart) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Stock Health Breakdown"
            subtitle="Inventory availability across all active SKUs"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stockStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {stockStatusData.map((entry, index) => (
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
                  {stockStatusData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Stock Recorded' ? 0 : d.value}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Warehouse Stock Spread */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Warehouse Allocations"
            subtitle="Stock capacity by physical location"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {warehouseBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No warehouse allocations</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={warehouseBarData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="units" name="Allocated" radius={[6, 6, 0, 0]}>
                      {warehouseBarData.map((_, index) => (
                        <Cell key={`bar-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Stock Health SLA Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Stock Availability & SLA"
            subtitle="Replenishment health across catalog"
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
                  STOCK AVAILABILITY
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {stockHealthRate}% In Stock
                </Typography>
                <Typography variant="caption" sx={{ color: stockHealthRate > 50 ? successColor : warningColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● {stockHealthRate > 50 ? 'Supply Chain Stable' : 'Replenish Soon'}
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="Stock Ledger"
                size="small"
                onClick={() => navigate('/ca/inventory/ledger')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Warehouses"
                size="small"
                onClick={() => navigate('/ca/inventory/warehouses')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Transfers"
                size="small"
                onClick={() => navigate('/ca/inventory/transfers')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Reports"
                size="small"
                onClick={() => navigate('/ca/inventory/reports')}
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
            title="Recent Stock Activity"
            subtitle="Inter-warehouse transfers and ledger entries"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/inventory/transfers')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} emptyText="No stock activity recorded for this period." />
          </DashboardCard>
        </Grid>

        {/* Col 2: Top Warehouses (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Storage Facilities"
            subtitle="Active hubs and fulfillment centers"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/inventory/warehouses')}
              >
                Manage
              </Typography>
            }
          >
            <DashboardEntityList items={warehouseEntityList} emptyText="No warehouses configured." onItemClick={() => navigate('/ca/inventory/warehouses')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Critical Low Stock Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Replenishment & Threshold Alerts"
            subtitle="Products nearing minimum reorder thresholds"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Product SKU', 'Status', 'Threshold', 'Stock']}
                rows={progressRows}
                emptyText="All products currently satisfy minimum safety buffers."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

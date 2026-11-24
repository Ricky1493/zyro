import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Grid, CircularProgress, Button, Stack, Chip, alpha, useTheme
} from '@mui/material';
import {
  Inventory2, CheckCircle, Cancel, Drafts, Category,
  Add, CloudUpload, Assessment, Web, Collections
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

import { fetchCatalogDashboard } from '../../redux/slices/catalogSlice';
import { catalogService } from '../../services/catalogServices';
import { getDateRange, generateTimeBuckets, filterItemsByRange } from '../../utils/dashboardDateUtils';

export default function CatalogDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useTheme();
  const { user } = useSelector(s => s.caAuth);
  const { dashboard, dashboardLoading } = useSelector(s => s.catalog);

  const [dateFilter, setDateFilter] = useState('month');
  const [allProducts, setAllProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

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
    if (!user?.companyId) return;
    setLoadingProducts(true);
    try {
      dispatch(fetchCatalogDashboard(user.companyId));
      const res = await catalogService.getAllProducts(user.companyId, { page: 1, pageSize: 500 });
      if (res?.data?.data?.items) {
        setAllProducts(res.data.data.items);
      } else if (Array.isArray(res?.data?.data)) {
        setAllProducts(res.data.data);
      } else {
        setAllProducts([]);
      }
    } catch (err) {
      console.error('Error loading products for catalog dashboard:', err);
      setAllProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, [dispatch, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ── FILTER PRODUCTS STRICTLY BY DATE FILTER RANGE ──
  const range = useMemo(() => getDateRange(dateFilter), [dateFilter]);

  const periodProducts = useMemo(() => {
    return filterItemsByRange(allProducts, 'createdAt', range);
  }, [allProducts, range]);

  // Active / Inactive / Draft within selected period
  const totalInPeriod = periodProducts.length;
  const activeInPeriod = useMemo(() => {
    return periodProducts.filter(p => (p.status || '').toLowerCase() === 'active').length;
  }, [periodProducts]);

  const inactiveInPeriod = useMemo(() => {
    return periodProducts.filter(p => (p.status || '').toLowerCase() === 'inactive').length;
  }, [periodProducts]);

  const draftInPeriod = useMemo(() => {
    return periodProducts.filter(p => (p.status || '').toLowerCase() === 'draft').length;
  }, [periodProducts]);

  const activeRate = totalInPeriod > 0
    ? Math.round((activeInPeriod / totalInPeriod) * 100)
    : (dashboard?.totalProducts > 0 ? Math.round((dashboard.activeProducts / dashboard.totalProducts) * 100) : 0);

  // ── DYNAMIC CATALOG GROWTH TRAJECTORY AREA CHART ──
  const trendData = useMemo(() => {
    if (periodProducts.length === 0) {
      return generateTimeBuckets(dateFilter, []).map(b => ({ name: b.name, total: 0, active: 0 }));
    }
    const totalBuckets = generateTimeBuckets(dateFilter, periodProducts, 'createdAt');
    const activeBuckets = generateTimeBuckets(
      dateFilter,
      periodProducts.filter(p => (p.status || '').toLowerCase() === 'active'),
      'createdAt'
    );

    return totalBuckets.map((b, idx) => ({
      name: b.name,
      total: b.count,
      active: activeBuckets[idx] ? activeBuckets[idx].count : 0,
    }));
  }, [dateFilter, periodProducts]);

  // ── DYNAMIC HIERARCHY / CATEGORY DISTRIBUTION BAR DATA ──
  const hierarchyBarData = useMemo(() => {
    if (periodProducts.length > 0) {
      const nodeMap = {};
      periodProducts.forEach(p => {
        const node = p.nodeName || p.categoryName || 'General';
        nodeMap[node] = (nodeMap[node] || 0) + 1;
      });
      return Object.entries(nodeMap).map(([label, products]) => ({
        label: label.length > 12 ? label.substring(0, 12) + '…' : label,
        products,
      }));
    }
    if (dashboard?.byHierarchy && dashboard.byHierarchy.length > 0) {
      return dashboard.byHierarchy.map(item => ({
        label: item.label?.length > 12 ? item.label.substring(0, 12) + '…' : (item.label || 'Category'),
        products: Number(item.value) || 0,
      }));
    }
    return [];
  }, [periodProducts, dashboard?.byHierarchy]);

  // ── DYNAMIC STATUS DISTRIBUTION DONUT ──
  const statusDonutData = useMemo(() => {
    if (totalInPeriod === 0) {
      return [{ name: 'No Products In Period', value: 1, color: '#e2e8f0' }];
    }
    const list = [];
    if (activeInPeriod > 0) list.push({ name: 'Active', value: activeInPeriod, color: successColor });
    if (draftInPeriod > 0) list.push({ name: 'Draft', value: draftInPeriod, color: warningColor });
    if (inactiveInPeriod > 0) list.push({ name: 'Inactive', value: inactiveInPeriod, color: dangerColor });
    return list;
  }, [totalInPeriod, activeInPeriod, draftInPeriod, inactiveInPeriod, successColor, warningColor, dangerColor]);

  // Catalog Publishing SLA Ring
  const publishingRingData = [
    { name: 'Published', value: activeRate, color: totalInPeriod > 0 ? successColor : '#e2e8f0' },
    { name: 'Unpublished', value: Math.max(0, 100 - activeRate), color: '#e2e8f0' },
  ];

  // Recent Catalog Activity Timeline
  const recentActivities = useMemo(() => {
    if (periodProducts.length > 0) {
      return periodProducts.slice(0, 4).map((p, idx) => ({
        id: p.id || idx,
        title: `Product Added: ${p.name || p.productName}`,
        subtitle: `Node: ${p.nodeName || 'Catalog'} · SKU: ${p.sku || p.code || 'N/A'}`,
        time: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Recent',
        color: idx % 2 === 0 ? primaryColor : successColor,
      }));
    }
    return [];
  }, [periodProducts, primaryColor, successColor]);

  // Top Hierarchy Nodes (Entity List)
  const categoryEntityList = useMemo(() => {
    if (dashboard?.byHierarchy && dashboard.byHierarchy.length > 0) {
      return dashboard.byHierarchy.slice(0, 4).map((cat, idx) => ({
        id: idx + 1,
        name: cat.label || `Hierarchy Node ${idx + 1}`,
        subtitle: `${cat.value || 0} Products Assigned`,
        status: Number(cat.value) > 0 ? 'Active Node' : 'Empty',
        statusColor: Number(cat.value) > 0 ? primaryColor : warningColor,
      }));
    }
    return [];
  }, [dashboard?.byHierarchy, primaryColor, warningColor]);

  // Catalog Publishing Progress Rows
  const progressRows = useMemo(() => {
    if (periodProducts.length > 0) {
      return periodProducts.slice(0, 4).map((prod, idx) => ({
        id: prod.id || idx,
        name: prod.name || prod.productName,
        subtitle: `Node: ${prod.nodeName || 'Catalog'} · Code: ${prod.code || prod.sku || 'N/A'}`,
        status: prod.status || 'Active',
        statusColor: prod.status === 'Active' ? successColor : warningColor,
        progress: prod.status === 'Active' ? 100 : 50,
        progressColor: prod.status === 'Active' ? successColor : warningColor,
        assigned: prod.status || 'Active',
      }));
    }
    return [];
  }, [periodProducts, successColor, warningColor]);

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      {/* ── Top Header Strip ── */}
      <DashboardHeader
        title="Catalog Performance & Publishing"
        subtitle="Hierarchy distribution, product lifecycle statuses, and storefront catalog readiness"
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        onRefresh={loadData}
        refreshing={dashboardLoading || loadingProducts}
        extraActions={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button
              variant="outlined"
              startIcon={<Category />}
              onClick={() => navigate('/ca/catalog/nodes')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 600,
                borderColor: alpha(primaryColor, 0.4),
                color: primaryColor,
              }}
            >
              Hierarchy Nodes
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/catalog/products/new')}
              sx={{
                borderRadius: 20,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
                bgcolor: primaryColor,
                '&:hover': { bgcolor: alpha(primaryColor, 0.9) },
              }}
            >
              Add Product
            </Button>
          </Stack>
        }
      />

      {/* ── ROW 1: PERFORMANCE TRENDS + ACTIVITY METRICS + 2x2 KPI GRID ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Catalog Growth Trajectory (Area Chart) */}
        <Grid size={{ xs: 12, lg: 4.5 }}>
          <DashboardCard
            title="Catalog Growth Trajectory"
            subtitle={`Product creations and activations (${dateFilter.toUpperCase()})`}
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {trendData.every(d => d.total === 0) ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No products added in the selected period</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="catPrimaryArea" x1="0" y1="0" x2="0" y2="1">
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
                      dataKey="total"
                      name="Total Products"
                      stroke={primaryColor}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#catPrimaryArea)"
                      dot={{ r: 3, stroke: '#ffffff', strokeWidth: 2, fill: primaryColor }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="active"
                      name="Active Live"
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

        {/* Col 2: Category Breakdown (Bar Chart) */}
        <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
          <DashboardCard
            title="Products by Hierarchy"
            subtitle="Catalog distribution across classification nodes"
          >
            <Box sx={{ width: '100%', height: 230 }}>
              {hierarchyBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No products in selected hierarchy</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hierarchyBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', fontSize: '0.8rem' }} />
                    <Bar dataKey="products" name="Products" radius={[4, 4, 0, 0]}>
                      {hierarchyBarData.map((_, index) => (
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
                title="Total Products"
                value={totalInPeriod}
                icon={<Inventory2 />}
                trend={totalInPeriod > 0 ? "Live" : "0"}
                color={primaryColor}
                onClick={() => navigate('/ca/catalog/products')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Active Live"
                value={activeInPeriod}
                icon={<CheckCircle />}
                trend={`${activeRate}%`}
                trendLabel="Rate:"
                color={successColor}
                onClick={() => navigate('/ca/catalog/products')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Inactive"
                value={inactiveInPeriod}
                icon={<Cancel />}
                trend={inactiveInPeriod > 0 ? "Check" : "0"}
                trendLabel="Offline:"
                color={dangerColor}
                onClick={() => navigate('/ca/catalog/products')}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 6, md: 6, lg: 6 }}>
              <DashboardKpiCard
                title="Draft"
                value={draftInPeriod}
                icon={<Drafts />}
                trend={draftInPeriod > 0 ? "WIP" : "0"}
                trendLabel="Pending:"
                color={warningColor}
                onClick={() => navigate('/ca/catalog/products')}
              />
            </Grid>
          </Grid>
        </Grid>
      </Grid>

      {/* ── ROW 2: DATA DISTRIBUTION + USER SEGMENTATION + SEGMENTATION RING ── */}
      <Grid container spacing={2.5} sx={{ mb: 2.5, width: '100%' }}>
        {/* Col 1: Status Distribution (Donut Chart) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Status Distribution"
            subtitle="Catalog proportion by lifecycle state"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 210 }}>
              <Box sx={{ width: '55%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDonutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {statusDonutData.map((entry, index) => (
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
                  {statusDonutData.map((d, i) => (
                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: d.color, flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 600, fontSize: '0.72rem', color: '#475569', display: 'block' }}>
                          {d.name}
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', color: '#0f172a' }}>
                          {d.name === 'No Products In Period' ? 0 : d.value}
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Stack>
              </Box>
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 2: Hierarchy Classification Funnel */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Category Depth & Density"
            subtitle="Products mapped to classification groups"
          >
            <Box sx={{ width: '100%', height: 210 }}>
              {hierarchyBarData.length === 0 ? (
                <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                  <Typography variant="body2">No category mappings recorded</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={hierarchyBarData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} dy={6} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <RechartsTooltip contentStyle={{ borderRadius: 10, fontSize: '0.78rem' }} />
                    <Bar dataKey="products" name="Mapped" radius={[6, 6, 0, 0]}>
                      {hierarchyBarData.map((_, index) => (
                        <Cell key={`bar-${index}`} fill={chartPalette[index % chartPalette.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Box>
          </DashboardCard>
        </Grid>

        {/* Col 3: Publishing SLA Ring & Shortcuts */}
        <Grid size={{ xs: 12, md: 4 }}>
          <DashboardCard
            title="Storefront Publishing Readiness"
            subtitle="Catalog activation for public commerce"
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 130, mb: 1 }}>
              <Box sx={{ width: '45%', height: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={publishingRingData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={36}
                      outerRadius={56}
                      paddingAngle={2}
                    >
                      {publishingRingData.map((entry, index) => (
                        <Cell key={`ring-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: 8, fontSize: '0.75rem' }} />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
              <Box sx={{ width: '55%', pl: 1 }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 600, display: 'block' }}>
                  PUBLISHING RATE
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
                  {activeRate}% Published
                </Typography>
                <Typography variant="caption" sx={{ color: activeRate > 50 ? successColor : warningColor, fontWeight: 700, mt: 0.5, display: 'block' }}>
                  ● {activeRate > 50 ? 'Storefront Ready' : 'Activation Needed'}
                </Typography>
              </Box>
            </Box>

            {/* Quick Action Pills */}
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 'auto' }}>
              <Chip
                label="All Products"
                size="small"
                onClick={() => navigate('/ca/catalog/products')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(primaryColor, 0.08), color: primaryColor }}
              />
              <Chip
                label="Hierarchy"
                size="small"
                onClick={() => navigate('/ca/catalog/nodes')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(secondaryColor, 0.08), color: secondaryColor }}
              />
              <Chip
                label="Storefront"
                size="small"
                onClick={() => navigate('/ca/website')}
                sx={{ borderRadius: 20, fontWeight: 600, bgcolor: alpha(warningColor, 0.08), color: warningColor }}
              />
              <Chip
                label="Import"
                size="small"
                onClick={() => navigate('/ca/catalog/products')}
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
            title="Recent Catalog Events"
            subtitle="Product creations and category assignments"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/catalog/products')}
              >
                View all
              </Typography>
            }
          >
            <DashboardActivityTimeline items={recentActivities} emptyText="No catalog activity for this period." />
          </DashboardCard>
        </Grid>

        {/* Col 2: Top Category Nodes (Entity List) */}
        <Grid size={{ xs: 12, md: 6, lg: 3.5 }}>
          <DashboardCard
            title="Top Hierarchy Nodes"
            subtitle="Largest product classification nodes"
            action={
              <Typography
                variant="caption"
                sx={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                onClick={() => navigate('/ca/catalog/nodes')}
              >
                Manage
              </Typography>
            }
          >
            <DashboardEntityList items={categoryEntityList} emptyText="No hierarchy nodes defined." onItemClick={() => navigate('/ca/catalog/nodes')} />
          </DashboardCard>
        </Grid>

        {/* Col 3: Catalog Publishing Progress Table */}
        <Grid size={{ xs: 12, md: 6, lg: 5 }}>
          <DashboardCard
            title="Catalog Readiness & Publishing"
            subtitle="Verification and live publication status"
            noPadding
          >
            <Box sx={{ p: 2 }}>
              <DashboardProgressTable
                columns={['Product / SKU', 'Status', 'Readiness', 'State']}
                rows={progressRows}
                emptyText="No products recorded for the selected period."
              />
            </Box>
          </DashboardCard>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Typography, Button, IconButton, TextField, InputAdornment,
  MenuItem, Select, FormControl, InputLabel, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, TablePagination, CircularProgress,
  Tooltip, alpha, useTheme, Tabs, Tab, Menu, ListItemIcon, ListItemText,
  TableSortLabel
} from '@mui/material';
import {
  ViewKanban, FormatListBulleted, Add, Search, Edit, Delete, MoreVert,
  Download, Visibility, WarningAmber, ArrowForward, ViewSidebar
} from '@mui/icons-material';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { crmService } from '../../../services/crmServices';
import { useAppTheme } from '../../../contexts/ThemeContext';
import DealModal from './DealModal';
import CrmQuickViewDrawer from '../../../components/crm/CrmQuickViewDrawer';

export default function DealListPage() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const isManager = ['Company Admin', 'Super Admin', 'Sales Manager', 'Field Sales Manager'].includes(user?.roleName);

  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState(0);
  const [ownerFilter, setOwnerFilter] = useState('');
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('open'); // 'open' | 'late' | 'won' | 'lost'
  const [sortBy, setSortBy] = useState('date'); // 'name' | 'value' | 'date'
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(15);

  // Modals & Drawers
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState(null);
  const [quickViewDeal, setQuickViewDeal] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const palette = chartSeries?.length ? chartSeries : ['#dc2b3f', '#e8772e', '#f0a63a', '#1ca878', '#3b82f6', '#8b5cf6'];

  const loadPipelines = useCallback(async () => {
    try {
      const res = await crmService.getPipelines(companyId);
      setPipelines(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  }, [companyId]);

  const loadDeals = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: 1,
        pageSize: 200,
        pipelineId: selectedPipelineId || 0,
        dealOwnerId: !isManager && user?.id ? user.id : undefined,
      };
      const res = await crmService.getDealsList(companyId, params);
      const data = res.data?.data || res.data || {};
      setDeals(data.items || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  }, [companyId, selectedPipelineId, isManager, user?.id]);

  useEffect(() => { loadPipelines(); }, [loadPipelines]);
  useEffect(() => { loadDeals(); }, [loadDeals]);

  const todayStr = dayjs().format('YYYY-MM-DD');

  const isPastClose = (d) =>
    d.status === 'Open' && d.expectedCloseDate && dayjs(d.expectedCloseDate).format('YYYY-MM-DD') < todayStr;

  const counts = useMemo(() => {
    const open = deals.filter(d => d.status === 'Open').length;
    const late = deals.filter(isPastClose).length;
    const won = deals.filter(d => d.status === 'Won').length;
    const lost = deals.filter(d => d.status === 'Lost').length;
    return { open, late, won, lost };
  }, [deals, todayStr]);

  const summary = useMemo(() => {
    const wonVal = deals.filter(d => d.status === 'Won').reduce((s, d) => s + Number(d.dealValue || 0), 0);
    const openDeals = deals.filter(d => d.status === 'Open');
    const lateStageVal = openDeals
      .filter(d => Number(d.probability || 0) >= 60)
      .reduce((s, d) => s + Number(d.dealValue || 0), 0);
    const earlyStageVal = openDeals
      .filter(d => Number(d.probability || 0) < 60)
      .reduce((s, d) => s + Number(d.dealValue || 0), 0);
    const total = Math.max(1, wonVal + lateStageVal + earlyStageVal);
    return {
      wonVal,
      lateStageVal,
      earlyStageVal,
      totalPipeline: wonVal + lateStageVal + earlyStageVal,
      wonPct: Math.round((wonVal / total) * 100),
      latePct: Math.round((lateStageVal / total) * 100),
      earlyPct: Math.round((earlyStageVal / total) * 100),
    };
  }, [deals]);

  const owners = useMemo(() => {
    const set = new Set();
    deals.forEach(d => { if (d.dealOwnerName) set.add(d.dealOwnerName); });
    return Array.from(set).sort();
  }, [deals]);

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals
      .filter(d => {
        if (activeTab === 'open' && d.status !== 'Open') return false;
        if (activeTab === 'late' && !isPastClose(d)) return false;
        if (activeTab === 'won' && d.status !== 'Won') return false;
        if (activeTab === 'lost' && d.status !== 'Lost') return false;
        if (ownerFilter && d.dealOwnerName !== ownerFilter) return false;
        if (q) {
          const hay = `${d.dealName || ''} ${d.dealCode || ''} ${d.customerName || ''} ${d.stageName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortBy === 'name') return dir * (a.dealName || '').localeCompare(b.dealName || '');
        if (sortBy === 'value') return dir * (Number(a.dealValue || 0) - Number(b.dealValue || 0));
        const da = a.expectedCloseDate ? new Date(a.expectedCloseDate).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.expectedCloseDate ? new Date(b.expectedCloseDate).getTime() : Number.MAX_SAFE_INTEGER;
        return dir * (da - db);
      });
  }, [deals, activeTab, ownerFilter, search, sortBy, sortDir, todayStr]);

  const paginatedDeals = useMemo(
    () => filteredDeals.slice(page * pageSize, page * pageSize + pageSize),
    [filteredDeals, page, pageSize]
  );

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(col); setSortDir(col === 'value' ? 'desc' : 'asc'); }
  };

  const handleDelete = async (dealId, e) => {
    e.stopPropagation();
    if (!window.confirm('Delete this deal? This cannot be undone.')) return;
    try {
      await crmService.deleteDeal(companyId, dealId);
      toast.success('Deal deleted');
      loadDeals();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete deal');
    }
  };

  const handleExportCsv = () => {
    setMenuAnchor(null);
    const headers = ['Deal Code', 'Deal Name', 'Customer', 'Stage', 'Status', 'Value', 'Probability %', 'Expected Close', 'Owner'];
    const rows = filteredDeals.map(d => [
      d.dealCode || '',
      `"${(d.dealName || '').replace(/"/g, '""')}"`,
      `"${(d.customerName || '').replace(/"/g, '""')}"`,
      d.stageName || '',
      d.status || '',
      d.dealValue || 0,
      d.probability || 0,
      d.expectedCloseDate ? dayjs(d.expectedCloseDate).format('YYYY-MM-DD') : '',
      `"${(d.dealOwnerName || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deals-${dayjs().format('YYYY-MM-DD')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getInitials = (text = '') =>
    text.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'DL';

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 3 } }}>
      {/* ── Basalt Page Header ── */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 2, mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: 'text.primary' }}>
            Deals
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
            Every deal on its way to a signed contract.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Box sx={{ display: 'inline-flex', p: 0.4, borderRadius: '10px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper' }}>
            <Button
              size="small"
              startIcon={<FormatListBulleted fontSize="small" />}
              variant="contained"
              sx={{ borderRadius: '8px', px: 1.5, fontWeight: 700 }}
            >
              List
            </Button>
            <Button
              size="small"
              startIcon={<ViewKanban fontSize="small" />}
              onClick={() => navigate('/ca/crm/deals/kanban')}
              sx={{ borderRadius: '8px', px: 1.5, color: 'text.secondary', fontWeight: 600 }}
            >
              Kanban
            </Button>
          </Box>
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            onClick={() => { setActiveDeal(null); setDealModalOpen(true); }}
            sx={{ borderRadius: '10px', fontWeight: 700, px: 2, py: 0.85 }}
          >
            New deal
          </Button>
          <IconButton
            size="small"
            onClick={(e) => setMenuAnchor(e.currentTarget)}
            sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '10px', bgcolor: 'background.paper' }}
          >
            <MoreVert fontSize="small" />
          </IconButton>
          <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
            <MenuItem onClick={handleExportCsv}>
              <ListItemIcon><Download fontSize="small" /></ListItemIcon>
              <ListItemText>Export all as CSV</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => { setMenuAnchor(null); navigate('/ca/crm/deals/kanban'); }}>
              <ListItemIcon><ViewKanban fontSize="small" /></ListItemIcon>
              <ListItemText>Open Kanban board</ListItemText>
            </MenuItem>
          </Menu>
        </Box>
      </Box>

      {/* ── Basalt Target & Pipeline Band Card (.dls-target) ── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1.4fr' }, gap: 3, alignItems: 'center' }}>
          <Box>
            <Typography
              variant="caption"
              sx={{
                display: 'inline-block',
                px: 1.25,
                py: 0.35,
                borderRadius: '999px',
                bgcolor: alpha(palette[3] || '#1ca878', 0.14),
                color: palette[3] || '#1ca878',
                fontWeight: 700,
                mb: 1,
              }}
            >
              Pipeline snapshot
            </Typography>
            <Typography sx={{ fontSize: '1.1rem', fontWeight: 700 }}>Signed &amp; Open Pipeline</Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.75, flexWrap: 'wrap' }}>
              <Typography sx={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                ₹{summary.wonVal.toLocaleString('en-IN')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                won of ₹{summary.totalPipeline.toLocaleString('en-IN')} total
              </Typography>
            </Box>
            {counts.late > 0 && (
              <Button
                size="small"
                color="warning"
                startIcon={<WarningAmber fontSize="small" />}
                endIcon={<ArrowForward fontSize="small" />}
                onClick={() => { setActiveTab('late'); setPage(0); }}
                sx={{ mt: 1.25, px: 1.25, borderRadius: '999px', bgcolor: alpha('#f59e0b', 0.12), fontWeight: 700 }}
              >
                {counts.late} deal{counts.late > 1 ? 's' : ''} past close date
              </Button>
            )}
          </Box>

          <Box>
            <Box sx={{ display: 'flex', height: 18, borderRadius: '999px', overflow: 'hidden', bgcolor: alpha(theme.palette.divider, 0.4), gap: '2px' }}>
              {summary.wonPct > 0 && (
                <Tooltip title={`Signed / Won: ₹${summary.wonVal.toLocaleString('en-IN')}`}>
                  <Box sx={{ width: `${summary.wonPct}%`, bgcolor: palette[3] || '#1ca878', transition: 'width 0.3s ease' }} />
                </Tooltip>
              )}
              {summary.latePct > 0 && (
                <Tooltip title={`High-confidence Open (≥60%): ₹${summary.lateStageVal.toLocaleString('en-IN')}`}>
                  <Box sx={{ width: `${summary.latePct}%`, bgcolor: palette[2] || '#f0a63a', transition: 'width 0.3s ease' }} />
                </Tooltip>
              )}
              {summary.earlyPct > 0 && (
                <Tooltip title={`Early-stage Open (<60%): ₹${summary.earlyStageVal.toLocaleString('en-IN')}`}>
                  <Box sx={{ width: `${summary.earlyPct}%`, bgcolor: palette[0] || theme.palette.primary.main, transition: 'width 0.3s ease' }} />
                </Tooltip>
              )}
            </Box>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, mt: 1.75 }}>
              {[
                { label: 'Won / Signed', val: summary.wonVal, col: palette[3] || '#1ca878' },
                { label: 'High-confidence (≥60%)', val: summary.lateStageVal, col: palette[2] || '#f0a63a' },
                { label: 'Early-stage Open', val: summary.earlyStageVal, col: palette[0] || theme.palette.primary.main },
              ].map(item => (
                <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.85 }}>
                  <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: item.col }} />
                  <Typography variant="caption" color="text.secondary" fontWeight={600}>
                    {item.label}:{' '}
                    <Box component="span" sx={{ color: 'text.primary', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      ₹{item.val.toLocaleString('en-IN')}
                    </Box>
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Card>

      {/* ── Deals List Card (.dls-list) ── */}
      <Card sx={{ borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none', overflow: 'hidden' }}>
        <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}`, px: 2.5 }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => { setActiveTab(v); setPage(0); }}
            variant="scrollable"
            scrollButtons="auto"
          >
            {[
              { value: 'open', label: 'Open', count: counts.open },
              { value: 'late', label: 'Past close date', count: counts.late },
              { value: 'won', label: 'Signed', count: counts.won },
              { value: 'lost', label: 'Lost', count: counts.lost },
            ].map(t => (
              <Tab
                key={t.value}
                value={t.value}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <span>{t.label}</span>
                    <Box
                      component="span"
                      className="basalt-mono"
                      sx={{
                        px: 0.8,
                        py: 0.1,
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        bgcolor: alpha(theme.palette.text.primary, 0.07),
                      }}
                    >
                      {t.count}
                    </Box>
                  </Box>
                }
              />
            ))}
          </Tabs>
        </Box>

        {/* Toolbar */}
        <Box sx={{ p: 2.5, display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', flex: 1 }}>
            <TextField
              size="small"
              placeholder="Search deals or accounts..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>,
              }}
              sx={{ minWidth: 240, flex: { xs: '1 1 100%', sm: '0 1 280px' } }}
            />
            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel>Pipeline</InputLabel>
              <Select
                value={selectedPipelineId}
                label="Pipeline"
                onChange={(e) => { setSelectedPipelineId(Number(e.target.value)); setPage(0); }}
              >
                <MenuItem value={0}>Every pipeline</MenuItem>
                {pipelines.map(p => <MenuItem key={p.id} value={p.id}>{p.pipelineName}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 165 }}>
              <InputLabel>Owner</InputLabel>
              <Select
                value={ownerFilter}
                label="Owner"
                onChange={(e) => { setOwnerFilter(e.target.value); setPage(0); }}
              >
                <MenuItem value="">Every owner</MenuItem>
                {owners.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <Typography variant="caption" className="basalt-mono" color="text.secondary" fontWeight={600}>
            {filteredDeals.length} deal{filteredDeals.length === 1 ? '' : 's'}
          </Typography>
        </Box>

        {/* Table */}
        <TableContainer>
          <Table size="medium">
            <TableHead>
              <TableRow sx={{ bgcolor: alpha(theme.palette.text.primary, 0.025) }}>
                <TableCell sx={{ fontWeight: 700 }}>
                  <TableSortLabel active={sortBy === 'name'} direction={sortDir} onClick={() => handleSort('name')}>
                    Deal
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>
                  <TableSortLabel active={sortBy === 'value'} direction={sortDir} onClick={() => handleSort('value')}>
                    Value
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>
                  <TableSortLabel active={sortBy === 'date'} direction={sortDir} onClick={() => handleSort('date')}>
                    Closes
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Owner</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : paginatedDeals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>No deals match these filters</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Try switching tabs, clearing your search, or adding a new deal.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : paginatedDeals.map((deal, idx) => {
                const col = palette[idx % palette.length];
                const overdue = isPastClose(deal);
                return (
                  <TableRow
                    key={deal.id}
                    hover
                    onClick={() => navigate(`/ca/crm/deals/${deal.id}`)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: '10px',
                            bgcolor: alpha(col, 0.14),
                            color: col,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            flexShrink: 0,
                          }}
                        >
                          {getInitials(deal.customerName || deal.dealName)}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>
                            {deal.dealName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {deal.customerName || 'Direct Account'} {deal.dealCode ? `• ${deal.dealCode}` : ''}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.75,
                          px: 1.25,
                          py: 0.35,
                          borderRadius: '999px',
                          bgcolor: alpha(col, 0.12),
                          color: col,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                        }}
                      >
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: col }} />
                        {deal.stageName || deal.status}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        ₹{Number(deal.dealValue || 0).toLocaleString('en-IN')}
                      </Typography>
                      <Typography variant="caption" className="basalt-mono" color="text.secondary">
                        {deal.probability || 0}% prob
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        variant="body2"
                        className="basalt-mono"
                        sx={{ fontWeight: overdue ? 700 : 500, color: overdue ? 'error.main' : 'text.primary' }}
                      >
                        {deal.expectedCloseDate ? dayjs(deal.expectedCloseDate).format('DD MMM YYYY') : '—'}
                      </Typography>
                      {overdue && (
                        <Typography variant="caption" color="error.main" fontWeight={700} display="block">
                          Past due
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {deal.dealOwnerName || 'Unassigned'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Box sx={{ display: 'inline-flex', gap: 0.5 }}>
                        <Tooltip title="Quick View">
                          <IconButton size="small" onClick={() => setQuickViewDeal(deal)}>
                            <ViewSidebar fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Open Deal">
                          <IconButton size="small" onClick={() => navigate(`/ca/crm/deals/${deal.id}`)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Deal">
                          <IconButton size="small" onClick={() => { setActiveDeal(deal); setDealModalOpen(true); }}>
                            <Edit fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete Deal">
                          <IconButton size="small" color="error" onClick={(e) => handleDelete(deal.id, e)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={filteredDeals.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[10, 15, 25, 50]}
        />
      </Card>

      {/* Modals & Quick View */}
      <DealModal
        open={dealModalOpen}
        onClose={() => setDealModalOpen(false)}
        companyId={companyId}
        deal={activeDeal}
        pipelines={pipelines}
        onSuccess={loadDeals}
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

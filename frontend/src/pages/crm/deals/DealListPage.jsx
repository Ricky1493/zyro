import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Button, IconButton,
  TextField, InputAdornment, MenuItem, Select, FormControl, InputLabel,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TablePagination, Chip, Paper, CircularProgress, Tooltip, alpha, useTheme
} from '@mui/material';
import {
  ViewKanban, FormatListBulleted, Add, Search, Refresh,
  Visibility, Edit, Delete, Event, Business, MonetizationOn
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import DealModal from './DealModal';

export default function DealListPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const isManager = ['Company Admin', 'Super Admin', 'Sales Manager', 'Field Sales Manager'].includes(user?.roleName);

  const [loading, setLoading] = useState(true);
  const [deals, setDeals] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);

  // Filters
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modal
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState(null);

  const loadPipelines = async () => {
    try {
      const res = await crmService.getPipelines(companyId);
      setPipelines(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadDeals = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: page + 1,
        pageSize,
        pipelineId: selectedPipelineId || 0,
        status: statusFilter || undefined,
        dealOwnerId: !isManager && user?.id ? user.id : undefined,
        search: search.trim() || undefined
      };
      const res = await crmService.getDealsList(companyId, params);
      const data = res.data?.data || res.data || {};
      setDeals(data.items || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load deals list');
    } finally {
      setLoading(false);
    }
  }, [companyId, page, pageSize, selectedPipelineId, statusFilter, search, isManager, user?.id]);

  useEffect(() => {
    loadPipelines();
  }, [companyId]);

  useEffect(() => {
    loadDeals();
  }, [loadDeals]);

  const handleDelete = async (dealId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this opportunity?')) return;
    try {
      await crmService.deleteDeal(companyId, dealId);
      toast.success('Deal deleted');
      loadDeals();
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete deal');
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Opportunities & Deals Directory"
        subtitle="Comprehensive tabular view of all open, won, and lost opportunities across pipelines"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<ViewKanban />}
              onClick={() => navigate('/ca/crm/deals/kanban')}
              size="small"
            >
              Kanban View
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => { setActiveDeal(null); setDealModalOpen(true); }}
              size="small"
            >
              + New Opportunity
            </Button>
          </Box>
        }
      />

      {/* Filter Toolbar */}
      <Paper sx={{ p: 2, mb: 3, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
        <TextField
          placeholder="Search by deal name, code, customer..."
          size="small"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
            )
          }}
          sx={{ minWidth: 280 }}
        />

        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Pipeline</InputLabel>
          <Select
            value={selectedPipelineId}
            label="Pipeline"
            onChange={(e) => { setSelectedPipelineId(Number(e.target.value)); setPage(0); }}
          >
            <MenuItem value={0}>All Pipelines</MenuItem>
            {pipelines.map(p => (
              <MenuItem key={p.id} value={p.id}>{p.pipelineName}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 150 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            label="Status"
            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
          >
            <MenuItem value="">All Statuses</MenuItem>
            <MenuItem value="Open">Open</MenuItem>
            <MenuItem value="Won">Won</MenuItem>
            <MenuItem value="Lost">Lost</MenuItem>
          </Select>
        </FormControl>

        <Box sx={{ flexGrow: 1 }} />

        <Button size="small" variant="outlined" startIcon={<Refresh />} onClick={loadDeals}>
          Refresh
        </Button>
      </Paper>

      {/* Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 1 }}>
        <Table>
          <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
            <TableRow>
              <TableCell>Deal Code & Name</TableCell>
              <TableCell>Customer Account</TableCell>
              <TableCell>Pipeline & Stage</TableCell>
              <TableCell align="right">Deal Value (₹)</TableCell>
              <TableCell align="right">Weighted (₹)</TableCell>
              <TableCell align="center">Win %</TableCell>
              <TableCell>Close Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Loading deals...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : deals.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="text.secondary">
                    No deals found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>
                    Try adjusting your filters or create a new opportunity
                  </Typography>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<Add />}
                    onClick={() => { setActiveDeal(null); setDealModalOpen(true); }}
                  >
                    Create Deal
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              deals.map((d) => (
                <TableRow
                  key={d.id}
                  hover
                  sx={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/ca/crm/deals/${d.id}`)}
                >
                  <TableCell>
                    <Typography variant="subtitle2" fontWeight={700}>
                      {d.dealName}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                      {d.dealCode} • Owner: {d.dealOwnerName || 'Unassigned'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {d.customerName || 'Direct Client'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {d.customerMobile || d.customerEmail || ''}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={d.stageName}
                      size="small"
                      sx={{
                        bgcolor: alpha(d.stageColor || '#2563EB', 0.12),
                        color: d.stageColor || '#2563EB',
                        fontWeight: 700
                      }}
                    />
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.3 }}>
                      {d.pipelineName}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: theme.palette.primary.main }}>
                    ₹{(d.dealValue || 0).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: '#059669' }}>
                    ₹{Math.round(d.weightedValue || 0).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={`${d.winProbability}%`} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {d.expectedCloseDate ? d.expectedCloseDate.split('T')[0] : 'N/A'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={d.status}
                      size="small"
                      color={d.status === 'Won' ? 'success' : d.status === 'Lost' ? 'error' : 'primary'}
                      sx={{ fontWeight: 800 }}
                    />
                  </TableCell>
                  <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => navigate(`/ca/crm/deals/${d.id}`)}>
                        <Visibility fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                      <IconButton size="small" onClick={() => { setActiveDeal(d); setDealModalOpen(true); }}>
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={(e) => handleDelete(d.id, e)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[10, 20, 50, 100]}
        />
      </TableContainer>

      {/* Create / Edit Deal Modal */}
      <DealModal
        open={dealModalOpen}
        onClose={() => setDealModalOpen(false)}
        onSuccess={loadDeals}
        companyId={companyId}
        deal={activeDeal}
        pipelines={pipelines}
        initialPipelineId={selectedPipelineId || pipelines[0]?.id}
      />
    </Box>
  );
}

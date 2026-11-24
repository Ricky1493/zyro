import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Button, Chip, IconButton, Tooltip,
  TextField, MenuItem, Select, FormControl, InputLabel, Grid, alpha, Avatar,
  InputAdornment, Stack
} from '@mui/material';
import { Add, Visibility, Edit, LocationOn, Search, FilterList, PeopleAlt, Today, CheckCircle, Schedule } from '@mui/icons-material';
import { fetchVisits } from '../../redux/slices/visitSlice';

const STATUS_COLORS = {
  'Planned': { bg: 'rgba(99,102,241,0.1)', color: '#6366f1' },
  'In Progress': { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' },
  'Completed': { bg: 'rgba(34,197,94,0.1)', color: '#22c55e' },
  'Cancelled': { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' },
  'Missed': { bg: 'rgba(148,163,184,0.1)', color: '#94a3b8' },
};
const TYPE_COLORS = {
  'Customer Visit': '#3b82f6', 'Dealer Visit': '#8b5cf6', 'Lead Visit': '#f59e0b'
};
const PRIORITY_COLORS = { High: '#ef4444', Urgent: '#dc2626', Medium: '#f59e0b', Low: '#22c55e' };

export default function VisitListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { items, totalCount, loading } = useSelector(s => s.visits);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [searchInput, setSearchInput] = useState('');

  const loadData = () => {
    if (user?.companyId) {
      dispatch(fetchVisits({
        companyId: user.companyId,
        params: { page: page + 1, pageSize: rowsPerPage, status: filters.status }
      }));
    }
  };

  useEffect(() => { loadData(); }, [dispatch, user?.companyId, page, rowsPerPage, filters.status]);

  // Client-side search filter
  const displayItems = searchInput
    ? items.filter(v =>
      v.visitNumber?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.employeeName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.shopOrCompanyName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.visitCustomerName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.routeName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.dealerName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.customerName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      v.purpose?.toLowerCase().includes(searchInput.toLowerCase())
    )
    : items;

  // Quick stats
  const todayStr = new Date().toISOString().split('T')[0];
  const stats = [
    { label: "Today", count: items.filter(v => v.visitDate?.startsWith(todayStr)).length, icon: <Today fontSize="small" />, color: '#6366f1' },
    { label: "In Progress", count: items.filter(v => v.status === 'In Progress').length, icon: <LocationOn fontSize="small" />, color: '#f59e0b' },
    { label: "Completed", count: items.filter(v => v.status === 'Completed').length, icon: <CheckCircle fontSize="small" />, color: '#22c55e' },
    { label: "Planned", count: items.filter(v => v.status === 'Planned').length, icon: <Schedule fontSize="small" />, color: '#3b82f6' },
  ];

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5 }}>Visit Management</Typography>
          <Typography variant="body2" color="text.secondary">Plan and track all field sales visits</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/field-sales/visits/new')} sx={{ borderRadius: 2, fontWeight: 700, px: 3 }}>
          Plan Visit
        </Button>
      </Box>

      {/* Quick Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {stats.map((s, i) => (
          <Grid size={{ xs: 6, sm: 3 }} key={i}>
            <Paper sx={{ p: 2, borderRadius: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, border: `1px solid ${alpha(s.color, 0.15)}` }}>
              <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: alpha(s.color, 0.1), color: s.color }}>{s.icon}</Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1, color: s.color }}>{s.count}</Typography>
                <Typography variant="caption" color="text.secondary">{s.label}</Typography>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 6, md: 5 }}>
            <TextField
              fullWidth size="small" placeholder="Search visits, employees, targets..."
              value={searchInput} onChange={e => setSearchInput(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ color: 'text.disabled' }} /></InputAdornment> }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <FormControl fullWidth size="small" sx={{ minWidth: 180 }}>
              <InputLabel id="visit-status-label">Status</InputLabel>
              <Select
                labelId="visit-status-label"
                value={filters.status}
                onChange={e => { setFilters({ ...filters, status: e.target.value }); setPage(0); }}
                label="Status"
                sx={{ borderRadius: 2 }}
              >
                <MenuItem value="">All Statuses</MenuItem>
                {Object.keys(STATUS_COLORS).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 12, md: 3 }}>
            <Button fullWidth variant="outlined" startIcon={<FilterList />} sx={{ borderRadius: 2 }} onClick={() => { setFilters({ status: '' }); setSearchInput(''); }}>
              Reset
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'rgba(0,0,0,0.025)' }}>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Visit No</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date & Time</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Employee</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Type & Target</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Purpose</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Priority</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 800, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">Loading visits...</Typography>
                </TableCell></TableRow>
              ) : displayItems.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                  <LocationOn sx={{ fontSize: 48, color: 'text.disabled', mb: 1, display: 'block', mx: 'auto' }} />
                  <Typography variant="body1" color="text.secondary" sx={{ fontWeight: 600 }}>No visits found</Typography>
                  <Typography variant="caption" color="text.secondary">Plan your first visit to get started</Typography>
                </TableCell></TableRow>
              ) : displayItems.map(visit => (
                <TableRow key={visit.id} hover sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }} onClick={() => navigate(`/ca/field-sales/visits/${visit.id}`)}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>{visit.visitNumber}</Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{new Date(visit.visitDate).toLocaleDateString('en-IN')}</Typography>
                    <Typography variant="caption" color="text.secondary">{visit.visitTime?.substring(0, 5) || '—'}</Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Avatar sx={{ width: 28, height: 28, fontSize: '0.7rem', fontWeight: 700, bgcolor: '#6366f1' }}>{visit.employeeName?.[0] ?? 'E'}</Avatar>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{visit.employeeName || '—'}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Chip label={visit.visitType} size="small" sx={{ mb: 0.5, bgcolor: alpha(TYPE_COLORS[visit.visitType] || '#6366f1', 0.1), color: TYPE_COLORS[visit.visitType] || '#6366f1', fontWeight: 700, fontSize: '0.7rem' }} />
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      {visit.shopOrCompanyName || visit.visitCustomerName || visit.dealerName || visit.customerName || `${visit.leadFirstName || ''} ${visit.leadLastName || ''}`.trim() || 'N/A'}
                    </Typography>
                    {visit.routeName && (
                      <Typography variant="caption" color="primary.main" sx={{ display: 'block' }}>
                        Route: {visit.routeName}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell><Typography variant="body2">{visit.purpose}</Typography></TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: PRIORITY_COLORS[visit.priority] || '#6366f1' }}>● {visit.priority}</Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={visit.status} size="small"
                      sx={{ bgcolor: STATUS_COLORS[visit.status]?.bg || 'action.selected', color: STATUS_COLORS[visit.status]?.color || 'text.primary', fontWeight: 700, fontSize: '0.7rem' }}
                    />
                  </TableCell>
                  <TableCell align="right" onClick={e => e.stopPropagation()}>
                    <Tooltip title="View Details">
                      <IconButton size="small" onClick={() => navigate(`/ca/field-sales/visits/${visit.id}`)} color="primary"><Visibility fontSize="small" /></IconButton>
                    </Tooltip>
                    {visit.status === 'Planned' && (
                      <Tooltip title="Edit Visit">
                        <IconButton size="small" onClick={() => navigate(`/ca/field-sales/visits/${visit.id}/edit`)}><Edit fontSize="small" /></IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div" count={totalCount} page={page}
          onPageChange={(e, p) => setPage(p)} rowsPerPage={rowsPerPage}
          onRowsPerPageChange={e => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Paper>
    </Box>
  );
}

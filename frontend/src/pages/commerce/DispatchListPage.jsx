import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchDispatches, deleteDispatch } from '../../redux/slices/commerceDispatchSlice';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Chip, InputAdornment, TextField,
  TablePagination, MenuItem, Tooltip, Dialog, DialogContent, DialogActions,
  Button, CircularProgress, Stack, Avatar, alpha, Fade
} from '@mui/material';
import { Search, Visibility, LocalShipping, Delete, FilterList, CheckCircle, Cancel } from '@mui/icons-material';
import { toast } from 'react-hot-toast';

const STATUS_CONFIG = {
  Dispatched: { color: '#00897b', bg: '#e0f2f1' },
  Delivered:  { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled:  { color: '#c62828', bg: '#ffebee' },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { color: '#607d8b', bg: '#f5f5f5' };
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1.2, py: 0.4, borderRadius: 20, bgcolor: cfg.bg, color: cfg.color, fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cfg.color }} />
      {status}
    </Box>
  );
};

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 3, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 160 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 44, height: 44 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function DispatchListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;
  const { dispatches, totalCount, loading } = useSelector(s => s.commerceDispatch);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (companyId) dispatch(fetchDispatches({ companyId, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
  }, [dispatch, companyId, search, statusFilter, page, rowsPerPage]);

  const handleDeleteDispatch = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteDispatch({ companyId, dispatchId: deleteTarget })).unwrap();
      toast.success('Dispatch deleted and inventory restored');
      setDeleteTarget(null);
      dispatch(fetchDispatches({ companyId, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err || 'Failed to delete dispatch');
    } finally {
      setIsDeleting(false);
    }
  };

  const getRecipient = (d) => d.dealerName || d.customerName || 'N/A';

  const totalDispatched = dispatches.filter(d => d.status === 'Dispatched').length;
  const totalDelivered = dispatches.filter(d => d.status === 'Delivered').length;
  const totalCancelled = dispatches.filter(d => d.status === 'Cancelled').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Shipments & Dispatches</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Track all outgoing shipments and delivery status</Typography>
        </Box>
      </Box>

      {/* Stats */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<LocalShipping fontSize="small" />} label="In Transit" value={totalDispatched} color="#00897b" />
        <StatCard icon={<CheckCircle fontSize="small" />} label="Delivered" value={totalDelivered} color="#2e7d32" />
        <StatCard icon={<Cancel fontSize="small" />} label="Cancelled" value={totalCancelled} color="#c62828" />
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <FilterList fontSize="small" sx={{ color: 'text.secondary' }} />
        <TextField size="small" placeholder="Search dispatch no, order no, party…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>, sx: { borderRadius: 2 } }}
          sx={{ flexGrow: 1, minWidth: 220 }}
        />
        <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} sx={{ minWidth: 160 }}>
          <MenuItem value="">All Statuses</MenuItem>
          <MenuItem value="Dispatched">Dispatched</MenuItem>
          <MenuItem value="Delivered">Delivered</MenuItem>
          <MenuItem value="Cancelled">Cancelled</MenuItem>
        </TextField>
        {(search || statusFilter) && (
          <Button size="small" onClick={() => { setSearch(''); setStatusFilter(''); setPage(0); }} sx={{ borderRadius: 2, textTransform: 'none', color: 'error.main' }}>
            Clear
          </Button>
        )}
      </Paper>

      {/* Table */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #004d40 0%, #00695c 100%)' }}>
                {['Dispatch #', 'Order Ref', 'Date', 'Recipient', 'Courier', 'Tracking ID', 'Status', 'Actions'].map(h => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading shipments…</Typography>
                </TableCell></TableRow>
              ) : dispatches.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                  <LocalShipping sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="text.secondary" fontWeight={600}>No shipments found</Typography>
                </TableCell></TableRow>
              ) : dispatches.map((disp, idx) => (
                <TableRow key={disp.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#e0f2f1', 0.3), '&:hover': { bgcolor: alpha('#00897b', 0.04) }, transition: 'background 0.15s' }}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#00695c', cursor: 'pointer' }} onClick={() => navigate(`/ca/commerce/dispatch/${disp.id}`)}>
                      {disp.dispatchNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ color: '#3949ab', fontWeight: 600, cursor: 'pointer' }} onClick={() => navigate(`/ca/commerce/orders/${disp.orderId}`)}>
                      {disp.orderNumber}
                    </Typography>
                  </TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{new Date(disp.dispatchDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Typography></TableCell>
                  <TableCell><Typography variant="body2" fontWeight={500}>{getRecipient(disp)}</Typography></TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{disp.courierName || '—'}</Typography></TableCell>
                  <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'text.secondary' }}>{disp.trackingNumber || '—'}</Typography></TableCell>
                  <TableCell align="center"><StatusBadge status={disp.status} /></TableCell>
                  <TableCell align="center">
                    <Stack direction="row" justifyContent="center" spacing={0.5}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/dispatch/${disp.id}`)} sx={{ color: '#00897b', '&:hover': { bgcolor: alpha('#00897b', 0.08) } }}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {disp.status !== 'Cancelled' && (
                        <Tooltip title="Delete Dispatch">
                          <IconButton size="small" color="error" onClick={() => setDeleteTarget(disp.id)} sx={{ '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha('#e0f2f1', 0.2) }}>
          <TablePagination component="div" count={totalCount} page={page} onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[10, 20, 50]} />
        </Box>
      </Paper>

      {/* Delete Dialog */}
      <Dialog open={!!deleteTarget} onClose={() => !isDeleting && setDeleteTarget(null)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', color: 'white' }}>
          <Typography variant="h6" fontWeight={800}>🗑️ Delete Dispatch Record</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>This action cannot be undone.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1.5 }}>Are you sure you want to delete this dispatch record?</Typography>
          <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#fff3e0', border: '1px solid #ffe0b2' }}>
            <Typography variant="body2" color="#e65100" fontWeight={600}>⚠️ Warning: Shipped quantities will be restored to the order and inventory may be affected.</Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleDeleteDispatch} disabled={isDeleting}
            startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : <Delete />}
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3 }}>
            {isDeleting ? 'Deleting…' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchReturns, updateReturnStatus } from '../../redux/slices/commerceReturnSlice';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Chip, InputAdornment, TextField,
  TablePagination, MenuItem, Tooltip, Dialog, DialogContent, DialogActions,
  CircularProgress, Stack, Avatar, Fade, alpha
} from '@mui/material';
import {
  Add, Search, Visibility, FilterList, HourglassEmpty, CheckCircle, Cancel, Replay, Check, Block
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';

const STATUS_CONFIG = {
  Pending:   { color: '#f57c00', bg: '#fff3e0' },
  Approved:  { color: '#0288d1', bg: '#e1f5fe' },
  Rejected:  { color: '#c62828', bg: '#ffebee' },
  Completed: { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled: { color: '#607d8b', bg: '#f5f5f5' },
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
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 3, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 150 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 44, height: 44 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function ReturnListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;
  const { returns, totalCount, loading } = useSelector(s => s.commerceReturns);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedReturnId, setSelectedReturnId] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (companyId) dispatch(fetchReturns({ companyId, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
  }, [dispatch, companyId, search, statusFilter, page, rowsPerPage]);

  const pending = returns.filter(r => r.status === 'Pending').length;
  const approved = returns.filter(r => r.status === 'Approved').length;
  const completed = returns.filter(r => r.status === 'Completed').length;
  const rejected = returns.filter(r => r.status === 'Rejected').length;

  const openStatusDialog = (returnId, status) => {
    setSelectedReturnId(returnId);
    setTargetStatus(status);
    setRemarks('');
    setStatusDialogOpen(true);
  };

  const handleStatusChangeSubmit = async () => {
    if (!selectedReturnId || !targetStatus) return;
    setIsSubmitting(true);
    try {
      await dispatch(updateReturnStatus({ companyId, id: selectedReturnId, status: targetStatus, remarks })).unwrap();
      toast.success(`Return ${targetStatus.toLowerCase()} successfully`);
      setStatusDialogOpen(false);
      dispatch(fetchReturns({ companyId, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err || 'Failed to update status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDangerous = targetStatus === 'Rejected' || targetStatus === 'Cancelled';
  const dialogGradient = isDangerous
    ? 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)'
    : targetStatus === 'Approved' || targetStatus === 'Completed'
    ? 'linear-gradient(135deg, #1b5e20 0%, #43a047 100%)'
    : 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)';

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Returns</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Process and manage product return requests</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/commerce/returns/new')}
          sx={{
            borderRadius: 2.5, px: 3, py: 1.2, textTransform: 'none', fontWeight: 700,
            background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)',
            boxShadow: '0 4px 16px rgba(57,73,171,0.35)',
            '&:hover': { boxShadow: '0 6px 20px rgba(57,73,171,0.45)', transform: 'translateY(-1px)' },
            transition: 'all 0.2s ease',
          }}>
          Create Return
        </Button>
      </Box>

      {/* Stats */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<HourglassEmpty fontSize="small" />} label="Pending" value={pending} color="#f57c00" />
        <StatCard icon={<Replay fontSize="small" />} label="Approved" value={approved} color="#0288d1" />
        <StatCard icon={<CheckCircle fontSize="small" />} label="Completed" value={completed} color="#2e7d32" />
        <StatCard icon={<Cancel fontSize="small" />} label="Rejected" value={rejected} color="#c62828" />
      </Box>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <FilterList fontSize="small" sx={{ color: 'text.secondary' }} />
        <TextField size="small" placeholder="Search return no, order no…" value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>, sx: { borderRadius: 2 } }}
          sx={{ flexGrow: 1, minWidth: 220 }}
        />
        <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} sx={{ minWidth: 160 }}>
          <MenuItem value="">All Statuses</MenuItem>
          {Object.keys(STATUS_CONFIG).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        {(search || statusFilter) && (
          <Button size="small" onClick={() => { setSearch(''); setStatusFilter(''); setPage(0); }} sx={{ borderRadius: 2, textTransform: 'none', color: 'error.main' }}>Clear</Button>
        )}
      </Paper>

      {/* Table */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Return #', 'Order #', 'Date', 'Reason', 'Total Qty', 'Status', 'Actions'].map(h => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' || h === 'Total Qty' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading returns…</Typography>
                </TableCell></TableRow>
              ) : returns.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <Replay sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="text.secondary" fontWeight={600}>No returns found</Typography>
                </TableCell></TableRow>
              ) : returns.map((ret, idx) => (
                <TableRow key={ret.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab', cursor: 'pointer' }} onClick={() => navigate(`/ca/commerce/returns/${ret.id}`)}>
                      {ret.returnNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ color: '#0288d1', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline' }} onClick={() => navigate(`/ca/commerce/orders/${ret.orderId}`)}>
                      {ret.orderNumber}
                    </Typography>
                  </TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{new Date(ret.returnDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Typography></TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary" sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ret.reason}</Typography></TableCell>
                  <TableCell align="center"><Typography variant="body2" fontWeight={700}>{ret.totalQty}</Typography></TableCell>
                  <TableCell align="center"><StatusBadge status={ret.status} /></TableCell>
                  <TableCell align="center">
                    <Stack direction="row" justifyContent="center" spacing={0.5}>
                      <Tooltip title="View Details">
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/returns/${ret.id}`)} sx={{ color: '#3949ab', '&:hover': { bgcolor: alpha('#3949ab', 0.08) } }}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {ret.status === 'Pending' && (
                        <>
                          <Tooltip title="Approve">
                            <IconButton size="small" onClick={() => openStatusDialog(ret.id, 'Approved')} sx={{ color: '#2e7d32', '&:hover': { bgcolor: alpha('#2e7d32', 0.08) } }}>
                              <Check fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reject">
                            <IconButton size="small" onClick={() => openStatusDialog(ret.id, 'Rejected')} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}>
                              <Block fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                      {ret.status === 'Approved' && (
                        <Tooltip title="Mark Completed">
                          <IconButton size="small" onClick={() => openStatusDialog(ret.id, 'Completed')} sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}>
                            <CheckCircle fontSize="small" />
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
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha('#f0f4ff', 0.3) }}>
          <TablePagination component="div" count={totalCount} page={page} onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage} onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[10, 20, 50]} />
        </Box>
      </Paper>

      {/* ── Status Dialog ── */}
      <Dialog open={statusDialogOpen} onClose={() => !isSubmitting && setStatusDialogOpen(false)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: dialogGradient, color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
            {targetStatus === 'Rejected' ? '❌ Reject Return' : targetStatus === 'Approved' ? '✅ Approve Return' : targetStatus === 'Completed' ? '📦 Mark Completed' : `→ ${targetStatus}`}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            {isDangerous ? 'This action will reject the return permanently.' : 'Confirm this status transition.'}
          </Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 2.5 }}>
            You are changing the status to <strong style={{ color: '#1a1a2e' }}>{targetStatus}</strong>.
            {targetStatus === 'Approved' && ' Approving this return will automatically issue a ledger credit note.'}
            {targetStatus === 'Completed' && ' Completing this return will restock inventory (if condition is Intact/Opened).'}
          </Typography>
          <TextField
            label="Remarks (Optional)"
            fullWidth multiline rows={3}
            value={remarks} onChange={(e) => setRemarks(e.target.value)}
            disabled={isSubmitting}
            placeholder="Add notes about this status change…"
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setStatusDialogOpen(false)} disabled={isSubmitting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>
            Cancel
          </Button>
          <Button variant="contained" color={isDangerous ? 'error' : 'primary'} onClick={handleStatusChangeSubmit} disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: dialogGradient, boxShadow: 'none' }}>
            {isSubmitting ? 'Updating…' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

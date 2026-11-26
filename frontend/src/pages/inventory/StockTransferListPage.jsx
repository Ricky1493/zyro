import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Chip, Dialog, DialogContent, DialogActions, Avatar, Stack, alpha, Fade, CircularProgress } from '@mui/material';
import { Add, Delete, SwapHoriz, AssignmentTurnedIn, PendingActions } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 1, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function StockTransferListPage() {
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector(state => state.caAuth);
  const navigate = useNavigate();

  // Dialog State
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [transferToDelete, setTransferToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadTransfers = () => {
    if (user?.companyId) {
      setLoading(true);
      api.get(`/companies/${user.companyId}/inventory/transfers`)
        .then(res => setTransfers(res.data.data.items || []))
        .catch(err => {
          console.error(err);
          toast.error("Failed to load transfers");
        })
        .finally(() => setLoading(false));
    }
  };

  useEffect(() => {
    loadTransfers();
  }, [user]);

  const promptDelete = (transfer) => {
    setTransferToDelete(transfer);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!transferToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/companies/${user.companyId}/inventory/transfers/${transferToDelete.id}`);
      toast.success("Transfer deleted successfully");
      loadTransfers();
      setDeleteDialogOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to delete transfer");
    } finally {
      setIsDeleting(false);
    }
  };

  const completedCount = transfers.filter(t => t.status === 'Completed').length;
  const pendingCount = transfers.filter(t => t.status === 'Pending').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Stock Transfers</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Move inventory between warehouses securely.</Typography>
        </Box>
        <Box>
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/inventory/transfers/new')} sx={{ borderRadius: 1.5, px: 3, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            New Transfer
          </Button>
        </Box>
      </Box>

      {/* ── Stats ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<SwapHoriz />} label="Total Transfers" value={transfers.length} color="#3949ab" />
        <StatCard icon={<AssignmentTurnedIn />} label="Completed" value={completedCount} color="#2e7d32" />
        <StatCard icon={<PendingActions />} label="Pending" value={pendingCount} color="#f57c00" />
      </Box>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Date', 'Transfer #', 'From Warehouse', 'To Warehouse', 'Status', 'Actions'].map((h, i) => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading stock transfers…</Typography></TableCell></TableRow>
              ) : transfers.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 8 }}><SwapHoriz sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No transfers found</Typography></TableCell></TableRow>
              ) : (
                transfers.map((t, idx) => (
                  <TableRow key={t.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 500 }}>{new Date(t.transferDate).toLocaleDateString()}</Typography></TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{t.transferNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{t.fromWarehouse}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{t.toWarehouse}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={t.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: t.status === 'Completed' ? alpha('#2e7d32', 0.1) : alpha('#f57c00', 0.1), color: t.status === 'Completed' ? '#2e7d32' : '#f57c00' }} />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => promptDelete(t)} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} maxWidth="sm" fullWidth TransitionComponent={Fade} PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>⚠️ Delete Transfer & Reverse Stock</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>This action is critical and will modify inventory balances.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1, fontSize: '1.05rem' }}>
            Are you sure you want to delete transfer <strong style={{ color: '#1a1a2e' }}>{transferToDelete?.transferNumber}</strong>?
          </Typography>
          <Typography variant="body2" color="error.main">
            Warning: The items transferred will be removed from the destination warehouse and placed back into the source warehouse immediately.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting} startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null} sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', boxShadow: 'none' }}>
            {isDeleting ? 'Reversing...' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

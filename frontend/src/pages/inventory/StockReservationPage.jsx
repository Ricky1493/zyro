import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, IconButton, Tooltip, TextField, MenuItem,
  Dialog, DialogContent, DialogActions, Button, CircularProgress, alpha, Fade
} from '@mui/material';
import { LockOpen, Refresh, Security } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { inventoryService } from '../../services/inventoryServices';

const statusColor = {
  Reserved: { bg: alpha('#f57c00', 0.1), color: '#e65100' },
  Released: { bg: alpha('#2e7d32', 0.1), color: '#2e7d32' },
  Cancelled: { bg: alpha('#9e9e9e', 0.1), color: '#616161' },
  Partial: { bg: alpha('#0288d1', 0.1), color: '#0288d1' },
};

export default function StockReservationPage() {
  const { user } = useSelector(state => state.caAuth);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Reserved');
  const [releaseDialog, setReleaseDialog] = useState(null);
  const [releasing, setReleasing] = useState(false);

  const loadReservations = () => {
    if (!user?.companyId) return;
    setLoading(true);
    inventoryService.getReservations(user.companyId, { status: statusFilter })
      .then(res => setReservations(res.data.data.items || []))
      .catch(err => {
        console.error(err);
        toast.error('Failed to load reservations');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReservations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, statusFilter]);

  const handleRelease = async () => {
    if (!releaseDialog) return;
    setReleasing(true);
    try {
      await inventoryService.releaseStock(user.companyId, {
        orderId: releaseDialog.orderId,
        referenceNumber: releaseDialog.referenceNumber || releaseDialog.orderNumber,
        warehouseId: releaseDialog.warehouseId,
        releaseStatus: 'Released',
        items: [{
          productId: releaseDialog.productId,
          variantId: releaseDialog.variantId || null,
          quantity: releaseDialog.reservedQty,
        }],
      });
      toast.success(`Released ${releaseDialog.reservedQty} units of ${releaseDialog.productName}`);
      setReleaseDialog(null);
      loadReservations();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to release reservation');
    } finally {
      setReleasing(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      {/* ── Page Header ── */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Stock Reservations</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Track and manage inventory locked for active orders.</Typography>
        </Box>
        <Box display="flex" gap={2} alignItems="center">
          <TextField
            select
            size="small"
            label="Filter Status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            sx={{ minWidth: 160, bgcolor: 'white', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          >
            <MenuItem value="">All Reservations</MenuItem>
            <MenuItem value="Reserved">Active Reserved</MenuItem>
            <MenuItem value="Released">Released</MenuItem>
            <MenuItem value="Cancelled">Cancelled</MenuItem>
          </TextField>
          <Button variant="contained" onClick={loadReservations} disabled={loading} startIcon={<Refresh />} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none', px: 3, height: 40 }}>
            Refresh
          </Button>
        </Box>
      </Box>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
              <TableRow>
                {['Order #', 'Ref #', 'Warehouse', 'Product', 'Reserved', 'Released', 'Net Available', 'Status', 'Action'].map((h) => (
                  <TableCell key={h} align={h.includes('Available') || h.includes('Reserved') || h.includes('Released') || h === 'Action' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading reservations…</Typography></TableCell></TableRow>
              ) : reservations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                    <Security sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary" fontWeight={600}>No reservations found {statusFilter && `with status "${statusFilter}"`}</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                reservations.map((item, idx) => {
                  const style = statusColor[item.status] || statusColor.Cancelled;
                  return (
                    <TableRow key={item.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{item.orderNumber || item.orderId}</Typography></TableCell>
                      <TableCell><Typography variant="caption" sx={{ fontWeight: 600 }}>{item.referenceNumber || '—'}</Typography></TableCell>
                      <TableCell><Typography variant="body2" fontWeight={600}>{item.warehouseName}</Typography></TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{item.productName}</Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: '0.7rem', fontWeight: 600 }}>{item.sku}</Typography>
                      </TableCell>
                      <TableCell align="center"><Typography variant="body2" sx={{ fontWeight: 800, color: '#e65100' }}>{item.reservedQty}</Typography></TableCell>
                      <TableCell align="center"><Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>{item.releasedQty}</Typography></TableCell>
                      <TableCell align="center">
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#2e7d32', bgcolor: alpha('#2e7d32', 0.08), display: 'inline-block', px: 1.5, py: 0.5, borderRadius: 1 }}>{item.availableStock ?? '—'}</Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={item.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: style.bg, color: style.color, borderRadius: 1.5 }} />
                      </TableCell>
                      <TableCell align="center">
                        {item.status === 'Reserved' && (
                          <Tooltip title="Release Reservation Manually">
                            <IconButton size="small" onClick={() => setReleaseDialog(item)} sx={{ color: '#ed6c02', '&:hover': { bgcolor: alpha('#ed6c02', 0.08) } }}>
                              <LockOpen fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* ── Release Confirmation Dialog ── */}
      <Dialog open={!!releaseDialog} onClose={() => !releasing && setReleaseDialog(null)} maxWidth="sm" fullWidth TransitionComponent={Fade} PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #e65100 0%, #ff9800 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>🔓 Release Stock Reservation</Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>This will make the stock available for other orders.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1.5, fontSize: '1.05rem' }}>
            Are you sure you want to release <strong>{releaseDialog?.reservedQty} units</strong> of <strong style={{ color: '#1a1a2e' }}>{releaseDialog?.productName}</strong>?
          </Typography>
          <Typography variant="body2" sx={{ p: 2, bgcolor: alpha('#ff9800', 0.1), borderRadius: 2, color: '#e65100', fontWeight: 600 }}>
            Order Ref: {releaseDialog?.orderNumber}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setReleaseDialog(null)} disabled={releasing} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3, borderColor: '#e65100', color: '#e65100' }}>Cancel</Button>
          <Button onClick={handleRelease} disabled={releasing} variant="contained" startIcon={releasing ? <CircularProgress size={16} color="inherit" /> : <LockOpen />} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #e65100 0%, #ff9800 100%)', boxShadow: 'none' }}>
            {releasing ? 'Releasing...' : 'Confirm Release'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

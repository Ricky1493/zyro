import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchReturnDetails, updateReturnStatus, clearCurrentReturn } from '../../redux/slices/commerceReturnSlice';
import {
  Box, Typography, Grid, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip, IconButton,
  Dialog, DialogContent, DialogActions, TextField, Card, CardContent, CircularProgress,
  Stack, Avatar, alpha, Fade
} from '@mui/material';
import { ArrowBack, Check, Cancel, Receipt, AssignmentReturn, Inventory2, Storefront } from '@mui/icons-material';
import { toast } from 'react-hot-toast';

const STATUS_CONFIG = {
  Pending:   { color: '#f57c00', bg: '#fff3e0' },
  Approved:  { color: '#0288d1', bg: '#e1f5fe' },
  Rejected:  { color: '#c62828', bg: '#ffebee' },
  Completed: { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled: { color: '#607d8b', bg: '#f5f5f5' },
};

const InfoRow = ({ label, value, color }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2 }}>
    <Typography variant="caption" sx={{ color: 'text.disabled', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4, fontSize: '0.67rem' }}>{label}</Typography>
    <Typography variant="body2" sx={{ fontWeight: 600, color: color || 'text.primary' }}>{value || '—'}</Typography>
  </Box>
);

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function ReturnDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const { currentReturn, loading } = useSelector(state => state.commerceReturns);

  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (companyId && id) {
      dispatch(fetchReturnDetails({ companyId, id }));
    }
    return () => {
      dispatch(clearCurrentReturn());
    };
  }, [dispatch, companyId, id]);

  const openStatusChangeDialog = (status) => {
    setTargetStatus(status);
    setRemarks('');
    setStatusDialogOpen(true);
  };

  const handleStatusChangeSubmit = async () => {
    setIsSubmitting(true);
    try {
      await dispatch(updateReturnStatus({
        companyId,
        id,
        status: targetStatus,
        remarks: remarks
      })).unwrap();
      
      toast.success(`Return status updated to ${targetStatus}`);
      setStatusDialogOpen(false);
      dispatch(fetchReturnDetails({ companyId, id }));
    } catch (err) {
      toast.error(err || 'Failed to update return status');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} />
        <Typography color="text.secondary">Loading return details…</Typography>
      </Box>
    );
  }

  if (!currentReturn) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">Return record not found</Typography>
        <Button onClick={() => navigate('/ca/commerce/returns')} sx={{ mt: 2 }} variant="outlined">Back to Returns</Button>
      </Box>
    );
  }

  const isDangerous = targetStatus === 'Rejected' || targetStatus === 'Cancelled';
  const dialogGradient = isDangerous
    ? 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)'
    : targetStatus === 'Approved' || targetStatus === 'Completed'
    ? 'linear-gradient(135deg, #1b5e20 0%, #43a047 100%)'
    : 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)';

  const STATUS_CFG = STATUS_CONFIG[currentReturn.status] || { color: '#607d8b', bg: '#f5f5f5' };

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #4a148c 0%, #6a1b9a 60%, #7b1fa2 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 4,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/commerce/returns')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          All Returns
        </Button>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 0.5 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
                {currentReturn.returnNumber}
              </Typography>
              <Box sx={{ px: 1.5, py: 0.5, borderRadius: 20, bgcolor: STATUS_CFG.bg, color: STATUS_CFG.color, fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: STATUS_CFG.color }} />
                {currentReturn.status}
              </Box>
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              Created on {new Date(currentReturn.returnDate).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            {currentReturn.status === 'Pending' && (
              <>
                <Button variant="contained" color="success" startIcon={<Check />} onClick={() => openStatusChangeDialog('Approved')}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#43a047', '&:hover': { bgcolor: '#388e3c' } }}>
                  Approve Return
                </Button>
                <Button variant="outlined" color="error" startIcon={<Cancel />} onClick={() => openStatusChangeDialog('Rejected')}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: '#ffcdd2', borderColor: 'rgba(255,205,210,0.4)', '&:hover': { bgcolor: 'rgba(239,154,154,0.15)', borderColor: '#ef9a9a' } }}>
                  Reject Return
                </Button>
              </>
            )}
            {currentReturn.status === 'Approved' && (
              <Button variant="contained" color="success" startIcon={<Check />} onClick={() => openStatusChangeDialog('Completed')}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#43a047', '&:hover': { bgcolor: '#388e3c' } }}>
                Mark Completed
              </Button>
            )}
          </Stack>
        </Box>

        {/* Quick Summary Strip */}
        <Box sx={{ display: 'flex', gap: 4, mt: 3, flexWrap: 'wrap' }}>
          {[
            { label: 'Associated Order', value: currentReturn.orderNumber },
            { label: 'Total Quantity', value: currentReturn.totalQty },
            { label: 'Requested By', value: currentReturn.createdBy },
          ].map(item => (
            <Box key={item.label}>
              <Typography variant="caption" sx={{ opacity: 0.65, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{item.label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'white' }}>{item.value}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* ── Content Grid ── */}
      <Box sx={{ p: { xs: 2, md: 4 }, mt: -2 }}>
        <Grid container spacing={3}>
          
          <Grid item xs={12} md={5}>
            <SectionCard title="Return Overview" icon={<AssignmentReturn fontSize="small" />} accent="#6a1b9a">
              <Stack spacing={2.5}>
                <InfoRow label="Reason for Return" value={currentReturn.reason} />
                <Grid container spacing={2}>
                  <Grid item xs={6}><InfoRow label="Total Quantity Returned" value={currentReturn.totalQty} color="#6a1b9a" /></Grid>
                  <Grid item xs={6}><InfoRow label="Requested By User ID" value={currentReturn.createdBy} /></Grid>
                </Grid>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                  <Typography variant="caption" sx={{ color: 'text.disabled', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4, fontSize: '0.67rem' }}>Remarks / History</Typography>
                  <Box sx={{ bgcolor: alpha('#6a1b9a', 0.04), p: 1.5, borderRadius: 2, border: '1px solid', borderColor: alpha('#6a1b9a', 0.1) }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line', color: 'text.secondary' }}>
                      {currentReturn.remarks || 'No remarks added.'}
                    </Typography>
                  </Box>
                </Box>
                <Button variant="outlined" onClick={() => navigate(`/ca/commerce/orders/${currentReturn.orderId}`)}
                  sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600, py: 1, borderColor: '#6a1b9a', color: '#6a1b9a', mt: 1 }}>
                  View Original Order
                </Button>
              </Stack>
            </SectionCard>
          </Grid>

          {/* Returned Items */}
          <Grid item xs={12} md={7}>
            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', height: '100%' }}>
              <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha('#1a237e', 0.03) }}>
                <Avatar sx={{ bgcolor: alpha('#1a237e', 0.1), color: '#1a237e', width: 32, height: 32 }}><Inventory2 fontSize="small" /></Avatar>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>Returned Items</Typography>
              </Box>
              <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                <TableContainer>
                  <Table>
                    <TableHead sx={{ background: 'rgba(0,0,0,0.02)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.5 }}>Product</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.5 }}>Variant & SKU</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.5 }}>Condition</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.5 }}>Returned Qty</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {currentReturn.items?.map((item, idx) => (
                        <TableRow key={item.id} sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f3e5f5', 0.4), '&:hover': { bgcolor: alpha('#6a1b9a', 0.03) } }}>
                          <TableCell sx={{ fontWeight: 600, py: 1.5 }}>{item.productName}</TableCell>
                          <TableCell sx={{ py: 1.5 }}>
                            <Typography variant="body2">{item.variantName || '—'}</Typography>
                            <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.disabled' }}>{item.sku}</Typography>
                          </TableCell>
                          <TableCell sx={{ py: 1.5 }}>
                            <Chip size="small" label={item.condition} variant="outlined" sx={{ borderRadius: 1.5, fontSize: '0.7rem', fontWeight: 600 }} />
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, fontSize: '1.05rem', color: '#6a1b9a', py: 1.5 }}>
                            {item.quantityReturned}
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!currentReturn.items || currentReturn.items.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={4} align="center" sx={{ py: 6, color: 'text.secondary' }}>No items found.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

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

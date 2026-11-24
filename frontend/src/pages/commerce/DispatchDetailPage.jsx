import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchDispatchDetails, clearDispatchDetail, deleteDispatch } from '../../redux/slices/commerceDispatchSlice';
import {
  Box, Typography, Grid, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, IconButton, Card, CardContent, CircularProgress,
  Dialog, DialogContent, DialogActions, Stack, Avatar, alpha, Fade
} from '@mui/material';
import { ArrowBack, LocalShipping, Receipt, Delete, Info, Person, Inventory2 } from '@mui/icons-material';
import { toast } from 'react-hot-toast';

const STATUS_CONFIG = {
  Dispatched: { color: '#00897b', bg: '#e0f2f1' },
  Delivered:  { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled:  { color: '#c62828', bg: '#ffebee' },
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

export default function DispatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const { dispatchDetail, dispatchDetailLoading } = useSelector(state => state.commerceDispatch);
  
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (companyId && id) {
      dispatch(fetchDispatchDetails({ companyId, id }));
    }
    return () => {
      dispatch(clearDispatchDetail());
    };
  }, [dispatch, companyId, id]);

  const handleDeleteDispatch = async () => {
    setIsDeleting(true);
    try {
      await dispatch(deleteDispatch({ companyId, dispatchId: dispatchDetail.id })).unwrap();
      toast.success("Dispatch deleted successfully");
      navigate('/ca/commerce/dispatch');
    } catch (err) {
      toast.error(err || "Failed to delete dispatch");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  if (dispatchDetailLoading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} />
        <Typography color="text.secondary">Loading shipment details…</Typography>
      </Box>
    );
  }

  if (!dispatchDetail) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">Dispatch record not found</Typography>
        <Button onClick={() => navigate('/ca/commerce/dispatch')} sx={{ mt: 2 }} variant="outlined">Back to Dispatches</Button>
      </Box>
    );
  }

  const getRecipientLabel = () => dispatchDetail.dealerName || dispatchDetail.customerName || 'N/A';
  const STATUS_CFG = STATUS_CONFIG[dispatchDetail.status] || { color: '#607d8b', bg: '#f5f5f5' };

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #004d40 0%, #00695c 60%, #00897b 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 4,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/commerce/dispatch')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          All Dispatches
        </Button>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 0.5 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
                {dispatchDetail.dispatchNumber}
              </Typography>
              <Box sx={{ px: 1.5, py: 0.5, borderRadius: 20, bgcolor: STATUS_CFG.bg, color: STATUS_CFG.color, fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: STATUS_CFG.color }} />
                {dispatchDetail.status}
              </Box>
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              Dispatched on {new Date(dispatchDetail.dispatchDate).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5}>
            {dispatchDetail.status !== 'Cancelled' && (
              <Button variant="outlined" color="error" startIcon={<Delete />} onClick={() => setDeleteDialogOpen(true)}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: '#ffcdd2', borderColor: 'rgba(255,205,210,0.4)', '&:hover': { bgcolor: 'rgba(239,154,154,0.15)', borderColor: '#ef9a9a' } }}>
                Delete Dispatch
              </Button>
            )}
          </Stack>
        </Box>

        {/* Quick Summary Strip */}
        <Box sx={{ display: 'flex', gap: 4, mt: 3, flexWrap: 'wrap' }}>
          {[
            { label: 'Recipient', value: getRecipientLabel() },
            { label: 'Courier', value: dispatchDetail.courierName || 'N/A' },
            { label: 'Tracking ID', value: dispatchDetail.trackingNumber || 'N/A' },
            { label: 'Order Number', value: dispatchDetail.orderNumber },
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
          
          <Grid item xs={12} md={6}>
            <SectionCard title="Shipment Details" icon={<LocalShipping fontSize="small" />} accent="#00897b">
              <Grid container spacing={2.5}>
                <Grid item xs={6}><InfoRow label="Courier Partner" value={dispatchDetail.courierName} /></Grid>
                <Grid item xs={6}><InfoRow label="Tracking ID / AWB" value={dispatchDetail.trackingNumber} color="#00695c" /></Grid>
                <Grid item xs={12}><InfoRow label="Recipient Party" value={getRecipientLabel()} /></Grid>
                <Grid item xs={12}><InfoRow label="Source Warehouse" value={dispatchDetail.warehouseName || 'Default Warehouse'} /></Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Typography variant="caption" sx={{ color: 'text.disabled', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.4, fontSize: '0.67rem' }}>Remarks</Typography>
                    <Box sx={{ bgcolor: alpha('#00897b', 0.04), p: 1.5, borderRadius: 2, border: '1px solid', borderColor: alpha('#00897b', 0.1) }}>
                      <Typography variant="body2" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>
                        {dispatchDetail.remarks || 'No remarks provided.'}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </SectionCard>
          </Grid>

          <Grid item xs={12} md={6}>
            <SectionCard title="Linked Sales Order" icon={<Receipt fontSize="small" />} accent="#3949ab">
              <Stack spacing={3} sx={{ height: '100%', justifyContent: 'space-between' }}>
                <Grid container spacing={2.5}>
                  <Grid item xs={6}><InfoRow label="Order Number" value={dispatchDetail.orderNumber} color="#3949ab" /></Grid>
                  <Grid item xs={6}><InfoRow label="Order Date" value={new Date(dispatchDetail.orderDate).toLocaleDateString('en-IN')} /></Grid>
                  <Grid item xs={12}><InfoRow label="Order Type" value={dispatchDetail.orderType} /></Grid>
                </Grid>
                <Button variant="outlined" onClick={() => navigate(`/ca/commerce/orders/${dispatchDetail.orderId}`)}
                  sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600, py: 1, borderColor: '#3949ab', color: '#3949ab' }}>
                  View Full Sales Order
                </Button>
              </Stack>
            </SectionCard>
          </Grid>

          {/* Checklist of Dispatched Items */}
          <Grid item xs={12}>
            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', mt: 1 }}>
              <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha('#1a237e', 0.03) }}>
                <Avatar sx={{ bgcolor: alpha('#1a237e', 0.1), color: '#1a237e', width: 32, height: 32 }}><Inventory2 fontSize="small" /></Avatar>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>Dispatched Items Checklist</Typography>
              </Box>
              <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                <TableContainer>
                  <Table>
                    <TableHead sx={{ background: 'rgba(0,0,0,0.02)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary' }}>Product SKU</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary' }}>Product Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary' }}>Variant Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary' }} align="right">Qty Dispatched</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {dispatchDetail.items?.map((item, idx) => (
                        <TableRow key={item.id} sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#00897b', 0.02) }}>
                          <TableCell sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>{item.sku || 'N/A'}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                          <TableCell color="text.secondary">{item.variantName || '—'}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, fontSize: '1.05rem', color: '#00695c' }}>
                            {item.quantityDispatched}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {/* ── Delete Dialog ── */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', color: 'white' }}>
          <Typography variant="h6" fontWeight={800}>🗑️ Delete Dispatch Record</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.5 }}>This action will restore order quantities.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary">
            Are you sure you want to delete this dispatch? The shipped quantities will be restored to the order and inventory may be updated.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>
            Go Back
          </Button>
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

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchOrderDetails, updateOrderStatus, clearOrderDetail } from '../../redux/slices/commerceOrderSlice';
import { deleteDispatch } from '../../redux/slices/commerceDispatchSlice';
import {
  Box, Typography, Grid, Button, Tab, Tabs, Chip, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  Dialog, DialogContent, DialogActions, TextField, List, ListItem, IconButton,
  CircularProgress, Avatar, alpha, Fade, Stack, Card, CardContent
} from '@mui/material';
import {
  Edit, Check, Cancel, LocalShipping, ArrowBack, Receipt, Delete,
  Block, AccountCircle, Business, LocationOn, Assignment, Inventory2, Bolt
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import { shippingService } from '../../services/apiServices';
import ShiprocketBookingModal from './ShiprocketBookingModal';
import ShiprocketTrackingModal from './ShiprocketTrackingModal';
import VamashipBookingModal from './VamashipBookingModal';
import VamashipTrackingModal from './VamashipTrackingModal';

// ── Status config ──────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  Draft:                { color: '#78909c', bg: '#eceff1' },
  New:                  { color: '#1976d2', bg: '#e3f2fd' },
  'Pending Approval':   { color: '#f57c00', bg: '#fff3e0' },
  Approved:             { color: '#388e3c', bg: '#e8f5e9' },
  Processing:           { color: '#0288d1', bg: '#e1f5fe' },
  'Partially Dispatched': { color: '#f57c00', bg: '#fff8e1' },
  Dispatched:           { color: '#00897b', bg: '#e0f2f1' },
  Delivered:            { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled:            { color: '#c62828', bg: '#ffebee' },
  Rejected:             { color: '#ad1457', bg: '#fce4ec' },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { color: '#607d8b', bg: '#f5f5f5' };
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.7,
      px: 1.8, py: 0.6, borderRadius: 20,
      bgcolor: cfg.bg, color: cfg.color,
      fontSize: '0.78rem', fontWeight: 700,
    }}>
      <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: cfg.color }} />
      {status}
    </Box>
  );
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

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;
  const { orderDetail, orderDetailLoading } = useSelector(s => s.commerceOrder);

  const [tabIndex, setTabIndex] = useState(0);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingDispatchId, setDeletingDispatchId] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [shiprocketBookingOpen, setShiprocketBookingOpen] = useState(false);
  const [vamashipBookingOpen, setVamashipBookingOpen] = useState(false);
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [vamashipTrackingOpen, setVamashipTrackingOpen] = useState(false);
  const [activeTrackingAwb, setActiveTrackingAwb] = useState('');
  const [smartDispatching, setSmartDispatching] = useState(false);

  useEffect(() => {
    if (companyId && id) dispatch(fetchOrderDetails({ companyId, id }));
    return () => dispatch(clearOrderDetail());
  }, [dispatch, companyId, id]);

  const handleSmartDispatch = async () => {
    setSmartDispatching(true);
    try {
      const res = await shippingService.smartDispatch(companyId, { orderId: Number(id) });
      if (res.data?.success) {
        const d = res.data.data;
        toast.success(
          d?.failoverTriggered
            ? `Auto-dispatched via ${d.providerUsed} (Failover active)! AWB: ${d.awbCode}`
            : `Auto-dispatched successfully via ${d.providerUsed}! AWB: ${d.awbCode}`,
          { duration: 5000 }
        );
        dispatch(fetchOrderDetails({ companyId, id }));
      } else {
        toast.error(res.data?.message || 'Smart Dispatch failed across all configured gateways');
      }
    } catch (err) {
      console.error('Smart dispatch error:', err);
      toast.error(err.response?.data?.message || 'Smart Dispatch error');
    } finally {
      setSmartDispatching(false);
    }
  };

  const openStatusChangeDialog = (status) => { setTargetStatus(status); setRemarks(''); setStatusDialogOpen(true); };

  const handleStatusChangeSubmit = async () => {
    setIsSubmitting(true);
    try {
      await dispatch(updateOrderStatus({ companyId, id, status: targetStatus, remarks })).unwrap();
      toast.success(`Order status updated to ${targetStatus}`);
      setStatusDialogOpen(false);
      dispatch(fetchOrderDetails({ companyId, id }));
    } catch (err) {
      toast.error(err || 'Failed to update status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDispatch = async () => {
    setIsDeleting(true);
    try {
      await dispatch(deleteDispatch({ companyId, dispatchId: deletingDispatchId })).unwrap();
      toast.success('Dispatch deleted and inventory restored');
      setDeleteDialogOpen(false);
      dispatch(fetchOrderDetails({ companyId, id }));
    } catch (err) {
      toast.error(err || 'Failed to delete dispatch');
    } finally {
      setIsDeleting(false);
    }
  };

  if (orderDetailLoading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} />
        <Typography color="text.secondary">Loading order details…</Typography>
      </Box>
    );
  }

  if (!orderDetail) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">Order not found</Typography>
        <Button onClick={() => navigate('/ca/commerce/orders')} sx={{ mt: 2 }} variant="outlined">Back to Orders</Button>
      </Box>
    );
  }

  const isDealer = orderDetail.orderType === 'Dealer Order';
  const partnerName = isDealer ? orderDetail.dealerName : orderDetail.customerName;
  const partnerCode = isDealer ? orderDetail.dealerCode : orderDetail.customerCode;
  const partnerMobile = isDealer ? orderDetail.dealerMobile : orderDetail.customerMobile;
  const partnerEmail = isDealer ? orderDetail.dealerEmail : orderDetail.customerEmail;

  const isDangerous = targetStatus === 'Cancelled' || targetStatus === 'Rejected';
  const dialogGradient = isDangerous
    ? 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)'
    : targetStatus === 'Approved' || targetStatus === 'Delivered'
    ? 'linear-gradient(135deg, #1b5e20 0%, #43a047 100%)'
    : 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)';

  const STATUS_CFG = STATUS_CONFIG[orderDetail.orderStatus] || { color: '#607d8b', bg: '#f5f5f5' };

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh' }}>

      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 4,
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/commerce/orders')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          All Orders
        </Button>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 0.5 }}>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
                {orderDetail.orderNumber}
              </Typography>
              <Box sx={{ px: 1.5, py: 0.5, borderRadius: 20, bgcolor: STATUS_CFG.bg, color: STATUS_CFG.color, fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: STATUS_CFG.color }} />
                {orderDetail.orderStatus}
              </Box>
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.75 }}>
              Placed on {new Date(orderDetail.orderDate).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })} · via {orderDetail.orderSource}
            </Typography>
          </Box>

          {/* Action Buttons */}
          <Stack direction="row" spacing={1.5} flexWrap="wrap">
            {['Draft', 'New', 'Pending Approval'].includes(orderDetail.orderStatus) && (
              <Button variant="outlined" startIcon={<Edit />} onClick={() => navigate(`/ca/commerce/orders/${orderDetail.id}/edit`)}
                sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', textTransform: 'none', fontWeight: 600, borderRadius: 2.5, '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: 'white' } }}>
                Edit
              </Button>
            )}
            {['New', 'Pending Approval', 'Draft'].includes(orderDetail.orderStatus) && ['Company Admin', 'Order Executive'].includes(user?.roleName) && (
              <>
                <Button variant="contained" color="success" startIcon={<Check />} onClick={() => openStatusChangeDialog('Approved')}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#43a047', '&:hover': { bgcolor: '#388e3c' } }}>
                  Approve
                </Button>
                <Button variant="outlined" color="error" startIcon={<Block />} onClick={() => openStatusChangeDialog('Rejected')}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: '#ef9a9a', borderColor: '#ef9a9a', '&:hover': { bgcolor: 'rgba(239,154,154,0.1)' } }}>
                  Reject
                </Button>
              </>
            )}
            {['Approved', 'Processing', 'Partially Dispatched'].includes(orderDetail.orderStatus) && (
              <>
                <Button variant="contained" disabled={smartDispatching}
                  startIcon={smartDispatching ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <Bolt />}
                  onClick={handleSmartDispatch}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#0284c7', '&:hover': { bgcolor: '#0369a1' } }}>
                  {smartDispatching ? 'Routing…' : '⚡ Smart Dispatch'}
                </Button>
                <Button variant="contained" startIcon={<LocalShipping />} onClick={() => setVamashipBookingOpen(true)}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}>
                  🚢 Ship with Vamaship
                </Button>
                <Button variant="contained" startIcon={<LocalShipping />} onClick={() => setShiprocketBookingOpen(true)}
                  sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5, bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' } }}>
                  🚀 Ship with Shiprocket
                </Button>
                <Button variant="outlined" startIcon={<LocalShipping />} onClick={() => navigate(`/ca/commerce/dispatch/new?orderId=${orderDetail.id}`)}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: 'white', borderColor: 'rgba(255,255,255,0.4)', '&:hover': { bgcolor: 'rgba(255,255,255,0.1)', borderColor: 'white' } }}>
                  Manual Dispatch
                </Button>
              </>
            )}
            {orderDetail.orderStatus === 'Dispatched' && ['Company Admin', 'Order Executive'].includes(user?.roleName) && (
              <Button variant="contained" color="success" startIcon={<Check />} onClick={() => openStatusChangeDialog('Delivered')}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2.5 }}>
                Mark Delivered
              </Button>
            )}
            {orderDetail.orderStatus === 'Delivered' && ['Company Admin', 'Order Executive'].includes(user?.roleName) && (
              <Button variant="outlined" startIcon={<Receipt />} onClick={() => navigate(`/ca/commerce/returns/new?orderId=${orderDetail.id}`)}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: '#fff8e1', borderColor: 'rgba(255,248,225,0.5)', '&:hover': { bgcolor: 'rgba(255,248,225,0.1)' } }}>
                Initiate Return
              </Button>
            )}
            {!['Cancelled', 'Rejected', 'Delivered', 'Dispatched'].includes(orderDetail.orderStatus) && (
              <Button variant="outlined" startIcon={<Cancel />} onClick={() => openStatusChangeDialog('Cancelled')}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2.5, color: '#ef9a9a', borderColor: '#ef9a9a', '&:hover': { bgcolor: 'rgba(239,154,154,0.1)' } }}>
                Cancel
              </Button>
            )}
          </Stack>
        </Box>

        {/* Quick Summary Strip */}
        <Box sx={{ display: 'flex', gap: 4, mt: 3, flexWrap: 'wrap' }}>
          {[
            { label: 'Party', value: partnerName },
            { label: 'Type', value: orderDetail.orderType },
            { label: 'Payment', value: orderDetail.paymentMode },
            { label: 'Net Amount', value: `₹${orderDetail.netAmount?.toLocaleString('en-IN')}` },
            { label: 'Total Qty', value: orderDetail.totalQty },
          ].map(item => (
            <Box key={item.label}>
              <Typography variant="caption" sx={{ opacity: 0.65, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{item.label}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'white' }}>{item.value}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      {/* ── Tabs ── */}
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'white', px: { xs: 2, md: 4 } }}>
        <Tabs value={tabIndex} onChange={(_, v) => setTabIndex(v)}
          sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.85rem' }, '& .MuiTabs-indicator': { height: 3, borderRadius: 2 } }}>
          <Tab icon={<Assignment sx={{ fontSize: 16 }} />} iconPosition="start" label="Overview" />
          <Tab icon={<Inventory2 sx={{ fontSize: 16 }} />} iconPosition="start" label={`Items (${orderDetail.items?.length || 0})`} />
          <Tab icon={<LocationOn sx={{ fontSize: 16 }} />} iconPosition="start" label="Addresses" />
          <Tab icon={<LocalShipping sx={{ fontSize: 16 }} />} iconPosition="start" label={`Dispatches (${orderDetail.dispatches?.length || 0})`} />
          <Tab icon={<Receipt sx={{ fontSize: 16 }} />} iconPosition="start" label="History" />
        </Tabs>
      </Box>

      {/* ── Tab Content ── */}
      <Box sx={{ p: { xs: 2, md: 3 } }}>

        {/* Overview Tab */}
        {tabIndex === 0 && (
          <Grid container spacing={3}>
            <Grid item xs={12} md={7}>
              <SectionCard title="General Details" icon={<Assignment fontSize="small" />}>
                <Grid container spacing={2.5}>
                  <Grid item xs={6}><InfoRow label="Order Type" value={orderDetail.orderType} /></Grid>
                  <Grid item xs={6}><InfoRow label="Payment Mode" value={orderDetail.paymentMode} /></Grid>
                  <Grid item xs={6}><InfoRow label="Sales Executive" value={orderDetail.salesExecutiveName || 'Not Assigned'} /></Grid>
                  <Grid item xs={6}><InfoRow label="Created By" value={orderDetail.createdOnBehalfOf ? `On Behalf of ${orderDetail.createdOnBehalfOf}` : 'Direct'} /></Grid>
                  <Grid item xs={12}>
                    <InfoRow label="Remarks / Notes" value={orderDetail.remarks || 'No notes added'} />
                  </Grid>
                </Grid>
              </SectionCard>
            </Grid>

            <Grid item xs={12} md={5}>
              <SectionCard title={isDealer ? 'Dealer Details' : 'Customer Details'} icon={<AccountCircle fontSize="small" />} accent="#00897b">
                <Stack spacing={2}>
                  <InfoRow label="Name" value={partnerName} />
                  <InfoRow label="Code" value={partnerCode} />
                  <InfoRow label="Mobile" value={partnerMobile} />
                  <InfoRow label="Email" value={partnerEmail} />
                </Stack>
              </SectionCard>
            </Grid>

            {/* Financial Summary */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#1a237e', 0.04), display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ bgcolor: alpha('#1a237e', 0.1), color: '#1a237e', width: 32, height: 32 }}><Receipt fontSize="small" /></Avatar>
                  <Typography variant="subtitle2" fontWeight={700}>Financial Summary</Typography>
                </Box>
                <CardContent>
                  <Grid container spacing={0}>
                    {[
                      { label: 'Gross Amount', value: `₹${orderDetail.totalAmount?.toFixed(2)}`, color: '#1a237e' },
                      { label: 'Discount', value: `- ₹${orderDetail.discountAmount?.toFixed(2)}`, color: '#c62828' },
                      { label: 'Tax', value: `₹${orderDetail.taxAmount?.toFixed(2)}`, color: '#0288d1' },
                      { label: 'Shipping', value: `₹${orderDetail.shippingCharge?.toFixed(2)}`, color: '#607d8b' },
                      { label: 'Total Qty', value: orderDetail.totalQty, color: '#1a237e' },
                    ].map((item, i) => (
                      <Grid item xs={6} sm={2.4} key={i}>
                        <Box sx={{ p: 2, borderRight: i < 4 ? '1px solid' : 'none', borderColor: 'divider', textAlign: 'center' }}>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{item.label}</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 800, color: item.color, mt: 0.5 }}>{item.value}</Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                  <Divider sx={{ my: 2 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 1 }}>
                    <Typography variant="subtitle1" fontWeight={700}>Net Payable Amount</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#1b5e20' }}>
                      ₹{orderDetail.netAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {/* Items Tab */}
        {tabIndex === 1 && (
          <Paper sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#1a237e', 0.04), display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar sx={{ bgcolor: alpha('#1a237e', 0.1), color: '#1a237e', width: 32, height: 32 }}><Inventory2 fontSize="small" /></Avatar>
              <Typography variant="subtitle2" fontWeight={700}>Order Line Items ({orderDetail.items?.length || 0})</Typography>
            </Box>
            <TableContainer>
              <Table>
                <TableHead sx={{ background: 'linear-gradient(135deg, #f5f7fa 0%, #eef1f6 100%)' }}>
                  <TableRow>
                    {['SKU', 'Product', 'Variant', 'Qty', 'Rate (₹)', 'Discount (₹)', 'Tax (₹)', 'Net Amount'].map(h => (
                      <TableCell key={h} align={['Qty', 'Rate (₹)', 'Discount (₹)', 'Tax (₹)', 'Net Amount'].includes(h) ? 'right' : 'left'}
                        sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.8 }}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orderDetail.items?.map((item, idx) => {
                    const disc = (item.discount || 0) * item.quantity;
                    const taxable = (item.quantity * item.rate) - disc;
                    const taxVal = (taxable * item.tax) / 100;
                    return (
                      <TableRow key={item.id} sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.03) } }}>
                        <TableCell><Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>{item.sku || 'N/A'}</Typography></TableCell>
                        <TableCell><Typography variant="body2" fontWeight={600}>{item.productName}</Typography></TableCell>
                        <TableCell><Typography variant="body2" color="text.secondary">{item.variantName || '—'}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" fontWeight={700}>{item.quantity}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2">₹{item.rate?.toFixed(2)}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" color="error.main">₹{disc.toFixed(2)}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" color="info.main">₹{taxVal.toFixed(2)} ({item.tax}%)</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" fontWeight={800} color="#1b5e20">₹{item.netAmount?.toFixed(2)}</Typography></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {/* Addresses Tab */}
        {tabIndex === 2 && (
          <Grid container spacing={3}>
            {orderDetail.addresses?.map((addr) => (
              <Grid item xs={12} md={6} key={addr.id}>
                <SectionCard title={`${addr.addressType} Address`} icon={<LocationOn fontSize="small" />} accent="#00897b">
                  <Stack spacing={1.5}>
                    <InfoRow label="Contact Person" value={addr.contactPerson} />
                    <InfoRow label="Mobile" value={addr.mobile} />
                    <InfoRow label="Address" value={`${addr.addressLine1}${addr.addressLine2 ? ', ' + addr.addressLine2 : ''}`} />
                    {addr.landmark && <InfoRow label="Landmark" value={addr.landmark} />}
                    <InfoRow label="City / State" value={`${addr.city}, ${addr.state} — ${addr.pincode}`} />
                    <InfoRow label="Country" value={addr.country} />
                  </Stack>
                </SectionCard>
              </Grid>
            ))}
            {(!orderDetail.addresses || orderDetail.addresses.length === 0) && (
              <Grid item xs={12}>
                <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                  <LocationOn sx={{ fontSize: 48, opacity: 0.3, mb: 1 }} />
                  <Typography>No addresses snapped for this order.</Typography>
                </Box>
              </Grid>
            )}
          </Grid>
        )}

        {/* Dispatches Tab */}
        {tabIndex === 3 && (
          <Stack spacing={2}>
            {orderDetail.dispatches?.map((disp) => (
              <Card key={disp.id} sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Box sx={{ px: 3, py: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#00897b', 0.03), flexWrap: 'wrap', gap: 2 }}>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>{disp.dispatchNumber}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Shipped {new Date(disp.dispatchDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })} · {disp.courierName || 'N/A'}
                      {disp.trackingNumber && <> · <code style={{ fontFamily: 'monospace' }}>{disp.trackingNumber}</code></>}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip label={disp.status} size="small" color={disp.status === 'Cancelled' ? 'error' : 'success'} sx={{ fontWeight: 700 }} />
                    {disp.trackingNumber && (
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setActiveTrackingAwb(disp.trackingNumber);
                          if (disp.courierName?.toLowerCase().includes('vamaship') || disp.trackingNumber?.startsWith('VAMA')) {
                            setVamashipTrackingOpen(true);
                          } else {
                            setTrackingModalOpen(true);
                          }
                        }}
                        sx={{
                          borderRadius: 2,
                          textTransform: 'none',
                          borderColor: (disp.courierName?.toLowerCase().includes('vamaship') || disp.trackingNumber?.startsWith('VAMA')) ? '#059669' : '#7c3aed',
                          color: (disp.courierName?.toLowerCase().includes('vamaship') || disp.trackingNumber?.startsWith('VAMA')) ? '#059669' : '#7c3aed',
                          fontWeight: 600,
                          '&:hover': {
                            bgcolor: (disp.courierName?.toLowerCase().includes('vamaship') || disp.trackingNumber?.startsWith('VAMA')) ? '#ecfdf5' : '#f5f3ff',
                            borderColor: (disp.courierName?.toLowerCase().includes('vamaship') || disp.trackingNumber?.startsWith('VAMA')) ? '#047857' : '#6d28d9'
                          }
                        }}
                      >
                        Track
                      </Button>
                    )}
                    <Button size="small" variant="outlined" onClick={() => navigate(`/ca/commerce/dispatch/${disp.id}`)} sx={{ borderRadius: 2, textTransform: 'none' }}>
                      View
                    </Button>
                    {disp.status !== 'Cancelled' && (
                      <IconButton size="small" color="error" onClick={() => { setDeletingDispatchId(disp.id); setDeleteDialogOpen(true); }}>
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </Box>
                {disp.items?.length > 0 && (
                  <Box sx={{ px: 3, py: 2, bgcolor: alpha('#f5f5f5', 0.5) }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Items Shipped</Typography>
                    <Table size="small" sx={{ mt: 1 }}>
                      <TableHead>
                        <TableRow>
                          {['Product', 'Variant', 'Qty Shipped'].map(h => (
                            <TableCell key={h} sx={{ py: 0.5, borderBottom: '1px solid rgba(0,0,0,0.06)', fontWeight: 700, fontSize: '0.72rem', color: 'text.secondary' }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {disp.items.map((item, i) => (
                          <TableRow key={i} sx={{ '& td': { borderBottom: 'none', py: 1 } }}>
                            <TableCell>{item.productName || `Product #${item.productId}`}</TableCell>
                            <TableCell color="text.secondary">{item.variantName || '—'}</TableCell>
                            <TableCell><Typography fontWeight={700} color="#1b5e20">{item.quantityDispatched}</Typography></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>
                )}
              </Card>
            ))}
            {(!orderDetail.dispatches || orderDetail.dispatches.length === 0) && (
              <Box sx={{ textAlign: 'center', py: 8, color: 'text.secondary' }}>
                <LocalShipping sx={{ fontSize: 56, opacity: 0.25, mb: 1 }} />
                <Typography fontWeight={600}>No dispatches yet</Typography>
                <Typography variant="caption">Ship items to create a dispatch record</Typography>
              </Box>
            )}
          </Stack>
        )}

        {/* History Tab – Timeline Style */}
        {tabIndex === 4 && (
          <Box sx={{ maxWidth: 680, mx: 'auto' }}>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2.5, textTransform: 'uppercase', letterSpacing: 0.7, fontSize: '0.72rem', fontWeight: 700 }}>
              Status History — {orderDetail.statusHistory?.length || 0} changes
            </Typography>
            {orderDetail.statusHistory?.length > 0 ? (
              <Stack spacing={0}>
                {orderDetail.statusHistory.map((hist, idx) => {
                  const cfg = STATUS_CONFIG[hist.newStatus] || { color: '#607d8b', bg: '#f5f5f5' };
                  return (
                    <Box key={hist.id} sx={{ display: 'flex', gap: 2 }}>
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: cfg.bg, color: cfg.color, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `2px solid ${cfg.color}`, flexShrink: 0 }}>
                          <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: cfg.color }} />
                        </Box>
                        {idx < orderDetail.statusHistory.length - 1 && (
                          <Box sx={{ width: 2, flex: 1, bgcolor: 'divider', my: 0.5, minHeight: 24 }} />
                        )}
                      </Box>
                      <Box sx={{ pb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                          <Box sx={{ px: 1.2, py: 0.3, borderRadius: 20, bgcolor: cfg.bg, color: cfg.color, fontSize: '0.72rem', fontWeight: 700 }}>
                            {hist.newStatus}
                          </Box>
                          <Typography variant="caption" color="text.disabled">
                            {new Date(hist.changedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                          by <strong>{hist.changedByName || `User ${hist.changedBy}`}</strong>
                        </Typography>
                        {hist.remarks && (
                          <Box sx={{ bgcolor: alpha('#1a237e', 0.04), border: '1px solid', borderColor: alpha('#1a237e', 0.12), borderRadius: 2, p: 1.5, mt: 0.5 }}>
                            <Typography variant="caption" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>"{hist.remarks}"</Typography>
                          </Box>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <Box sx={{ textAlign: 'center', py: 6, color: 'text.secondary' }}>
                <Receipt sx={{ fontSize: 48, opacity: 0.25, mb: 1 }} />
                <Typography>No status history found</Typography>
              </Box>
            )}
          </Box>
        )}
      </Box>

      {/* ── Status Dialog ── */}
      <Dialog open={statusDialogOpen} onClose={() => !isSubmitting && setStatusDialogOpen(false)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: dialogGradient, color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
            {targetStatus === 'Cancelled' ? '⛔ Cancel Order' : targetStatus === 'Rejected' ? '🚫 Reject Order' : targetStatus === 'Approved' ? '✅ Approve Order' : targetStatus === 'Delivered' ? '📦 Mark as Delivered' : `→ ${targetStatus}`}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            {isDangerous ? 'This action will permanently change the order status.' : 'Confirm this status transition.'}
          </Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 2.5 }}>
            You are transitioning this order to <strong style={{ color: '#1a1a2e' }}>{targetStatus}</strong>. This will be logged in the audit history.
          </Typography>
          <TextField
            label="Audit Notes / Remarks"
            fullWidth multiline rows={3}
            value={remarks} onChange={(e) => setRemarks(e.target.value)}
            disabled={isSubmitting}
            placeholder={isDangerous ? 'Reason for this action…' : 'Approved credit, stock verified, client request…'}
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

      {/* ── Delete Dispatch Dialog ── */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}>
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
      {/* ── Shiprocket Booking Modal ── */}
      <ShiprocketBookingModal
        open={shiprocketBookingOpen}
        onClose={() => setShiprocketBookingOpen(false)}
        order={orderDetail}
        companyId={companyId}
        onSuccess={() => {
          dispatch(fetchOrderDetails({ companyId, id }));
        }}
      />

      {/* ── Shiprocket Tracking Modal ── */}
      <ShiprocketTrackingModal
        open={trackingModalOpen}
        onClose={() => {
          setTrackingModalOpen(false);
          setActiveTrackingAwb('');
        }}
        awbCode={activeTrackingAwb}
        companyId={companyId}
      />

      {/* ── Vamaship Booking Modal ── */}
      <VamashipBookingModal
        open={vamashipBookingOpen}
        onClose={() => setVamashipBookingOpen(false)}
        order={orderDetail}
        companyId={companyId}
        onSuccess={() => {
          dispatch(fetchOrderDetails({ companyId, id }));
        }}
      />

      {/* ── Vamaship Tracking Modal ── */}
      <VamashipTrackingModal
        open={vamashipTrackingOpen}
        onClose={() => {
          setVamashipTrackingOpen(false);
          setActiveTrackingAwb('');
        }}
        awbCode={activeTrackingAwb}
        companyId={companyId}
      />
    </Box>
  );
}

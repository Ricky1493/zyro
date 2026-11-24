import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Paper, Grid, Button, Divider,
  Stack, Table, TableBody, TableCell, TableHead, TableRow,
  CircularProgress, Alert, Breadcrumbs, Link, Chip, Stepper, Step, StepLabel
} from '@mui/material';
import {
  Print, ArrowBack, LocalShipping, CheckCircle, LocationOn,
  Payment, Security, Receipt, ImageNotSupported
} from '@mui/icons-material';
import { publicCommerceService } from '../services/apiServices';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';
import { useCart } from '../contexts/CartContext';
import { getFullAssetUrl } from '../services/api';
import VamashipTrackingModal from '../components/VamashipTrackingModal';
import ShiprocketTrackingModal from '../components/ShiprocketTrackingModal';
import toast from 'react-hot-toast';

function OrderDetailItemThumb({ src, alt, size = 60 }) {
  const [error, setError] = useState(false);
  const isInvalid = !src || src.includes('placeholder') || error;
  const resolved = !isInvalid ? (src.startsWith('http') ? src : getFullAssetUrl(src)) : '';

  if (isInvalid || !resolved) {
    return (
      <Box
        sx={{
          width: size,
          height: size,
          minWidth: size,
          bgcolor: '#f8fafc',
          borderRadius: 1.5,
          border: '1px dashed #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#94a3b8'
        }}
      >
        <ImageNotSupported sx={{ fontSize: 22, color: '#94a3b8' }} />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={resolved}
      alt={alt}
      onError={() => setError(true)}
      sx={{
        width: size,
        height: size,
        minWidth: size,
        objectFit: 'contain',
        bgcolor: '#f8fafc',
        p: 0.5,
        borderRadius: 1.5,
        border: '1px solid #e2e8f0'
      }}
    />
  );
}

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const id = params.orderId || params.id;
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useCustomerAuth();
  const { addToCart } = useCart();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Tracking modal state
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [vamashipTrackingOpen, setVamashipTrackingOpen] = useState(false);
  const [activeAwb, setActiveAwb] = useState('');

  useEffect(() => {
    if (id) {
      loadOrderDetail();
    } else {
      setLoading(false);
    }
  }, [id]);

  const loadOrderDetail = async () => {
    setLoading(true);
    try {
      const res = await publicCommerceService.getMyOrderDetail(id);
      if (res.data?.success) {
        const orderData = res.data.data || res.data.order || res.data;
        setOrder(orderData);
      }
    } catch (err) {
      console.error('Failed to load order detail', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackPackage = (awb, courierName) => {
    setActiveAwb(awb);
    if (courierName?.toLowerCase().includes('vamaship') || awb?.startsWith('VAMA')) {
      setVamashipTrackingOpen(true);
    } else {
      setTrackingModalOpen(true);
    }
  };

  const handleBuyAgain = (item) => {
    addToCart({
      id: item.productId,
      productName: item.productName,
      sku: item.sku,
      sellingPrice: item.unitPrice,
      mrp: item.unitPrice
    }, 1);
    toast.success(`Added "${item.productName}" to Cart!`);
    navigate('/cart');
  };

  if (loading) {
    return (
      <Box sx={{ py: 16, textAlign: 'center', bgcolor: '#eaeded', minHeight: '100vh' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Loading order details…</Typography>
      </Box>
    );
  }

  if (!order) {
    return (
      <Box sx={{ py: 12, textAlign: 'center', bgcolor: '#eaeded', minHeight: '100vh' }}>
        <Paper elevation={0} sx={{ maxWidth: 500, mx: 'auto', p: 4, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={800} color="#0f172a" gutterBottom>
            Order Not Found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Could not find order details or you might need to sign in with the ordering account.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/my-orders')} sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700 }}>
            Back to Your Orders
          </Button>
        </Paper>
      </Box>
    );
  }

  const shippingAddr = order.addresses?.find(a => a.addressType?.toLowerCase() === 'shipping') || order.addresses?.[0];
  const dispatch = order.dispatches?.[0];

  // Tracking steps
  const trackingSteps = ['Ordered', 'Order Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];
  let activeStepIndex = 1;
  if (['Dispatched', 'In Transit'].includes(order.orderStatus)) activeStepIndex = 2;
  if (order.orderStatus === 'Out for Delivery') activeStepIndex = 3;
  if (order.orderStatus === 'Delivered') activeStepIndex = 4;
  if (order.orderStatus === 'Pending Payment') activeStepIndex = 0;

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, md: 3 } }}>
        
        {/* Breadcrumbs */}
        <Breadcrumbs sx={{ fontSize: '0.85rem', mb: 2 }}>
          <Link onClick={() => navigate('/')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Gabriel Store
          </Link>
          <Link onClick={() => navigate('/my-orders')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Your Orders
          </Link>
          <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Order Details
          </Typography>
        </Breadcrumbs>

        {/* Header Strip */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a">
              Order Details
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Ordered on {new Date(order.orderDate || order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} · Order #<strong>{order.orderNumber}</strong>
            </Typography>
          </Box>

          <Button
            variant="outlined"
            startIcon={<Print />}
            onClick={() => window.print()}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: 2,
              color: '#0f172a',
              borderColor: '#cbd5e1',
              '&:hover': { bgcolor: '#fff' }
            }}
          >
            Print Receipt / Invoice
          </Button>
        </Box>

        {/* ── 1. Top Three Summary Cards ── */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2.5, mb: 3 }}>
          {/* Shipping Address */}
          <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #d5d9d9', height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 1, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: 0.5 }}>
              Shipping Address
            </Typography>
            <Typography variant="body2" fontWeight={700} color="#0f172a">
              {shippingAddr?.contactPerson || order.customerName}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {shippingAddr?.addressLine1}{shippingAddr?.addressLine2 ? `, ${shippingAddr.addressLine2}` : ''}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {shippingAddr?.city}, {shippingAddr?.state} - {shippingAddr?.pincode}
            </Typography>
            <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 1 }}>
              Phone: {shippingAddr?.mobile || order.customerPhone}
            </Typography>
          </Paper>

          {/* Payment Method */}
          <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #d5d9d9', height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 1, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: 0.5 }}>
              Payment Method
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Payment sx={{ color: '#0284c7' }} />
              <Typography variant="body2" fontWeight={700} color="#0f172a">
                {order.paymentMode || 'Razorpay Online'}
              </Typography>
            </Box>
            <Chip
              label={order.orderStatus === 'Pending Payment' ? 'Payment Pending' : 'Paid in Full'}
              size="small"
              color={order.orderStatus === 'Pending Payment' ? 'warning' : 'success'}
              sx={{ fontWeight: 700, fontSize: '0.72rem' }}
            />
          </Paper>

          {/* Order Summary */}
          <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #d5d9d9', height: '100%' }}>
            <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 1.5, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: 0.5 }}>
              Order Summary
            </Typography>
            <Stack spacing={0.8}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Item(s) Subtotal:</Typography>
                <Typography variant="body2" fontWeight={600}>₹{Number(order.totalAmount || order.netAmount || 0).toLocaleString('en-IN')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Shipping / Delivery:</Typography>
                <Typography variant="body2" fontWeight={600} color="#16a34a">FREE</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Taxes (GST 18%):</Typography>
                <Typography variant="body2" fontWeight={600}>Included</Typography>
              </Box>
              <Divider sx={{ my: 0.5 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Typography variant="subtitle1" fontWeight={800} color="#b12704">Grand Total:</Typography>
                <Typography variant="h6" fontWeight={900} color="#b12704">₹{Number(order.netAmount || 0).toLocaleString('en-IN')}</Typography>
              </Box>
            </Stack>
          </Paper>
        </Box>

        {/* ── 2. Visual Delivery Progress Tracker ── */}
        <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #d5d9d9', mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#0f172a">
                Delivery Status: {order.orderStatus}
              </Typography>
              {dispatch?.courierName && (
                <Typography variant="caption" color="text.secondary">
                  Carrier: <strong>{dispatch.courierName}</strong> · AWB: <strong>{dispatch.trackingNumber}</strong>
                </Typography>
              )}
            </Box>
            {dispatch?.trackingNumber && (
              <Button
                variant="contained"
                startIcon={<LocalShipping />}
                onClick={() => handleTrackPackage(dispatch.trackingNumber, dispatch.courierName)}
                sx={{
                  bgcolor: '#ffd814',
                  color: '#0f172a',
                  fontWeight: 700,
                  borderRadius: 5,
                  textTransform: 'none',
                  '&:hover': { bgcolor: '#f7ca00' }
                }}
              >
                Track Live Shipment
              </Button>
            )}
          </Box>

          <Stepper activeStep={activeStepIndex} alternativeLabel sx={{ py: 1 }}>
            {trackingSteps.map((label) => (
              <Step key={label}>
                <StepLabel
                  StepIconProps={{
                    sx: {
                      '&.Mui-active': { color: '#0284c7' },
                      '&.Mui-completed': { color: '#16a34a' }
                    }
                  }}
                >
                  <Typography variant="caption" fontWeight={700}>{label}</Typography>
                </StepLabel>
              </Step>
            ))}
          </Stepper>
        </Paper>

        {/* ── 3. Ordered Items List ── */}
        <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #d5d9d9' }}>
          <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
            Items in this Order ({order.items?.length || 0})
          </Typography>

          <Table size="medium">
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Product</TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Price</TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Quantity</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Total</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', textTransform: 'uppercase' }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {order.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                      <OrderDetailItemThumb
                        src={item.productImage || item.primaryImageUrl || item.imageUrl || item.image}
                        alt={item.productName}
                        size={60}
                      />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                          {item.productName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          SKU: <strong>{item.sku}</strong>
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      ₹{Number(item.rate || item.unitPrice || 0).toLocaleString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={700}>
                      {item.quantity}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                      ₹{Number(item.amount || item.netAmount || ((item.rate || item.unitPrice || 0) * item.quantity)).toLocaleString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => handleBuyAgain(item)}
                      sx={{ borderRadius: 4, textTransform: 'none', fontWeight: 600, color: '#007185', borderColor: '#cbd5e1' }}
                    >
                      Buy Again
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

      </Container>

      {/* ── Live Tracking Modals (Vamaship / Shiprocket) ── */}
      <VamashipTrackingModal
        open={vamashipTrackingOpen}
        onClose={() => { setVamashipTrackingOpen(false); setActiveAwb(''); }}
        awbCode={activeAwb}
        companyId={1}
      />

      <ShiprocketTrackingModal
        open={trackingModalOpen}
        onClose={() => { setTrackingModalOpen(false); setActiveAwb(''); }}
        awbCode={activeAwb}
        companyId={1}
      />

    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Paper, Tabs, Tab, TextField,
  InputAdornment, Button, Chip, Divider, Stack, CircularProgress,
  Alert, Breadcrumbs, Link
} from '@mui/material';
import {
  Search, LocalShipping, ReceiptLong, Lock, ArrowForward,
  CheckCircle, Schedule, OpenInNew, FlashOn, Refresh, ImageNotSupported, LocationOn
} from '@mui/icons-material';
import { publicCommerceService } from '../../services/apiServices';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';
import { useCart } from '../../contexts/CartContext';
import { getFullAssetUrl } from '../../services/api';
import VamashipTrackingModal from '../commerce/VamashipTrackingModal';
import ShiprocketTrackingModal from '../commerce/ShiprocketTrackingModal';
import toast from 'react-hot-toast';

function OrderItemThumb({ src, alt, size = 60 }) {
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

export default function CustomerOrdersPage() {
  const navigate = useNavigate();
  const { customer, isAuthenticated, openAuthModal } = useCustomerAuth();
  const { addToCart } = useCart();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0); // 0: All, 1: Dispatched, 2: Delivered, 3: Cancelled
  const [searchQuery, setSearchQuery] = useState('');

  // Tracking modal state
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [vamashipTrackingOpen, setVamashipTrackingOpen] = useState(false);
  const [activeAwb, setActiveAwb] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('customerToken') || localStorage.getItem('commerceToken');
    if (isAuthenticated || token) {
      loadMyOrders();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const loadMyOrders = async () => {
    setLoading(true);
    try {
      const res = await publicCommerceService.getMyOrders();
      if (res.data?.success) {
        const orderList = res.data.data || res.data.items || res.data.orders || [];
        setOrders(orderList);
      }
    } catch (err) {
      console.error('Failed to load orders', err);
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

  // Filter orders by tab
  const filteredOrders = orders.filter(o => {
    const matchesSearch = !searchQuery.trim() ||
      o.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.items?.some(i => i.productName?.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeTab === 1) return ['Dispatched', 'In Transit', 'Processing'].includes(o.orderStatus);
    if (activeTab === 2) return o.orderStatus === 'Delivered';
    if (activeTab === 3) return ['Cancelled', 'Rejected'].includes(o.orderStatus);
    return true;
  });

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg" sx={{ px: { xs: 2, md: 3 } }}>

        {/* Breadcrumbs */}
        <Breadcrumbs sx={{ fontSize: '0.85rem', mb: 2 }}>
          <Link onClick={() => navigate('/')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Gabriel Store
          </Link>
          <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Your Orders
          </Typography>
        </Breadcrumbs>

        {/* Header & Search */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="h4" fontWeight={800} color="#0f172a">
              Your Orders
            </Typography>
            {isAuthenticated && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<LocationOn sx={{ fontSize: 16 }} />}
                onClick={() => navigate('/my-addresses')}
                sx={{
                  borderColor: '#cbd5e1',
                  color: '#0f172a',
                  textTransform: 'none',
                  fontWeight: 700,
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#ffffff', borderColor: '#94a3b8' }
                }}
              >
                Your Addresses
              </Button>
            )}
          </Box>

          {isAuthenticated && (
            <TextField
              size="small"
              placeholder="Search all orders..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: '#94a3b8' }} />
                  </InputAdornment>
                )
              }}
              sx={{ bgcolor: '#fff', borderRadius: 1.5, width: { xs: '100%', sm: 280 } }}
            />
          )}
        </Box>

        {/* If Not Authenticated */}
        {!isAuthenticated ? (
          <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: '#ffffff', borderRadius: 2 }}>
            <Lock sx={{ fontSize: 60, color: '#94a3b8', mb: 2 }} />
            <Typography variant="h5" fontWeight={800} color="#0f172a" gutterBottom>
              Sign In to View Your Orders
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420, mx: 'auto', mb: 3 }}>
              Track shipments, download GST invoices, initiate returns, and view your purchase history with Gabriel India.
            </Typography>
            <Button
              variant="contained"
              onClick={() => openAuthModal(0)}
              sx={{
                bgcolor: '#ffd814',
                color: '#0f172a',
                fontWeight: 700,
                px: 4,
                py: 1.2,
                borderRadius: 2,
                boxShadow: 'none',
                border: '1px solid #fcd200',
                '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
              }}
            >
              Sign In to Your Account
            </Button>
          </Paper>
        ) : (
          /* Authenticated Order List */
          <Box>
            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: '#cbd5e1', mb: 3 }}>
              <Tabs
                value={activeTab}
                onChange={(e, val) => setActiveTab(val)}
                sx={{
                  '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.92rem' },
                  '& .Mui-selected': { color: '#0f172a' }
                }}
              >
                <Tab label="Orders" />
                <Tab label="Not Yet Dispatched / In Transit" />
                <Tab label="Delivered" />
                <Tab label="Cancelled" />
              </Tabs>
            </Box>

            {loading ? (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <CircularProgress />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Fetching your orders…</Typography>
              </Box>
            ) : filteredOrders.length === 0 ? (
              <Paper elevation={0} sx={{ p: 6, textAlign: 'center', bgcolor: '#ffffff', borderRadius: 2 }}>
                <ReceiptLong sx={{ fontSize: 56, color: '#cbd5e1', mb: 1.5 }} />
                <Typography variant="h6" fontWeight={700} color="#0f172a" gutterBottom>
                  No orders found
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Looks like you haven't placed an order matching this filter yet.
                </Typography>
                <Button variant="contained" onClick={() => navigate('/shop')} sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700 }}>
                  Explore Gabriel Catalog
                </Button>
              </Paper>
            ) : (
              /* Customer Order Cards */
              <Stack spacing={3}>
                {filteredOrders.map((order) => {
                  const firstItem = order.items?.[0];
                  const dispatch = order.dispatches?.[0];
                  const isDelivered = order.orderStatus === 'Delivered';
                  const isPendingPayment = order.orderStatus === 'Pending Payment';

                  return (
                    <Paper
                      key={order.id}
                      elevation={0}
                      sx={{
                        bgcolor: '#ffffff',
                        borderRadius: 2,
                        border: '1px solid #d5d9d9',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Order Card Header (Grey Strip) */}
                      <Box
                        sx={{
                          bgcolor: '#f0f2f2',
                          p: 2,
                          px: 3,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: '1px solid #d5d9d9',
                          flexWrap: 'wrap',
                          gap: 2
                        }}
                      >
                        <Box sx={{ display: 'flex', gap: { xs: 2, sm: 4 }, flexWrap: 'wrap' }}>
                          <Box>
                            <Typography variant="caption" sx={{ color: '#565959', textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 700 }}>
                              ORDER PLACED
                            </Typography>
                            <Typography variant="body2" fontWeight={600} color="#0f172a">
                              {new Date(order.orderDate || order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </Typography>
                          </Box>

                          <Box>
                            <Typography variant="caption" sx={{ color: '#565959', textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 700 }}>
                              TOTAL
                            </Typography>
                            <Typography variant="body2" fontWeight={700} color="#0f172a">
                              ₹{Number(order.netAmount || 0).toLocaleString('en-IN')}
                            </Typography>
                          </Box>

                          <Box>
                            <Typography variant="caption" sx={{ color: '#565959', textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 700 }}>
                              SHIP TO
                            </Typography>
                            <Typography variant="body2" fontWeight={600} color="#007185">
                              {order.customerName || customer?.customerName}
                            </Typography>
                          </Box>
                        </Box>

                        <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                          <Typography variant="caption" sx={{ color: '#565959', display: 'block', fontSize: '0.7rem' }}>
                            ORDER # <strong>{order.orderNumber}</strong>
                          </Typography>
                          <Link
                            onClick={() => navigate(`/my-orders/${order.id}`)}
                            sx={{ color: '#007185', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                          >
                            View Order Details
                          </Link>
                        </Box>
                      </Box>

                      {/* Order Card Body */}
                      <Box sx={{ p: 3 }}>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 280px' }, gap: 3 }}>
                          {/* Left: Status & Items */}
                          <Box>
                            {/* Delivery Status Headline */}
                            <Box sx={{ mb: 2 }}>
                              <Typography variant="h6" fontWeight={800} color={isDelivered ? '#16a34a' : isPendingPayment ? '#ea580c' : '#0f172a'}>
                                {isDelivered ? 'Delivered' : isPendingPayment ? 'Action Needed: Complete Payment' : `Status: ${order.orderStatus}`}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Payment Method: <strong>{order.paymentMode || 'Online'}</strong>
                              </Typography>
                            </Box>

                            {/* Items Preview */}
                            {order.items && order.items.length > 0 ? (
                              <Stack spacing={2}>
                                {order.items.map((item) => (
                                  <Box key={item.id} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                                    <OrderItemThumb
                                      src={item.productImage || item.primaryImageUrl || item.imageUrl || item.image}
                                      alt={item.productName}
                                      size={64}
                                    />
                                    <Box sx={{ flex: 1 }}>
                                      <Typography variant="subtitle2" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.3 }}>
                                        {item.productName}
                                      </Typography>
                                      <Typography variant="caption" color="text.secondary">
                                        Qty: <strong>{item.quantity}</strong> · Price: ₹{Number(item.rate || item.unitPrice || 0).toLocaleString('en-IN')}
                                      </Typography>
                                    </Box>
                                  </Box>
                                ))}
                              </Stack>
                            ) : (
                              <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1.5, border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                                <Box>
                                  <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                                    {order.totalQty || 1} item(s) ordered
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Source: {order.orderSource || 'Website'} · Total: ₹{Number(order.netAmount || 0).toLocaleString('en-IN')}
                                  </Typography>
                                </Box>
                                <Button
                                  size="small"
                                  variant="outlined"
                                  onClick={() => navigate(`/my-orders/${order.id}`)}
                                  sx={{ textTransform: 'none', fontWeight: 700, borderColor: '#cbd5e1', color: '#0f172a', borderRadius: 2 }}
                                >
                                  View Itemized Details
                                </Button>
                              </Box>
                            )}
                          </Box>

                          {/* Right: Action Buttons */}
                          <Box>
                            <Stack spacing={1.2}>
                              {/* Track Package Button (if dispatch exists) */}
                              {dispatch?.trackingNumber ? (
                                <Button
                                  fullWidth
                                  variant="contained"
                                  startIcon={<LocalShipping />}
                                  onClick={() => handleTrackPackage(dispatch.trackingNumber, dispatch.courierName)}
                                  sx={{
                                    bgcolor: '#ffd814',
                                    color: '#0f172a',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    borderRadius: 5,
                                    boxShadow: 'none',
                                    border: '1px solid #fcd200',
                                    '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
                                  }}
                                >
                                  Track Package
                                </Button>
                              ) : null}

                              {/* View Order Details */}
                              <Button
                                fullWidth
                                variant="outlined"
                                onClick={() => navigate(`/my-orders/${order.id}`)}
                                sx={{
                                  borderRadius: 5,
                                  textTransform: 'none',
                                  fontWeight: 600,
                                  color: '#0f172a',
                                  borderColor: '#cbd5e1',
                                  '&:hover': { bgcolor: '#f8fafc' }
                                }}
                              >
                                View or Edit Order
                              </Button>

                              {/* Buy It Again */}
                              {firstItem && (
                                <Button
                                  fullWidth
                                  variant="outlined"
                                  onClick={() => handleBuyAgain(firstItem)}
                                  sx={{
                                    borderRadius: 5,
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    color: '#007185',
                                    borderColor: '#cbd5e1',
                                    '&:hover': { bgcolor: '#f8fafc' }
                                  }}
                                >
                                  Buy It Again
                                </Button>
                              )}

                              {/* Complete Payment Button if Pending Payment */}
                              {isPendingPayment && (
                                <Button
                                  fullWidth
                                  variant="contained"
                                  startIcon={<FlashOn />}
                                  onClick={() => navigate(`/checkout?retryOrder=${order.id}`)}
                                  sx={{
                                    bgcolor: '#0284c7',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    borderRadius: 5,
                                    textTransform: 'none',
                                    '&:hover': { bgcolor: '#0369a1' }
                                  }}
                                >
                                  Complete Payment (Razorpay)
                                </Button>
                              )}
                            </Stack>
                          </Box>

                        </Box>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </Box>
        )}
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

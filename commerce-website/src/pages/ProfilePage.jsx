import React, { useEffect, useState } from 'react';
import {
  Container, Typography, Paper, Box, CircularProgress, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Stack, Grid, IconButton, Card, CardContent
} from '@mui/material';
import {
  LocalShipping, OpenInNew, Close, Schedule, LocationOn,
  CheckCircle, Inventory, ShoppingBag, Receipt
} from '@mui/icons-material';
import { useSelector } from 'react-redux';
import { publicService } from '../services/api';

const STATUS_CHIP_COLORS = {
  'New': 'info',
  'Pending Payment': 'warning',
  'Approved': 'primary',
  'Processing': 'info',
  'Partially Dispatched': 'warning',
  'Dispatched': 'secondary',
  'Delivered': 'success',
  'Cancelled': 'error',
  'Rejected': 'error'
};

const ProfilePage = () => {
  const { user } = useSelector(state => state.auth);
  const { branding, config } = useSelector(state => state.company);
  const companyId = config?.id || config?.companyId || branding?.companyId || user?.companyId || 1;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [error, setError] = useState('');

  // Order Details Modal State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [orderDetail, setOrderDetail] = useState(null);

  // Live Tracking State
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingData, setTrackingData] = useState(null);
  const [trackingError, setTrackingError] = useState('');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await publicService.getOrders();
        if (res.data?.success) {
          setOrders(res.data.items || []);
        } else {
          setError(res.data?.message || 'Failed to load orders.');
        }
      } catch (err) {
        console.error(err);
        setError('An error occurred while loading your orders.');
      } finally {
        setLoading(false);
      }
    };
    if (user) {
      fetchOrders();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRetryPayment = async (order) => {
    setPaymentLoading(true);
    try {
      const initRes = await publicService.initiatePayment(order.id);
      if (!initRes.data?.success) {
        alert('Failed to initiate payment.');
        setPaymentLoading(false);
        return;
      }

      const rzpLoaded = await loadRazorpay();
      if (!rzpLoaded) {
        alert('Razorpay SDK failed to load.');
        setPaymentLoading(false);
        return;
      }

      const options = {
        key: initRes.data.apiKey,
        amount: Math.round(order.netAmount * 100),
        currency: "INR",
        name: branding?.companyName || "Store",
        description: `Payment for Order #${order.orderNumber}`,
        order_id: initRes.data.razorpayOrderId,
        handler: async function (paymentResponse) {
           try {
              const verifyRes = await publicService.verifyPayment(order.id, {
                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                razorpayOrderId: paymentResponse.razorpay_order_id,
                razorpaySignature: paymentResponse.razorpay_signature
              });
              if (verifyRes.data?.success) {
                alert('Payment verified successfully!');
                window.location.reload();
              } else {
                alert('Payment verification failed.');
              }
           } catch(e) {
              alert('Failed to verify payment with our servers.');
           } finally {
              setPaymentLoading(false);
           }
        },
        prefill: {
          name: user?.name || "",
          email: user?.email || ""
        },
        theme: {
          color: branding?.primaryColor || "#3399cc"
        },
        modal: {
          ondismiss: function() {
            setPaymentLoading(false);
          }
        }
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on('payment.failed', function (response){
         alert('Payment failed. Please try again.');
         setPaymentLoading(false);
      });
      paymentObject.open();
    } catch (err) {
      console.error(err);
      alert('An error occurred during payment initiation.');
      setPaymentLoading(false);
    }
  };

  const handleOpenOrderDetail = async (order) => {
    setSelectedOrder(order);
    setDetailLoading(true);
    setOrderDetail(null);
    setTrackingData(null);
    setTrackingError('');

    try {
      const res = await publicService.getOrderDetail(order.id);
      if (res.data?.success && res.data.order) {
        const fullOrder = res.data.order;
        setOrderDetail(fullOrder);

        // If dispatches exist with a tracking number, fetch live tracking
        const activeDispatch = fullOrder.dispatches?.find(d => d.trackingNumber);
        if (activeDispatch && activeDispatch.trackingNumber) {
          fetchLiveTracking(activeDispatch.trackingNumber);
        }
      }
    } catch (err) {
      console.error('Failed to load order details:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const fetchLiveTracking = async (awb) => {
    setTrackingLoading(true);
    setTrackingError('');
    try {
      const res = await publicService.trackShipment(awb, companyId);
      if (res.data?.success && res.data.data) {
        setTrackingData(res.data.data);
      } else {
        setTrackingError('Live tracking data currently not available.');
      }
    } catch (err) {
      console.error('Live tracking fetch failed:', err);
      setTrackingError('Unable to fetch live tracking at this moment.');
    } finally {
      setTrackingLoading(false);
    }
  };

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Alert severity="warning">You must be logged in to view your profile.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 8 }}>
      <Box mb={4}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          My Profile
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Welcome back, {user.name} ({user.userType})
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Email: {user.email}
        </Typography>
      </Box>

      <Typography variant="h5" fontWeight="bold" gutterBottom>
        Order History
      </Typography>

      {loading ? (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : orders.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">You haven't placed any orders yet.</Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Order Number</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Total Qty</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Total Amount</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{order.orderNumber}</TableCell>
                  <TableCell>{new Date(order.orderDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</TableCell>
                  <TableCell>{order.totalQty}</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>₹{order.netAmount?.toFixed(2)}</TableCell>
                  <TableCell>
                    <Chip 
                      label={order.orderStatus} 
                      color={STATUS_CHIP_COLORS[order.orderStatus] || 'default'} 
                      size="small" 
                      sx={{ fontWeight: 600 }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      {order.orderStatus === 'Pending Payment' && (
                        <Button 
                          variant="contained" 
                          size="small" 
                          color="primary"
                          onClick={() => handleRetryPayment(order)}
                          disabled={paymentLoading}
                          sx={{ textTransform: 'none', fontWeight: 600 }}
                        >
                          {paymentLoading ? 'Loading...' : 'Pay Now'}
                        </Button>
                      )}

                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={['Dispatched', 'Delivered'].includes(order.orderStatus) ? <LocalShipping /> : <ShoppingBag />}
                        onClick={() => handleOpenOrderDetail(order)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 600,
                          borderRadius: 2,
                          borderColor: ['Dispatched', 'Delivered'].includes(order.orderStatus) ? '#7c3aed' : undefined,
                          color: ['Dispatched', 'Delivered'].includes(order.orderStatus) ? '#7c3aed' : undefined,
                          '&:hover': {
                            bgcolor: ['Dispatched', 'Delivered'].includes(order.orderStatus) ? '#f5f3ff' : undefined
                          }
                        }}
                      >
                        {['Dispatched', 'Delivered'].includes(order.orderStatus) ? 'Track Order' : 'Details'}
                      </Button>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ── Order Details & Live Tracking Dialog ── */}
      <Dialog
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <ShoppingBag sx={{ color: '#7c3aed' }} />
            <Box>
              <Typography variant="h6" fontWeight={700}>
                Order #{selectedOrder?.orderNumber}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Placed on {selectedOrder ? new Date(selectedOrder.orderDate).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' }) : ''}
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={() => setSelectedOrder(null)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers sx={{ p: 3 }}>
          {detailLoading ? (
            <Box textAlign="center" py={6}>
              <CircularProgress sx={{ color: '#7c3aed', mb: 2 }} />
              <Typography color="text.secondary">Loading order details & shipment tracking…</Typography>
            </Box>
          ) : orderDetail ? (
            <Stack spacing={3}>
              {/* Order Dispatches & Live Tracking Section */}
              {orderDetail.dispatches && orderDetail.dispatches.length > 0 ? (
                <Card sx={{ bgcolor: '#faf5ff', border: '1px solid #e9d5ff', borderRadius: 3 }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} mb={2}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <LocalShipping sx={{ color: '#7c3aed' }} />
                        <Typography variant="subtitle1" fontWeight={700} color="#581c87">
                          Shipment & Live Tracking
                        </Typography>
                      </Box>
                      <Chip
                        label={orderDetail.orderStatus}
                        color={STATUS_CHIP_COLORS[orderDetail.orderStatus] || 'primary'}
                        size="small"
                        sx={{ fontWeight: 700 }}
                      />
                    </Box>

                    {orderDetail.dispatches.map((disp, idx) => (
                      <Box key={disp.id || idx} sx={{ mb: idx < orderDetail.dispatches.length - 1 ? 2 : 0 }}>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} sm={4}>
                            <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                              COURIER PARTNER
                            </Typography>
                            <Typography variant="body2" fontWeight={700}>
                              {disp.courierName || 'Shiprocket'}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Typography variant="caption" color="text.secondary" fontWeight={600} display="block">
                              AWB / TRACKING NUMBER
                            </Typography>
                            <Typography variant="body2" fontWeight={700} sx={{ fontFamily: 'monospace', color: '#6b21a8' }}>
                              {disp.trackingNumber || 'Pending AWB'}
                            </Typography>
                          </Grid>
                          <Grid item xs={12} sm={4} textAlign={{ sm: 'right' }}>
                            {disp.trackingNumber && (
                              <Button
                                variant="contained"
                                size="small"
                                startIcon={<OpenInNew />}
                                href={`https://shiprocket.co//tracking/${disp.trackingNumber}`}
                                target="_blank"
                                rel="noreferrer"
                                sx={{
                                  textTransform: 'none',
                                  fontWeight: 600,
                                  bgcolor: '#7c3aed',
                                  '&:hover': { bgcolor: '#6d28d9' }
                                }}
                              >
                                Live Tracking
                              </Button>
                            )}
                          </Grid>
                        </Grid>

                        {/* Live Tracking Details / Scans */}
                        {disp.trackingNumber && (
                          <Box sx={{ mt: 2, pt: 2, borderTop: '1px dashed #d8b4fe' }}>
                            {trackingLoading ? (
                              <Box display="flex" alignItems="center" gap={1.5} py={1}>
                                <CircularProgress size={18} sx={{ color: '#7c3aed' }} />
                                <Typography variant="caption" color="text.secondary">
                                  Fetching live scans from Shiprocket…
                                </Typography>
                              </Box>
                            ) : trackingData ? (
                              <Box>
                                <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                                  <Typography variant="body2" fontWeight={700}>
                                    Status: <span style={{ color: '#7c3aed' }}>{trackingData.currentStatus || 'IN TRANSIT'}</span>
                                  </Typography>
                                  {trackingData.estimatedDelivery && (
                                    <Typography variant="caption" color="text.secondary">
                                      · Est. Delivery: {new Date(trackingData.estimatedDelivery).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                                    </Typography>
                                  )}
                                </Box>

                                {trackingData.scans && trackingData.scans.length > 0 ? (
                                  <Stack spacing={1} sx={{ pl: 1 }}>
                                    {trackingData.scans.slice(0, 4).map((scan, sIdx) => (
                                      <Box key={sIdx} display="flex" gap={1.5} alignItems="flex-start">
                                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#7c3aed', mt: 0.7, flexShrink: 0 }} />
                                        <Box>
                                          <Typography variant="caption" fontWeight={600} display="block">
                                            {scan.activity} {scan.location ? `· ${scan.location}` : ''}
                                          </Typography>
                                          <Typography variant="caption" color="text.secondary">
                                            {scan.date ? new Date(scan.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                                          </Typography>
                                        </Box>
                                      </Box>
                                    ))}
                                  </Stack>
                                ) : (
                                  <Typography variant="caption" color="text.secondary">
                                    Shipment is booked. Milestone scans will update once courier picks up the parcel.
                                  </Typography>
                                )}
                              </Box>
                            ) : trackingError ? (
                              <Typography variant="caption" color="text.secondary">
                                {trackingError}
                              </Typography>
                            ) : null}
                          </Box>
                        )}
                      </Box>
                    ))}
                  </CardContent>
                </Card>
              ) : (
                <Alert severity="info" icon={<LocalShipping />}>
                  {orderDetail.orderStatus === 'Pending Payment'
                    ? 'Payment is pending. Once paid, the warehouse will process and ship your order.'
                    : 'Your order is currently being prepared for dispatch. Tracking details will appear here as soon as shipped.'}
                </Alert>
              )}

              {/* Order Items Table */}
              <Box>
                <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                  Items Ordered ({orderDetail.items?.length || 0})
                </Typography>
                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#f8fafc' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Item</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="center">Qty</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Price</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {orderDetail.items?.map((item, idx) => (
                        <TableRow key={item.id || idx}>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>
                              {item.productName}
                            </Typography>
                            {item.variantName && (
                              <Typography variant="caption" color="text.secondary">
                                Variant: {item.variantName}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell align="center">{item.quantity}</TableCell>
                          <TableCell align="right">₹{item.unitPrice?.toFixed(2)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 600 }}>₹{item.totalAmount?.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Shipping Address & Order Summary */}
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Box display="flex" alignItems="center" gap={1} mb={1}>
                        <LocationOn sx={{ color: 'text.secondary', fontSize: 20 }} />
                        <Typography variant="subtitle2" fontWeight={700}>
                          Delivery Address
                        </Typography>
                      </Box>
                      {orderDetail.addresses?.length > 0 ? (
                        (() => {
                          const addr = orderDetail.addresses.find(a => a.addressType?.toLowerCase() === 'shipping') || orderDetail.addresses[0];
                          return (
                            <Typography variant="body2" color="text.secondary" lineHeight={1.6}>
                              <strong>{addr.contactPerson || user.name}</strong><br />
                              {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}<br />
                              {addr.city}, {addr.state} - {addr.pincode}<br />
                              Phone: {addr.mobile || '—'}
                            </Typography>
                          );
                        })()
                      ) : (
                        <Typography variant="body2" color="text.secondary">No address specified.</Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Box display="flex" alignItems="center" gap={1} mb={1}>
                        <Receipt sx={{ color: 'text.secondary', fontSize: 20 }} />
                        <Typography variant="subtitle2" fontWeight={700}>
                          Payment & Summary
                        </Typography>
                      </Box>
                      <Stack spacing={0.8}>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">Payment Mode</Typography>
                          <Typography variant="body2" fontWeight={600}>{orderDetail.paymentMode || 'Prepaid'}</Typography>
                        </Box>
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body2" color="text.secondary">Subtotal</Typography>
                          <Typography variant="body2">₹{(orderDetail.totalAmount || 0).toFixed(2)}</Typography>
                        </Box>
                        {orderDetail.shippingCharge > 0 && (
                          <Box display="flex" justifyContent="space-between">
                            <Typography variant="body2" color="text.secondary">Shipping Charge</Typography>
                            <Typography variant="body2">₹{orderDetail.shippingCharge.toFixed(2)}</Typography>
                          </Box>
                        )}
                        <Divider sx={{ my: 0.5 }} />
                        <Box display="flex" justifyContent="space-between">
                          <Typography variant="body1" fontWeight={700}>Net Total</Typography>
                          <Typography variant="body1" fontWeight={700} color="#7c3aed">
                            ₹{(orderDetail.netAmount || 0).toFixed(2)}
                          </Typography>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Stack>
          ) : (
            <Alert severity="error">Failed to load order information.</Alert>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSelectedOrder(null)} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ProfilePage;

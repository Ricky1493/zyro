import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog, DialogTitle, DialogContent, Box, Typography, TextField,
  Button, IconButton, Alert, CircularProgress, Chip, Divider,
  Stepper, Step, StepLabel, Card, CardContent, Avatar
} from '@mui/material';
import {
  Close, LocalShipping, Search, CheckCircle, Inventory,
  ArrowForward, Place, Phone, Schedule, OpenInNew
} from '@mui/icons-material';
import { publicCommerceService } from '../../services/apiServices';

export default function TrackOrderModal({ open, onClose, initialQuery = '' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderData, setOrderData] = useState(null);
  const [recentOrder, setRecentOrder] = useState(null);

  // If customer is logged in, optionally check for their latest order
  useEffect(() => {
    if (open) {
      setError('');
      if (initialQuery) {
        setQuery(initialQuery);
        handleTrack(initialQuery);
      } else {
        const token = localStorage.getItem('customer_token');
        if (token) {
          publicCommerceService.getMyOrders()
            .then(res => {
              const list = res.data?.data || res.data || [];
              if (Array.isArray(list) && list.length > 0) {
                setRecentOrder(list[0]);
              }
            })
            .catch(() => {});
        }
      }
    } else {
      setOrderData(null);
      setError('');
    }
  }, [open, initialQuery]);

  const handleTrack = async (searchQuery) => {
    const q = (searchQuery !== undefined ? searchQuery : query)?.trim();
    if (!q) {
      setError('Please enter an Order ID or Tracking Number.');
      return;
    }

    setLoading(true);
    setError('');
    setOrderData(null);

    try {
      const res = await publicCommerceService.trackPublicOrder(q, 1);
      const data = res.data?.data || res.data?.order || res.data;
      if (data && (data.orderNumber || data.id)) {
        setOrderData(data);
      } else {
        setError(`No active order found for "${q}". Please check the number.`);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to track order. Please verify your order number and try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const getActiveStep = (status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('deliver') || s === 'completed') return 4;
    if (s.includes('out for delivery')) return 3;
    if (s.includes('dispatch') || s.includes('transit') || s.includes('shipped')) return 2;
    if (s.includes('approv') || s.includes('process') || s.includes('packed')) return 1;
    return 0; // New / Placed
  };

  const steps = [
    'Order Placed',
    'Confirmed & Approved',
    'Dispatched / In Transit',
    'Out for Delivery',
    'Delivered'
  ];

  const shippingAddr = orderData?.addresses?.find(a => (a.addressType || '').toLowerCase() === 'shipping') 
    || orderData?.addresses?.[0];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 1,
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
          overflow: 'hidden'
        }
      }}
    >
      {/* Dialog Header */}
      <DialogTitle
        sx={{
          bgcolor: '#131921',
          color: '#ffffff',
          px: 3,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ bgcolor: '#febd69', color: '#131921', width: 38, height: 38 }}>
            <LocalShipping fontSize="small" />
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight={800} fontSize="1.1rem" lineHeight={1.2}>
              Track Your Gabriel Order
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
              Live real-time shipping & status updates
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} sx={{ color: '#ffffff', '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' } }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, sm: 3 }, bgcolor: '#f8fafc' }}>
        {/* Search Input Box */}
        <Box
          component="form"
          onSubmit={(e) => { e.preventDefault(); handleTrack(); }}
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
            mb: 2.5
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Enter Order # (e.g. ORD-20261119-0029 or 29) or Courier AWB"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            InputProps={{
              startAdornment: <Search sx={{ color: '#94a3b8', mr: 1 }} />
            }}
            sx={{
              bgcolor: '#ffffff',
              borderRadius: 1.5,
              '& .MuiOutlinedInput-root': {
                borderRadius: 1.5,
                '&:hover fieldset': { borderColor: '#febd69' },
                '&.Mui-focused fieldset': { borderColor: '#febd69' }
              }
            }}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <Search />}
            sx={{
              bgcolor: '#febd69',
              color: '#111827',
              fontWeight: 700,
              textTransform: 'none',
              px: 3,
              borderRadius: 1.5,
              whiteSpace: 'nowrap',
              boxShadow: 'none',
              '&:hover': { bgcolor: '#f3a847' }
            }}
          >
            {loading ? 'Tracking...' : 'Track Order'}
          </Button>
        </Box>

        {/* Quick Recent Order Chip for Logged-in Customer */}
        {recentOrder && !orderData && (
          <Box sx={{ mb: 2.5, p: 1.5, bgcolor: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Schedule sx={{ color: '#64748b', fontSize: 18 }} />
              <Typography variant="body2" color="text.secondary">
                Your latest order: <strong>{recentOrder.orderNumber}</strong> ({recentOrder.orderStatus})
              </Typography>
            </Box>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setQuery(recentOrder.orderNumber);
                handleTrack(recentOrder.orderNumber);
              }}
              sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#febd69', color: '#111827', '&:hover': { bgcolor: '#fffbeb', borderColor: '#f3a847' } }}
            >
              Track This Order
            </Button>
          </Box>
        )}

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 2.5, borderRadius: 1 }}>
            {error}
          </Alert>
        )}

        {/* Tracking Details Result */}
        {orderData && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            {/* Top Order Summary Card */}
            <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                        Order #{orderData.orderNumber}
                      </Typography>
                      <Chip
                        label={orderData.orderStatus || 'Approved'}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          bgcolor: (orderData.orderStatus || '').toLowerCase().includes('deliv') ? '#dcfce7' : '#eff6ff',
                          color: (orderData.orderStatus || '').toLowerCase().includes('deliv') ? '#15803d' : '#1d4ed8'
                        }}
                      />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Placed on {new Date(orderData.createdAt || orderData.orderDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </Typography>
                  </Box>

                  <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Order Total ({orderData.paymentMode || 'Paid'})
                    </Typography>
                    <Typography variant="h6" fontWeight={800} color="#b12704">
                      ₹{Number(orderData.netAmount || orderData.totalAmount || 0).toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                </Box>

                {/* Stepper Progress */}
                <Box sx={{ py: 2, px: { xs: 0, sm: 1 } }}>
                  <Stepper activeStep={getActiveStep(orderData.orderStatus)} alternativeLabel>
                    {steps.map((label, index) => (
                      <Step key={label}>
                        <StepLabel
                          StepIconProps={{
                            sx: {
                              '&.Mui-active': { color: '#febd69' },
                              '&.Mui-completed': { color: '#10b981' }
                            }
                          }}
                        >
                          <Typography variant="caption" fontWeight={600} fontSize="0.75rem">
                            {label}
                          </Typography>
                        </StepLabel>
                      </Step>
                    ))}
                  </Stepper>
                </Box>

                {/* Dispatch / Courier Details if available */}
                {orderData.dispatches && orderData.dispatches.length > 0 && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 1 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="#166534" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <LocalShipping fontSize="small" /> Courier & Dispatch Info
                    </Typography>
                    {orderData.dispatches.map((d, i) => (
                      <Box key={i} sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 1, fontSize: '0.85rem' }}>
                        <div><strong>Courier:</strong> {d.courierName || 'Vamaship Express'}</div>
                        <div><strong>AWB / Tracking #:</strong> {d.trackingNumber || 'Assigned'}</div>
                        <div><strong>Status:</strong> {d.status || 'In Transit'}</div>
                      </Box>
                    ))}
                  </Box>
                )}

                {/* Delivery Address Details */}
                {shippingAddr && (
                  <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #f1f5f9', display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                    <Place sx={{ color: '#0284c7', fontSize: 20, mt: 0.3 }} />
                    <Box>
                      <Typography variant="body2" fontWeight={700} color="#334155">
                        Delivering to: {shippingAddr.contactPerson || orderData.customerName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {[shippingAddr.addressLine1, shippingAddr.addressLine2, shippingAddr.city, shippingAddr.state, shippingAddr.pincode].filter(Boolean).join(', ')}
                        {shippingAddr.mobile && ` | Mobile: ${shippingAddr.mobile}`}
                      </Typography>
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Ordered Items Preview */}
            <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ mb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Inventory fontSize="small" sx={{ color: '#64748b' }} /> Items in this Order ({orderData.items?.length || 0})
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  {orderData.items?.map((item, idx) => (
                    <Box
                      key={idx}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1.5,
                        bgcolor: '#ffffff',
                        border: '1px solid #f1f5f9',
                        borderRadius: 1
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box
                          component="img"
                          src={item.productImage || item.primaryImageUrl || item.imageUrl || 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&auto=format&fit=crop&q=80'}
                          alt={item.productName}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?w=600&auto=format&fit=crop&q=80';
                          }}
                          sx={{
                            width: 50,
                            height: 50,
                            objectFit: 'contain',
                            borderRadius: 1,
                            bgcolor: '#f8fafc',
                            p: 0.5,
                            border: '1px solid #e2e8f0'
                          }}
                        />
                        <Box>
                          <Typography variant="body2" fontWeight={700} color="#1e293b" sx={{ maxWidth: { xs: 200, sm: 380 }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.productName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            SKU: {item.sku || 'N/A'} | Qty: {item.quantity}
                          </Typography>
                        </Box>
                      </Box>

                      <Typography variant="body2" fontWeight={800} color="#0f172a">
                        ₹{Number(item.amount || (item.rate * item.quantity) || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </CardContent>
            </Card>

            {/* Bottom Actions */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, pt: 1 }}>
              <Button
                variant="outlined"
                onClick={onClose}
                sx={{ textTransform: 'none', fontWeight: 600, borderColor: '#cbd5e1', color: '#475569' }}
              >
                Close
              </Button>
              <Button
                variant="contained"
                endIcon={<ArrowForward />}
                onClick={() => {
                  onClose();
                  navigate(`/my-orders/${orderData.id}`);
                }}
                sx={{
                  bgcolor: '#232f3e',
                  color: '#ffffff',
                  fontWeight: 700,
                  textTransform: 'none',
                  '&:hover': { bgcolor: '#131921' }
                }}
              >
                View Full Order Details
              </Button>
            </Box>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { createDispatch } from '../../redux/slices/commerceDispatchSlice';
import { commerceService } from '../../services/commerceServices';
import {
  Box, Typography, Grid, TextField, Button, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton,
  Divider, Card, CardContent, MenuItem, Stack, Avatar, alpha, CircularProgress
} from '@mui/material';
import { Save, ArrowBack, LocalShipping, Inventory, Notes, FactCheck } from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import api from '../../services/api';

const SectionCard = ({ title, icon, children, accent = '#00695c' }) => (
  <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function DispatchFormPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();

  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  // Extract orderId from query params
  const queryParams = new URLSearchParams(location.search);
  const orderId = queryParams.get('orderId');

  // Form details
  const [order, setOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().substring(0, 16));
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [remarks, setRemarks] = useState('');

  // Map of `${productId}_${variantId}` => quantity dispatched so far
  const [prevDispatched, setPrevDispatched] = useState({});
  // Quantities to dispatch in current transaction
  const [currentDispatch, setCurrentDispatch] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (companyId && orderId) {
      api.get(`/companies/${companyId}/warehouses`, { params: { status: 'Active' } })
        .then(res => {
          const items = res.data.data.items || [];
          setWarehouses(items);
          if (items.length > 0) setWarehouseId(items[0].id);
        })
        .catch(err => console.error("Failed to load warehouses", err));

      setLoadingOrder(true);
      commerceService.getOrderById(companyId, orderId)
        .then(async (res) => {
          const orderData = res.data.data;
          setOrder(orderData);
          
          if (orderData.dispatches && orderData.dispatches.length > 0) {
            const activeDispatches = orderData.dispatches.filter(d => d.status !== 'Cancelled');
            const detailsList = await Promise.all(
              activeDispatches.map(d => commerceService.getDispatchById(companyId, d.id))
            );

            const counts = {};
            detailsList.forEach(detailRes => {
              const items = detailRes.data.data?.items || [];
              items.forEach(item => {
                const key = `${item.productId}_${item.variantId || ''}`;
                counts[key] = (counts[key] || 0) + item.quantityDispatched;
              });
            });
            setPrevDispatched(counts);

            const defaults = {};
            orderData.items?.forEach(item => {
              const key = `${item.productId}_${item.variantId || ''}`;
              const prev = counts[key] || 0;
              defaults[key] = Math.max(0, item.quantity - prev);
            });
            setCurrentDispatch(defaults);
          } else {
            const defaults = {};
            orderData.items?.forEach(item => {
              const key = `${item.productId}_${item.variantId || ''}`;
              defaults[key] = item.quantity;
            });
            setCurrentDispatch(defaults);
          }
        })
        .catch(err => {
          toast.error("Failed to load order details.");
          console.error(err);
        })
        .finally(() => {
          setLoadingOrder(false);
        });
    }
  }, [companyId, orderId]);

  const handleQtyChange = (key, val, maxVal) => {
    const qty = Math.min(maxVal, Math.max(0, Number(val) || 0));
    setCurrentDispatch(prev => ({ ...prev, [key]: qty }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const items = [];
    let totalItemsDispatched = 0;
    
    order.items.forEach(item => {
      const key = `${item.productId}_${item.variantId || ''}`;
      const qty = currentDispatch[key] || 0;
      if (qty > 0) {
        items.push({
          productId: item.productId,
          variantId: item.variantId ? Number(item.variantId) : null,
          quantityDispatched: qty
        });
        totalItemsDispatched += qty;
      }
    });

    if (totalItemsDispatched === 0) {
      toast.error("Please specify at least one product quantity to dispatch.");
      return;
    }

    if (!warehouseId) {
      toast.error("Please select a source warehouse for dispatch.");
      return;
    }

    const payload = {
      orderId: Number(orderId),
      warehouseId: Number(warehouseId),
      dispatchDate: new Date(dispatchDate).toISOString(),
      courierName,
      trackingNumber,
      remarks,
      status: 'Dispatched',
      items
    };

    setIsSubmitting(true);
    try {
      await dispatch(createDispatch({ companyId, data: payload })).unwrap();
      toast.success("Dispatch created successfully and inventory updated!");
      navigate(`/ca/commerce/orders/${orderId}`);
    } catch (err) {
      toast.error(err || "Failed to save dispatch.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingOrder) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} sx={{ color: '#00695c' }} />
        <Typography color="text.secondary">Loading order line items…</Typography>
      </Box>
    );
  }

  if (!order) {
    return (
      <Box sx={{ p: 3, textAlign: 'center', mt: 10 }}>
        <Typography color="error" variant="h6" sx={{ mb: 2 }}>Order details not found.</Typography>
        <Button variant="outlined" onClick={() => navigate('/ca/commerce/orders')}>Back to Orders</Button>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #004d40 0%, #00695c 60%, #00897b 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(`/ca/commerce/orders/${orderId}`)}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Order
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              Dispatch Order #{order.orderNumber}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Specify the shipment details and select quantities to fulfill from the available inventory.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            
            {/* Dispatch Info Card */}
            <Grid item xs={12}>
              <SectionCard title="Shipment Details" icon={<LocalShipping fontSize="small" />} accent="#00695c">
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={3}>
                    <TextField type="datetime-local" fullWidth size="small" label="Dispatch Date" value={dispatchDate} onChange={(e) => setDispatchDate(e.target.value)} InputLabelProps={{ shrink: true }} required />
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField select fullWidth size="small" label="Source Warehouse" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} required>
                      {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField fullWidth size="small" label="Courier / Transport Name" value={courierName} onChange={(e) => setCourierName(e.target.value)} placeholder="DHL, FedEx, BlueDart..." required />
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField fullWidth size="small" label="Tracking / AWB Number" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Enter tracking code" required />
                  </Grid>
                </Grid>
              </SectionCard>
            </Grid>

            {/* Items checklist */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha('#00695c', 0.04) }}>
                  <Avatar sx={{ bgcolor: alpha('#00695c', 0.12), color: '#00695c', width: 32, height: 32 }}><Inventory fontSize="small" /></Avatar>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>Select Quantity to Fulfill</Typography>
                </Box>
                <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                  <TableContainer>
                    <Table>
                      <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                        <TableRow>
                          {['Product Name', 'Variant', 'Qty Ordered', 'Already Dispatched', 'Remaining', 'Quantity to Ship'].map((h, i) => (
                            <TableCell key={h} align={i > 1 ? 'right' : 'left'} sx={{ fontWeight: 700, fontSize: '0.75rem', color: 'text.secondary', py: 1.8 }}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {order.items?.map((item, idx) => {
                          const key = `${item.productId}_${item.variantId || ''}`;
                          const prev = prevDispatched[key] || 0;
                          const remaining = Math.max(0, item.quantity - prev);
                          const current = currentDispatch[key] || 0;

                          return (
                            <TableRow key={item.id} sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#e0f2f1', 0.3) }}>
                              <TableCell sx={{ fontWeight: 600, color: '#00695c' }}>{item.productName}</TableCell>
                              <TableCell><Typography variant="body2" color="text.secondary">{item.variantName || 'None'}</Typography></TableCell>
                              <TableCell align="right"><Typography variant="body2" fontWeight={600}>{item.quantity}</Typography></TableCell>
                              <TableCell align="right"><Typography variant="body2" color="text.secondary">{prev}</Typography></TableCell>
                              <TableCell align="right">
                                <Typography variant="body2" sx={{ fontWeight: 800, color: remaining > 0 ? '#f57c00' : '#2e7d32' }}>
                                  {remaining}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <TextField
                                  type="number"
                                  size="small"
                                  value={current}
                                  onChange={(e) => handleQtyChange(key, e.target.value, remaining)}
                                  disabled={remaining === 0}
                                  inputProps={{ min: 0, max: remaining }}
                                  sx={{ width: 100, '& .MuiOutlinedInput-root': { borderRadius: 1.5, bgcolor: 'white' } }}
                                />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Remarks and Submit */}
            <Grid item xs={12} md={8}>
              <SectionCard title="Dispatch Remarks / Instructions" icon={<Notes fontSize="small" />} accent="#f57c00">
                <TextField multiline rows={5} fullWidth placeholder="Fragile, hand over to gatekeeper, next-day shipping requested..." value={remarks} onChange={(e) => setRemarks(e.target.value)} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }} />
              </SectionCard>
            </Grid>

            <Grid item xs={12} md={4}>
              <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column', height: '100%' }}>
                <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha('#00695c', 0.04) }}>
                  <Avatar sx={{ bgcolor: alpha('#00695c', 0.12), color: '#00695c', width: 32, height: 32 }}><FactCheck fontSize="small" /></Avatar>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>Fulfillment Summary</Typography>
                </Box>
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', flex: 1, justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.6 }}>
                      Submitting this form creates a shipping ledger record, updates the order status dynamically to Partially Dispatched or Dispatched, and posts an audit log. Inventory will be automatically deducted.
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mt: 2 }}>
                    <Button fullWidth variant="outlined" onClick={() => navigate(`/ca/commerce/orders/${orderId}`)} sx={{ textTransform: 'none', borderRadius: 1.5, fontWeight: 600, borderWidth: 2, color: '#00695c', borderColor: '#00695c', '&:hover': { borderWidth: 2, borderColor: '#004d40', bgcolor: alpha('#00695c', 0.04) } }}>
                      Cancel
                    </Button>
                    <Button fullWidth type="submit" variant="contained" size="large" startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <Save />} disabled={isSubmitting} sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #004d40 0%, #00695c 100%)', boxShadow: 'none' }}>
                      {isSubmitting ? 'Saving...' : 'Confirm Dispatch'}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

          </Grid>
        </form>
      </Box>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Typography, Box, Grid, TextField, Radio, RadioGroup,
  FormControlLabel, CircularProgress, Alert, Divider, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper
} from '@mui/material';
import { LocalShipping, CheckCircle, Print, ArrowForward, Sync, Shield } from '@mui/icons-material';
import { shippingService } from '../../services/apiServices';
import toast from 'react-hot-toast';

export default function VamashipBookingModal({ open, onClose, order, companyId, onSuccess }) {
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [couriers, setCouriers] = useState([]);
  const [selectedCourierId, setSelectedCourierId] = useState('');
  const [error, setError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);

  const [packageParams, setPackageParams] = useState({
    length: 10,
    breadth: 10,
    height: 10,
    weight: 0.5
  });

  const shippingAddr = order?.addresses?.find(a => a.addressType?.toLowerCase() === 'shipping') || order?.addresses?.[0];
  const deliveryPincode = shippingAddr?.pincode || '';

  useEffect(() => {
    if (open && order) {
      setBookingResult(null);
      setError('');
      loadCouriers();
    }
  }, [open, order]);

  const loadCouriers = async () => {
    setLoadingCouriers(true);
    setError('');
    try {
      const isCod = order.paymentMode?.toLowerCase() === 'cod' || order.paymentMode?.toLowerCase() === 'cash on delivery';
      const req = {
        pickupPostcode: '110001',
        deliveryPostcode: deliveryPincode || '400001',
        weightKg: packageParams.weight,
        lengthCm: packageParams.length,
        breadthCm: packageParams.breadth,
        heightCm: packageParams.height,
        isCod: isCod,
        declaredValue: order.netAmount || 500
      };

      const res = await shippingService.checkVamashipRates(companyId, req);
      if (res.data?.success && res.data.data) {
        setCouriers(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedCourierId(res.data.data[0].courierId);
        }
      } else {
        setError(res.data?.message || 'No Vamaship couriers available for this pincode.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch Vamaship rates.');
    } finally {
      setLoadingCouriers(false);
    }
  };

  const handleBookShipment = async () => {
    if (!selectedCourierId) {
      toast.error('Please select a courier partner.');
      return;
    }

    setBookingLoading(true);
    setError('');
    try {
      const selectedCourier = couriers.find(c => c.courierId === selectedCourierId);
      const payload = {
        orderId: order.id,
        warehouseId: order.warehouseId || null,
        lengthCm: packageParams.length,
        breadthCm: packageParams.breadth,
        heightCm: packageParams.height,
        weightKg: packageParams.weight,
        courierId: selectedCourierId,
        courierName: selectedCourier?.courierName || 'Vamaship Courier'
      };

      const res = await shippingService.createVamashipShipment(companyId, payload);
      if (res.data?.success) {
        setBookingResult(res.data.data);
        toast.success(res.data.message || 'Shipment booked with Vamaship!');
        if (onSuccess) onSuccess();
      } else {
        setError(res.data?.message || 'Failed to book shipment.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to book shipment with Vamaship.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800 }}>
        <LocalShipping sx={{ color: '#0284c7' }} /> Ship Order #{order?.orderNumber} with Vamaship
      </DialogTitle>

      <DialogContent dividers>
        {bookingResult ? (
          <Box sx={{ py: 2, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 60, color: '#16a34a', mb: 1.5 }} />
            <Typography variant="h6" fontWeight={800} color="#16a34a">
              AWB Generated & Dispatched Successfully!
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Vamaship has generated an AWB and automatically logged the dispatch record in Zyro.
            </Typography>

            <Paper variant="outlined" sx={{ p: 2.5, maxWidth: 460, mx: 'auto', textAlign: 'left', mb: 3, bgcolor: '#f8fafc', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Courier Partner:</Typography>
                <Typography variant="body2" fontWeight={700}>{bookingResult.courierName}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Vamaship AWB Code:</Typography>
                <Typography variant="body2" fontWeight={800} color="#0284c7">{bookingResult.awbCode}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Estimated Delivery:</Typography>
                <Typography variant="body2">{bookingResult.etd || '3-4 Days'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Mode:</Typography>
                <Chip label={bookingResult.isMock ? "Sandbox Demo" : "Live AWB"} size="small" color={bookingResult.isMock ? "info" : "success"} sx={{ height: 20, fontSize: '0.7rem', fontWeight: 700 }} />
              </Box>
            </Paper>

            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
              {bookingResult.labelUrl && (
                <Button variant="contained" startIcon={<Print />} onClick={() => window.open(bookingResult.labelUrl, '_blank')} sx={{ bgcolor: '#0284c7' }}>
                  Print Shipping Label
                </Button>
              )}
              <Button variant="outlined" onClick={onClose}>
                Close
              </Button>
            </Box>
          </Box>
        ) : (
          <Box>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Destination summary */}
            <Paper elevation={0} sx={{ p: 2, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 1, mb: 2.5 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>DELIVERY RECIPIENT</Typography>
                  <Typography variant="subtitle2" fontWeight={700}>{order?.customerName || order?.dealerName}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {shippingAddr?.addressLine1} {shippingAddr?.addressLine2}, {shippingAddr?.city}, {shippingAddr?.state} - {shippingAddr?.pincode}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">Phone: {shippingAddr?.mobile || '-'}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>ORDER FINANCIALS</Typography>
                  <Typography variant="subtitle2" fontWeight={700}>₹{order?.netAmount?.toLocaleString('en-IN')}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block">Payment: {order?.paymentMode || 'Prepaid'}</Typography>
                  <Chip label="Vamaship Partner Network" size="small" sx={{ mt: 0.5, bgcolor: '#e0f2fe', color: '#0369a1', fontWeight: 700 }} />
                </Grid>
              </Grid>
            </Paper>

            {/* Package Dimensions */}
            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
              Package Dimensions & Weight
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={3}>
                <TextField
                  label="Length (cm)" type="number" size="small" fullWidth
                  value={packageParams.length}
                  onChange={e => setPackageParams({ ...packageParams, length: parseFloat(e.target.value) || 0 })}
                />
              </Grid>
              <Grid item xs={3}>
                <TextField
                  label="Breadth (cm)" type="number" size="small" fullWidth
                  value={packageParams.breadth}
                  onChange={e => setPackageParams({ ...packageParams, breadth: parseFloat(e.target.value) || 0 })}
                />
              </Grid>
              <Grid item xs={3}>
                <TextField
                  label="Height (cm)" type="number" size="small" fullWidth
                  value={packageParams.height}
                  onChange={e => setPackageParams({ ...packageParams, height: parseFloat(e.target.value) || 0 })}
                />
              </Grid>
              <Grid item xs={3}>
                <TextField
                  label="Weight (kg)" type="number" step="0.1" size="small" fullWidth
                  value={packageParams.weight}
                  onChange={e => setPackageParams({ ...packageParams, weight: parseFloat(e.target.value) || 0 })}
                />
              </Grid>
            </Grid>

            {/* Available Couriers Table */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Select Vamaship Courier Partner
              </Typography>
              <Button size="small" startIcon={<Sync />} onClick={loadCouriers} disabled={loadingCouriers}>
                Recalculate Rates
              </Button>
            </Box>

            {loadingCouriers ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <CircularProgress size={28} />
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Fetching live courier rates from Vamaship…
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell width={50}></TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Courier Company</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Service</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Est. Transit</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Shipping Freight</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {couriers.map((c) => (
                      <TableRow
                        key={c.courierId}
                        hover
                        onClick={() => setSelectedCourierId(c.courierId)}
                        sx={{ cursor: 'pointer', bgcolor: selectedCourierId === c.courierId ? '#f0f9ff' : 'inherit' }}
                      >
                        <TableCell>
                          <Radio checked={selectedCourierId === c.courierId} onChange={() => setSelectedCourierId(c.courierId)} />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{c.CourierName}</TableCell>
                        <TableCell>
                          <Chip label={c.serviceType || 'Surface'} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
                        </TableCell>
                        <TableCell>{c.estimatedDeliveryDays || c.etd || '2-4 Days'}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#0284c7' }}>
                          ₹{c.rate?.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        )}
      </DialogContent>

      {!bookingResult && (
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={onClose} disabled={bookingLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleBookShipment}
            disabled={bookingLoading || loadingCouriers || !selectedCourierId}
            sx={{ bgcolor: '#0284c7', '&:hover': { bgcolor: '#0369a1' }, fontWeight: 700 }}
          >
            {bookingLoading ? <CircularProgress size={20} color="inherit" /> : 'Confirm & Generate AWB'}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
}

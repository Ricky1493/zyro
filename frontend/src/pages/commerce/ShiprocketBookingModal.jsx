import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography,
  TextField, Button, Grid, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Radio, Paper, CircularProgress, Alert, Chip, Divider
} from '@mui/material';
import { LocalShipping, Flight, DirectionsCar, Star, Print, CheckCircle } from '@mui/icons-material';
import { shippingService } from '../../services/apiServices';
import toast from 'react-hot-toast';

export default function ShiprocketBookingModal({ open, onClose, order, companyId, onSuccess }) {
  const [loadingCouriers, setLoadingCouriers] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [couriers, setCouriers] = useState([]);
  const [selectedCourierId, setSelectedCourierId] = useState(null);
  const [selectedCourierName, setSelectedCourierName] = useState('');

  // Dimensions & Weight
  const [dimensions, setDimensions] = useState({
    lengthCm: 10,
    breadthCm: 10,
    heightCm: 10,
    weightKg: 0.5,
    pickupLocation: 'Primary'
  });

  // Success state
  const [bookingResult, setBookingResult] = useState(null);

  const shippingAddr = order?.addresses?.find(a => a.addressType?.toLowerCase() === 'shipping') || order?.addresses?.[0];
  const deliveryPincode = shippingAddr?.pincode || '';
  const isCod = order?.paymentMode?.toLowerCase() === 'cod' || order?.paymentMode?.toLowerCase() === 'cash on delivery';

  useEffect(() => {
    if (open && order) {
      setError('');
      setBookingResult(null);
      fetchCouriers();
    }
  }, [open, order]);

  const fetchCouriers = async () => {
    if (!deliveryPincode) {
      setError('Order has no destination pincode in shipping address.');
      return;
    }

    setLoadingCouriers(true);
    setError('');
    try {
      const res = await shippingService.checkServiceability(companyId, {
        deliveryPostcode: deliveryPincode,
        weightKg: dimensions.weightKg,
        isCod: isCod,
        declaredValue: order?.netAmount || 0
      });

      if (res.data?.success && res.data.data) {
        setCouriers(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedCourierId(res.data.data[0].courierCompanyId);
          setSelectedCourierName(res.data.data[0].courierName);
        }
      } else {
        setError(res.data?.message || 'No couriers serviceable for this route.');
      }
    } catch (err) {
      console.error('Serviceability error:', err);
      setError(err.response?.data?.message || 'Failed to check courier serviceability. Check Shiprocket credentials in Settings.');
    } finally {
      setLoadingCouriers(false);
    }
  };

  const handleBookShipment = async () => {
    if (!selectedCourierId) {
      toast.error('Please select a courier.');
      return;
    }

    setBooking(true);
    setError('');
    try {
      const res = await shippingService.createShipment(companyId, {
        orderId: order.id,
        courierCompanyId: selectedCourierId,
        courierName: selectedCourierName,
        lengthCm: dimensions.lengthCm,
        breadthCm: dimensions.breadthCm,
        heightCm: dimensions.heightCm,
        weightKg: dimensions.weightKg,
        pickupLocation: dimensions.pickupLocation
      });

      if (res.data?.success && res.data.data) {
        toast.success(`AWB Generated: ${res.data.data.awbCode || 'Success'}`);
        setBookingResult(res.data.data);
        if (onSuccess) onSuccess();
      } else {
        setError(res.data?.message || 'Booking failed.');
      }
    } catch (err) {
      console.error('Booking error:', err);
      setError(err.response?.data?.message || 'Failed to book shipment with Shiprocket.');
    } finally {
      setBooking(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, bgcolor: '#fbfbfe' }}>
        <LocalShipping sx={{ color: '#7c3aed' }} /> Ship Order #{order?.orderNumber} with Shiprocket
      </DialogTitle>

      <DialogContent dividers>
        {bookingResult ? (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 60, color: '#16a34a', mb: 2 }} />
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: '#15803d' }}>
              Shipment Booked &amp; Dispatched!
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Shiprocket has assigned an AWB and created the dispatch record in Zyro.
            </Typography>

            <Paper elevation={0} sx={{ p: 2.5, bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 1, textAlign: 'left', mb: 3, maxWidth: 500, mx: 'auto' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Courier Partner:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{bookingResult.courierName}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">AWB / Tracking Number:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#7c3aed' }}>{bookingResult.awbCode || 'Pending'}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Shiprocket Shipment ID:</Typography>
                <Typography variant="body2">{bookingResult.shipmentId}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Zyro Dispatch Number:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{bookingResult.dispatchNumber}</Typography>
              </Box>
            </Paper>

            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2 }}>
              {bookingResult.labelUrl && (
                <Button 
                  variant="contained" 
                  startIcon={<Print />}
                  onClick={() => window.open(bookingResult.labelUrl, '_blank')}
                  sx={{ bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' } }}
                >
                  Print Shipping Label
                </Button>
              )}
              <Button variant="outlined" onClick={onClose}>
                Done &amp; Close
              </Button>
            </Box>
          </Box>
        ) : (
          <Box>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {/* Destination Pincode & Route Summary */}
            <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 1, border: '1px solid #e2e8f0', mb: 3, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>RECIPIENT &amp; DESTINATION</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {shippingAddr?.contactPerson || order?.customerName} — {shippingAddr?.city}, {shippingAddr?.state} ({deliveryPincode})
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>PAYMENT MODE</Typography>
                <Box>
                  <Chip label={isCod ? "Cash on Delivery" : "Prepaid"} size="small" color={isCod ? "warning" : "success"} />
                </Box>
              </Box>
            </Box>

            {/* Dimensions Strip */}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
              Package Dimensions &amp; Weight
            </Typography>
            <Grid container spacing={2} sx={{ mb: 3 }}>
              <Grid item xs={6} sm={2.4}>
                <TextField label="Length (cm)" type="number" size="small" fullWidth value={dimensions.lengthCm} onChange={e => setDimensions({ ...dimensions, lengthCm: parseFloat(e.target.value) || 0 })} />
              </Grid>
              <Grid item xs={6} sm={2.4}>
                <TextField label="Breadth (cm)" type="number" size="small" fullWidth value={dimensions.breadthCm} onChange={e => setDimensions({ ...dimensions, breadthCm: parseFloat(e.target.value) || 0 })} />
              </Grid>
              <Grid item xs={6} sm={2.4}>
                <TextField label="Height (cm)" type="number" size="small" fullWidth value={dimensions.heightCm} onChange={e => setDimensions({ ...dimensions, heightCm: parseFloat(e.target.value) || 0 })} />
              </Grid>
              <Grid item xs={6} sm={2.4}>
                <TextField label="Weight (kg)" type="number" step="0.1" size="small" fullWidth value={dimensions.weightKg} onChange={e => setDimensions({ ...dimensions, weightKg: parseFloat(e.target.value) || 0 })} />
              </Grid>
              <Grid item xs={6} sm={2.4} sx={{ display: 'flex', alignItems: 'center' }}>
                <Button variant="outlined" size="small" onClick={fetchCouriers} disabled={loadingCouriers} fullWidth sx={{ height: 40 }}>
                  Recalculate
                </Button>
              </Grid>
            </Grid>

            {/* Courier Selection Table */}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Available Couriers &amp; Rates ({couriers.length})</span>
              {loadingCouriers && <CircularProgress size={16} />}
            </Typography>

            <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 280, borderRadius: 1 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#fafafa' }}>
                    <TableCell width={40} />
                    <TableCell sx={{ fontWeight: 700 }}>Courier Partner</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Freight Rate</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Est. Delivery</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Rating</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Mode</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingCouriers ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <CircularProgress size={24} sx={{ mb: 1 }} />
                        <Typography variant="body2" color="text.secondary">Fetching live courier rates from Shiprocket…</Typography>
                      </TableCell>
                    </TableRow>
                  ) : couriers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                        No couriers available for this pincode or weight. Check credentials in Settings.
                      </TableCell>
                    </TableRow>
                  ) : (
                    couriers.map((c) => (
                      <TableRow 
                        key={c.courierCompanyId} 
                        hover 
                        selected={selectedCourierId === c.courierCompanyId}
                        onClick={() => { setSelectedCourierId(c.courierCompanyId); setSelectedCourierName(c.courierName); }}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell padding="checkbox">
                          <Radio 
                            checked={selectedCourierId === c.courierCompanyId} 
                            size="small" 
                            value={c.courierCompanyId}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{c.courierName}</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#16a34a' }}>₹{c.rate?.toFixed(2)}</TableCell>
                        <TableCell>{c.etd || `${c.estimatedDeliveryDays || '—'} Days`}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Star sx={{ fontSize: 16, color: '#f59e0b' }} /> {c.rating || '4.0'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            icon={c.isSurface ? <DirectionsCar sx={{ fontSize: 14 }} /> : <Flight sx={{ fontSize: 14 }} />} 
                            label={c.isSurface ? "Surface" : "Air"} 
                            size="small" 
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </DialogContent>

      {!bookingResult && (
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={booking}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={handleBookShipment} 
            disabled={booking || couriers.length === 0 || !selectedCourierId}
            sx={{ bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' }, px: 3 }}
          >
            {booking ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Book Shipment & Generate AWB'}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
}

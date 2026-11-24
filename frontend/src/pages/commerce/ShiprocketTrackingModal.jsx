import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography,
  Button, CircularProgress, Alert, Paper, Divider, Stack, Chip
} from '@mui/material';
import { LocalShipping, LocationOn, Schedule, OpenInNew } from '@mui/icons-material';
import { shippingService } from '../../services/apiServices';

export default function ShiprocketTrackingModal({ open, onClose, awbCode, companyId }) {
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && awbCode) {
      loadTracking();
    }
  }, [open, awbCode]);

  const loadTracking = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await shippingService.trackShipment(companyId, awbCode);
      if (res.data?.success && res.data.data) {
        setTracking(res.data.data);
      } else {
        setError('No tracking data found for this AWB.');
      }
    } catch (err) {
      console.error('Tracking fetch error:', err);
      setError('Unable to fetch live tracking details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, bgcolor: '#fbfbfe' }}>
        <LocalShipping sx={{ color: '#7c3aed' }} /> Live Shipment Tracking — AWB: {awbCode}
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: '#7c3aed', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">Fetching live tracking milestones from Shiprocket…</Typography>
          </Box>
        ) : error ? (
          <Alert severity="warning" sx={{ my: 2 }}>{error}</Alert>
        ) : (
          <Box>
            {/* Quick status bar */}
            <Paper elevation={0} sx={{ p: 2, bgcolor: '#faf5ff', border: '1px solid #ede9fe', borderRadius: 2, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#6d28d9' }}>
                  {tracking?.currentStatus || tracking?.currentStatusText || 'IN TRANSIT'}
                </Typography>
                <Chip label={tracking?.courierName || 'Shiprocket'} size="small" sx={{ fontWeight: 600 }} />
              </Box>
              {tracking?.etd && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Schedule sx={{ fontSize: 14 }} /> Estimated Delivery: <strong>{tracking.etd}</strong>
                </Typography>
              )}
            </Paper>

            {/* Tracking Scan Timeline */}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>
              Tracking Milestones ({tracking?.scans?.length || 0})
            </Typography>

            {(!tracking?.scans || tracking.scans.length === 0) ? (
              <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                <Typography variant="body2">Shipment manifest generated. Scans will appear as the courier moves the package.</Typography>
              </Box>
            ) : (
              <Stack spacing={0} sx={{ pl: 1 }}>
                {tracking.scans.map((scan, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 2 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: i === 0 ? '#7c3aed' : '#cbd5e1', mt: 0.5 }} />
                      {i < tracking.scans.length - 1 && (
                        <Box sx={{ width: 2, flex: 1, bgcolor: '#e2e8f0', my: 0.5, minHeight: 28 }} />
                      )}
                    </Box>
                    <Box sx={{ pb: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: i === 0 ? 700 : 500, color: i === 0 ? '#1e293b' : 'text.secondary' }}>
                        {scan.activity}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2, mt: 0.3 }}>
                        {scan.location && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                            <LocationOn sx={{ fontSize: 12 }} /> {scan.location}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.disabled">
                          {scan.date}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        {awbCode && (
          <Button 
            startIcon={<OpenInNew />} 
            onClick={() => window.open(`https://shiprocket.co//tracking/${awbCode}`, '_blank')}
            sx={{ textTransform: 'none' }}
          >
            Track on Shiprocket.in
          </Button>
        )}
        <Button variant="outlined" onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

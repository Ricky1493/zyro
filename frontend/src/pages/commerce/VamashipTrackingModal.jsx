import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography,
  Button, CircularProgress, Alert, Paper, Stack, Chip
} from '@mui/material';
import { LocalShipping, LocationOn, Schedule, OpenInNew } from '@mui/icons-material';
import { shippingService } from '../../services/apiServices';

export default function VamashipTrackingModal({ open, onClose, awbCode, companyId }) {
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
      const res = await shippingService.trackVamashipShipment(companyId, awbCode);
      if (res.data?.success && res.data.data) {
        setTracking(res.data.data);
      } else {
        setError(res.data?.message || 'No tracking data found for this AWB.');
      }
    } catch (err) {
      console.error('Vamaship tracking fetch error:', err);
      setError('Unable to fetch live tracking details from Vamaship.');
    } finally {
      setLoading(false);
    }
  };

  const activities = tracking?.activities || tracking?.scans || [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700, bgcolor: '#f0fdf4' }}>
        <LocalShipping sx={{ color: '#059669' }} /> Vamaship Live Tracking — AWB: {awbCode}
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <CircularProgress sx={{ color: '#059669', mb: 2 }} />
            <Typography variant="body2" color="text.secondary">Fetching live tracking milestones from Vamaship…</Typography>
          </Box>
        ) : error ? (
          <Alert severity="warning" sx={{ my: 2 }}>{error}</Alert>
        ) : (
          <Box>
            {/* Quick status bar */}
            <Paper elevation={0} sx={{ p: 2, bgcolor: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 1, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#047857' }}>
                  {tracking?.currentStatus || 'IN TRANSIT'}
                </Typography>
                <Chip 
                  label={tracking?.courierName || 'Vamaship Partner'} 
                  size="small" 
                  sx={{ fontWeight: 600, bgcolor: '#059669', color: '#fff' }} 
                />
              </Box>
              {tracking?.originCity && tracking?.destinationCity && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                  Route: <strong>{tracking.originCity}</strong> → <strong>{tracking.destinationCity}</strong>
                </Typography>
              )}
              {tracking?.etd && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Schedule sx={{ fontSize: 14 }} /> Estimated Delivery: <strong>{tracking.etd}</strong>
                </Typography>
              )}
            </Paper>

            {/* Tracking Scan Timeline */}
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>
              Tracking Milestones ({activities.length})
            </Typography>

            {activities.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                <Typography variant="body2">Shipment manifested. Milestones will appear as the courier scans the package.</Typography>
              </Box>
            ) : (
              <Stack spacing={0} sx={{ pl: 1 }}>
                {activities.map((act, i) => (
                  <Box key={i} sx={{ display: 'flex', gap: 2 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Box sx={{ width: 12, height: 12, borderRadius: '4px', bgcolor: i === 0 ? '#059669' : '#cbd5e1', mt: 0.5 }} />
                      {i < activities.length - 1 && (
                        <Box sx={{ width: 2, flex: 1, bgcolor: '#e2e8f0', my: 0.5, minHeight: 28 }} />
                      )}
                    </Box>
                    <Box sx={{ pb: 2 }}>
                      <Typography variant="body2" sx={{ fontWeight: i === 0 ? 700 : 500, color: i === 0 ? '#064e3b' : 'text.secondary' }}>
                        {act.activity || act.status}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 2, mt: 0.3 }}>
                        {act.location && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                            <LocationOn sx={{ fontSize: 12 }} /> {act.location}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.disabled">
                          {act.timestamp ? new Date(act.timestamp).toLocaleString() : (act.date || '')}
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
        {tracking?.trackingUrl && (
          <Button 
            startIcon={<OpenInNew />} 
            onClick={() => window.open(tracking.trackingUrl, '_blank')}
            sx={{ textTransform: 'none', color: '#059669' }}
          >
            Track on Carrier Site
          </Button>
        )}
        <Button variant="outlined" onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}

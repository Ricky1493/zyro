import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, CircularProgress, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  Switch, FormControlLabel, MenuItem, Chip
} from '@mui/material';
import { Payment, Add, Edit, Delete } from '@mui/icons-material';
import { phase7WebsiteService } from '../../../services/apiServices';
import toast from 'react-hot-toast';

export default function PaymentGatewaysTab() {
  const { user } = useSelector(s => s.caAuth);
  const [gateways, setGateways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [formData, setFormData] = useState({
    gatewayName: 'Razorpay', merchantId: '', apiKey: '', apiSecret: '',
    webhookUrl: '1', environment: 'Sandbox', priority: 1, isActive: true
  });

  useEffect(() => {
    if (user?.companyId) loadGateways();
  }, [user]);

  const loadGateways = async () => {
    setLoading(true);
    try {
      const { data } = await phase7WebsiteService.getPaymentGateways(user.companyId);
      if (data.success) setGateways(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (gateway = null) => {
    if (gateway) {
      setEditingId(gateway.id);
      setFormData(gateway);
    } else {
      setEditingId(null);
      setFormData({
        gatewayName: 'Razorpay', merchantId: '', apiKey: '', apiSecret: '',
        webhookUrl: '1', environment: 'Sandbox', priority: 1, isActive: true
      });
    }
    setOpen(true);
  };

  const handleGatewayTypeChange = (type) => {
    if (type === 'Razorpay') {
      setFormData(prev => ({
        ...prev,
        gatewayName: 'Razorpay',
        webhookUrl: prev.webhookUrl || 'https://api.razorpay.com/v1/'
      }));
    } else if (type === 'PhonePe') {
      setFormData(prev => ({
        ...prev,
        gatewayName: 'PhonePe',
        merchantId: prev.merchantId || (prev.environment === 'Sandbox' ? 'PGTESTPAYUAT86' : ''),
        webhookUrl: prev.webhookUrl || '1'
      }));
    } else {
      setFormData(prev => ({ ...prev, gatewayName: type }));
    }
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await phase7WebsiteService.updatePaymentGateway(user.companyId, editingId, formData);
        toast.success('Gateway updated successfully');
      } else {
        await phase7WebsiteService.createPaymentGateway(user.companyId, formData);
        toast.success('Gateway added successfully');
      }
      setOpen(false);
      loadGateways();
    } catch (err) {
      toast.error('Error saving gateway');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this payment gateway?')) return;
    try {
      await phase7WebsiteService.deletePaymentGateway(user.companyId, id);
      toast.success('Gateway deleted');
      loadGateways();
    } catch (err) {
      toast.error('Error deleting gateway');
    }
  };

  const isPhonePe = formData.gatewayName?.toLowerCase() === 'phonepe';
  const isRazorpay = formData.gatewayName?.toLowerCase() === 'razorpay';

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Payment fontSize="small" color="primary" /> Payment Gateways
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Configure payment methods (Razorpay, PhonePe) available on your storefront checkout.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>
          Add Gateway
        </Button>
      </Box>

      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #eee', borderRadius: 1 }}>
        <Table>
          <TableHead sx={{ bgcolor: '#fafafa' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Gateway Name</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Environment</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Priority</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {gateways.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>No payment gateways configured.</TableCell>
              </TableRow>
            ) : gateways.map((row) => (
              <TableRow key={row.id}>
                <TableCell sx={{ fontWeight: 600 }}>{row.gatewayName}</TableCell>
                <TableCell>
                  <Chip 
                    label={row.environment || 'Sandbox'} 
                    size="small" 
                    variant="outlined" 
                    color={row.environment?.toLowerCase() === 'production' ? 'primary' : 'default'} 
                  />
                </TableCell>
                <TableCell>
                  <Chip 
                    label={row.isActive ? 'Active' : 'Inactive'} 
                    size="small" 
                    color={row.isActive ? 'success' : 'default'} 
                    sx={{ fontWeight: 600 }}
                  />
                </TableCell>
                <TableCell>{row.priority}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={() => handleOpen(row)}><Edit fontSize="small" /></IconButton>
                  <IconButton size="small" color="error" onClick={() => handleDelete(row.id)}><Delete fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingId ? 'Edit Gateway' : 'Add Gateway'}</DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField 
              select
              label="Select Gateway Provider" 
              value={['Razorpay', 'PhonePe'].includes(formData.gatewayName) ? formData.gatewayName : 'Custom'} 
              onChange={e => handleGatewayTypeChange(e.target.value)} 
              fullWidth size="small"
            >
              <MenuItem value="Razorpay">Razorpay (Cards, UPI, Netbanking)</MenuItem>
              <MenuItem value="PhonePe">PhonePe (UPI, QR, Cards, Wallet)</MenuItem>
              <MenuItem value="Custom">Custom Provider</MenuItem>
            </TextField>

            {(!['Razorpay', 'PhonePe'].includes(formData.gatewayName)) && (
              <TextField 
                label="Custom Gateway Name" value={formData.gatewayName} 
                onChange={e => setFormData({ ...formData, gatewayName: e.target.value })} 
                fullWidth size="small" required
              />
            )}

            <TextField 
              label={isPhonePe ? "PhonePe Merchant ID (MID)" : "Merchant ID"} 
              value={formData.merchantId} 
              helperText={isPhonePe ? "PhonePe MID (e.g. PGTESTPAYUAT86 for Sandbox)" : "Optional Merchant Identifier"}
              onChange={e => setFormData({ ...formData, merchantId: e.target.value })} 
              fullWidth size="small"
            />

            <TextField 
              label={isRazorpay ? "Razorpay Key ID" : (isPhonePe ? "Key / Client ID (Optional)" : "API Key")} 
              value={formData.apiKey} 
              helperText={isRazorpay ? "e.g. rzp_test_... or rzp_live_..." : ""}
              onChange={e => setFormData({ ...formData, apiKey: e.target.value })} 
              fullWidth size="small"
            />

            <TextField 
              label={isPhonePe ? "PhonePe Salt Key (API Secret)" : (isRazorpay ? "Razorpay Key Secret" : "API Secret")} 
              value={formData.apiSecret} type="password"
              helperText={isPhonePe ? "PhonePe Salt Key used for generating SHA-256 X-VERIFY checksums" : ""}
              onChange={e => setFormData({ ...formData, apiSecret: e.target.value })} 
              fullWidth size="small"
            />

            <TextField 
              label={isPhonePe ? "Salt Index (default: 1)" : "Webhook URL"} 
              value={formData.webhookUrl} 
              helperText={isPhonePe ? "Salt Key index (default is usually 1)" : "Webhook endpoint URL"}
              onChange={e => setFormData({ ...formData, webhookUrl: e.target.value })} 
              fullWidth size="small"
            />

            <TextField 
              select label="Environment" value={formData.environment} 
              onChange={e => setFormData({ ...formData, environment: e.target.value })} 
              fullWidth size="small"
            >
              <MenuItem value="Sandbox">Sandbox / UAT</MenuItem>
              <MenuItem value="Production">Production (Live)</MenuItem>
            </TextField>

            <TextField 
              label="Priority (1 = Highest / First choice)" value={formData.priority} type="number"
              onChange={e => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })} 
              fullWidth size="small"
            />

            <FormControlLabel
              control={<Switch checked={formData.isActive} onChange={e => setFormData({ ...formData, isActive: e.target.checked })} />}
              label="Active (Available on Customer Checkout)"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

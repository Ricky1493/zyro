import React, { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Box, Typography,
  TextField, Button, CircularProgress, Alert, Paper, Divider, Stack
} from '@mui/material';
import { Send, Business, CheckCircle, Assignment } from '@mui/icons-material';
import { publicCommerceService } from '../../services/apiServices';
import toast from 'react-hot-toast';

export default function QuickEnquiryModal({ open, onClose, product, companyId = 1 }) {
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    companyName: '',
    quantity: 1,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile) {
      toast.error('Please enter your Name and Mobile Number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const payload = {
        name: formData.name,
        mobile: formData.mobile,
        email: formData.email,
        companyName: formData.companyName,
        subject: `Product Enquiry: ${product?.productName || 'Gabriel Auto Part'} (Qty: ${formData.quantity})`,
        message: `Quantity: ${formData.quantity}\nNotes: ${formData.notes || 'Inquiry from Gabriel storefront'}\nProduct: ${product?.productName} (SKU: ${product?.sku})`,
        products: product ? [{
          productId: product.id,
          productName: product.productName,
          sku: product.sku,
          quantity: Number(formData.quantity) || 1
        }] : []
      };

      const res = await publicCommerceService.saveEnquiry(companyId, payload);
      if (res.data?.success) {
        setSubmitted(true);
        toast.success('Your enquiry has been received! Our sales engineering team will reach out.');
      } else {
        setError(res.data?.message || 'Failed to submit enquiry.');
      }
    } catch (err) {
      console.error('Enquiry submit error:', err);
      setError(err.response?.data?.message || 'Failed to submit enquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setError('');
    setFormData({
      name: '',
      mobile: '',
      email: '',
      companyName: '',
      quantity: 1,
      notes: ''
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, bgcolor: '#0f172a', color: '#fff', fontWeight: 700 }}>
        <Assignment sx={{ color: '#38bdf8' }} /> Request B2B Quotation / Product Enquiry
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {submitted ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 60, color: '#10b981', mb: 2 }} />
            <Typography variant="h6" fontWeight={800} color="#0f172a" gutterBottom>
              Enquiry Submitted Successfully!
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420, mx: 'auto', mb: 3 }}>
              Thank you for inquiring about <strong>{product?.productName}</strong>. Our commercial B2B sales team at Gabriel India has received your request and will contact you within 24 business hours.
            </Typography>
            <Button variant="contained" onClick={handleClose} sx={{ bgcolor: '#0f172a', px: 4, borderRadius: 2 }}>
              Close
            </Button>
          </Box>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

            {product && (
              <Paper variant="outlined" sx={{ p: 2, mb: 3, display: 'flex', alignItems: 'center', gap: 2, bgcolor: '#f8fafc', borderRadius: 2 }}>
                <Box
                  component="img"
                  src={product.primaryImageUrl || product.image || '/placeholder-part.png'}
                  alt={product.productName}
                  sx={{ width: 60, height: 60, objectFit: 'contain', bgcolor: '#fff', p: 0.5, borderRadius: 1, border: '1px solid #e2e8f0' }}
                />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ color: '#0f172a' }}>
                    {product.productName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    SKU: <strong>{product.sku}</strong> · Price: <strong>₹{Number(product.sellingPrice || 0).toLocaleString('en-IN')}</strong>
                  </Typography>
                </Box>
              </Paper>
            )}

            <Stack spacing={2}>
              <TextField
                required
                fullWidth
                size="small"
                label="Your Full Name"
                name="name"
                value={formData.name}
                onChange={handleChange}
              />
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  required
                  fullWidth
                  size="small"
                  label="Mobile Number"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                />
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Company / Workshop Name (Optional)"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="e.g. Sharma Motors"
                />
                <TextField
                  sx={{ width: 140 }}
                  size="small"
                  label="Quantity Required"
                  name="quantity"
                  type="number"
                  inputProps={{ min: 1 }}
                  value={formData.quantity}
                  onChange={handleChange}
                />
              </Box>

              <TextField
                fullWidth
                multiline
                rows={3}
                size="small"
                label="Special Requirements / Delivery Location / Model Specifications"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Mention vehicle model year, expected delivery schedule, or volume requirement..."
              />
            </Stack>

            <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
              <Button onClick={handleClose} disabled={loading} variant="outlined" sx={{ borderRadius: 2 }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Send />}
                sx={{
                  bgcolor: '#0284c7',
                  '&:hover': { bgcolor: '#0369a1' },
                  fontWeight: 700,
                  borderRadius: 2,
                  px: 3
                }}
              >
                {loading ? 'Submitting…' : 'Submit Enquiry'}
              </Button>
            </Box>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

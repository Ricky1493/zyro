import React, { useState } from 'react';
import {
  Dialog, DialogContent, DialogTitle, Box, Typography, TextField, Button,
  Grid, IconButton, CircularProgress, alpha, Divider, Chip, Fade
} from '@mui/material';
import { X, Send, CheckCircle, Package } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { closeModal, clearCart } from '../../redux/enquiryCartSlice';
import { publicService } from '../../services/api';
import toast from 'react-hot-toast';

export default function EnquiryCartModal() {
  const dispatch = useDispatch();
  const { items, modalOpen } = useSelector(s => s.enquiryCart);
  const { config } = useSelector(s => s.company);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null); // { enquiryNo }
  const [form, setForm] = useState({ name: '', mobile: '', email: '', companyName: '', city: '', remarks: '' });

  const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleClose = () => {
    dispatch(closeModal());
    setSuccess(null);
    setForm({ name: '', mobile: '', email: '', companyName: '', city: '', remarks: '' });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!form.name || !form.mobile) {
      toast.error('Name and Mobile are required.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        mobile: form.mobile,
        email: form.email,
        companyName: form.companyName,
        city: form.city,
        message: form.remarks,
        source: 'Website',
        products: items.map(i => ({ id: i.id, productName: i.productName, sku: i.sku })),
      };
      const { data } = await publicService.saveEnquiry(config?.companyId, payload);
      if (data.success) {
        const enquiryNo = `ENQ${String(data.leadId || '').padStart(6, '0')}`;
        setSuccess({ enquiryNo });
        dispatch(clearCart());
      }
    } catch {
      toast.error('Failed to send enquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={modalOpen} onClose={handleClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden' } }}>
      <DialogTitle sx={{ m: 0, p: 0 }}>
        <Box sx={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
          color: 'white',
          px: 3,
          py: 2.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>Send Enquiry</Typography>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>
              {items.length > 0 ? `${items.length} product(s) in your enquiry` : 'Your details'}
            </Typography>
          </Box>
          <IconButton onClick={handleClose} size="small" sx={{ color: 'white' }}><X size={20} /></IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        {success ? (
          /* ── Success Screen ── */
          <Fade in>
            <Box sx={{ py: 6, px: 4, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
              <Box sx={{
                width: 80, height: 80, borderRadius: '50%',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.3)',
              }}>
                <CheckCircle size={40} color="white" strokeWidth={2.5} />
              </Box>
              <Box>
                <Typography variant="h4" fontWeight={900} color="#111827" gutterBottom>Thank You!</Typography>
                <Typography color="text.secondary" fontWeight={500}>
                  Our team will contact you shortly.
                </Typography>
              </Box>
              <Box sx={{
                bgcolor: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: 3,
                px: 4,
                py: 2.5,
                width: '100%',
              }}>
                <Typography variant="caption" color="#16a34a" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                  Your Enquiry Number
                </Typography>
                <Typography variant="h4" fontWeight={900} color="#15803d" mt={0.5}>
                  {success.enquiryNo}
                </Typography>
              </Box>
              <Button
                fullWidth
                variant="contained"
                onClick={handleClose}
                sx={{
                  mt: 1,
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  borderRadius: 2,
                  py: 1.25,
                  fontWeight: 700,
                }}
              >
                Continue Browsing
              </Button>
            </Box>
          </Fade>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Products Summary */}
            {items.length > 0 && (
              <Box sx={{ px: 3, pt: 2.5, pb: 1.5, bgcolor: alpha('#6366f1', 0.04), borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5, color: '#6366f1' }}>
                  Products ({items.length})
                </Typography>
                <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {items.map(item => (
                    <Chip
                      key={item.id}
                      label={item.productName}
                      size="small"
                      icon={<Package size={12} />}
                      sx={{ bgcolor: 'white', border: '1px solid', borderColor: alpha('#6366f1', 0.3), fontWeight: 600, fontSize: '0.7rem' }}
                    />
                  ))}
                </Box>
              </Box>
            )}

            <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Full Name *" name="name" value={form.name} onChange={handleChange} required size="small" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Mobile Number *" name="mobile" value={form.mobile} onChange={handleChange} required size="small" inputProps={{ maxLength: 15 }} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Email Address" name="email" type="email" value={form.email} onChange={handleChange} size="small" />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Company Name" name="companyName" value={form.companyName} onChange={handleChange} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth label="City" name="city" value={form.city} onChange={handleChange} size="small" />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth multiline rows={3}
                    label="Remarks / Requirements"
                    name="remarks"
                    value={form.remarks}
                    onChange={handleChange}
                    size="small"
                    placeholder="Any specific requirements or questions..."
                  />
                </Grid>
              </Grid>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                size="large"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Send size={18} />}
                sx={{
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  color: 'white',
                  fontWeight: 700,
                  py: 1.5,
                  borderRadius: 2,
                  fontSize: '1rem',
                  boxShadow: '0 4px 16px rgba(99, 102, 241, 0.35)',
                }}
              >
                {loading ? 'Submitting...' : 'Submit Enquiry'}
              </Button>
            </Box>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

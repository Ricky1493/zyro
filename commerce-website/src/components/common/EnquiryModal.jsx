import React, { useState } from 'react';
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, 
  Button, TextField, Box, Typography, IconButton, CircularProgress 
} from '@mui/material';
import { X, Send } from 'lucide-react';
import { publicService } from '../../services/api';
import toast from 'react-hot-toast';

const EnquiryModal = ({ open, onClose, companyId, product }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    subject: product ? `Product Enquiry: ${product.productName}` : 'General Website Enquiry',
    message: product ? `I am interested in ${product.productName} (SKU: ${product.sku}). Please share more details.` : ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.mobile) {
      toast.error("Name and Mobile are required.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        source: product ? 'Product Enquiry' : 'Website Enquiry'
      };
      const { data } = await publicService.saveEnquiry(companyId, payload);
      if (data.success) {
        toast.success(data.message);
        onClose();
        setFormData({ name: '', email: '', mobile: '', subject: '', message: '' });
      }
    } catch (err) {
      toast.error("Failed to send enquiry. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
        {product ? 'Product Enquiry' : 'Send us an Enquiry'}
        <IconButton onClick={onClose} size="small"><X /></IconButton>
      </DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            {product && (
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="subtitle2" fontWeight={700}>{product.productName}</Typography>
                <Typography variant="caption" color="text.secondary">SKU: {product.sku}</Typography>
              </Box>
            )}

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField 
                  fullWidth label="Full Name" name="name" 
                  value={formData.name} onChange={handleChange} required 
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField 
                  fullWidth label="Mobile Number" name="mobile" 
                  value={formData.mobile} onChange={handleChange} required 
                />
              </Grid>
            </Grid>

            <TextField 
              fullWidth label="Email Address" name="email" type="email" 
              value={formData.email} onChange={handleChange} 
            />

            <TextField 
              fullWidth label="Subject" name="subject" 
              value={formData.subject} onChange={handleChange} 
            />

            <TextField 
              fullWidth multiline rows={4} label="Your Message / Requirement" name="message" 
              value={formData.message} onChange={handleChange} required 
            />
          </Box>
        </DialogContent>
        
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={onClose} color="inherit">Cancel</Button>
          <Button 
            type="submit" 
            variant="contained" 
            color="secondary" 
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <Send size={18} />}
            sx={{ px: 4 }}
          >
            {loading ? 'Sending...' : 'Submit Enquiry'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

import { Grid } from '@mui/material';
export default EnquiryModal;

import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Container, Typography, Box, Grid, TextField, Button, Paper, Stack } from '@mui/material';
import { Helmet } from 'react-helmet-async';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';
import { publicService } from '../services/api';
import toast from 'react-hot-toast';

const ContactUsPage = () => {
  const { branding, config } = useSelector((state) => state.company);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', mobile: '', subject: '', message: '' });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await publicService.saveEnquiry(branding.id, { ...formData, source: 'Website Enquiry' });
      if (data.success) {
        toast.success(data.message);
        setFormData({ name: '', email: '', mobile: '', subject: '', message: '' });
      }
    } catch (err) {
      toast.error("Failed to send message.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ py: 8 }}>
      <Helmet>
        <title>Contact Us | {branding?.websiteName || branding?.companyName}</title>
      </Helmet>
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography variant="h3" fontWeight={800} gutterBottom>Get in Touch</Typography>
          <Typography variant="h6" color="text.secondary">We are here to help you with all your automotive needs.</Typography>
        </Box>

        <Grid container spacing={6}>
          <Grid item xs={12} md={5}>
            <Stack spacing={4}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Paper sx={{ p: 1.5, bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}><MapPin /></Paper>
                <Box>
                  <Typography variant="h6" fontWeight={700}>Our Office</Typography>
                  <Typography variant="body2" color="text.secondary">{branding?.contactAddress || '123 Business Avenue, Tech Park'}</Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Paper sx={{ p: 1.5, bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}><Phone /></Paper>
                <Box>
                  <Typography variant="h6" fontWeight={700}>Phone Number</Typography>
                  <Typography variant="body2" color="text.secondary">{branding?.contactPhone || '+91 98765 43210'}</Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Paper sx={{ p: 1.5, bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}><Mail /></Paper>
                <Box>
                  <Typography variant="h6" fontWeight={700}>Email Address</Typography>
                  <Typography variant="body2" color="text.secondary">{branding?.contactEmail || 'contact@zyro.com'}</Typography>
                </Box>
              </Box>

              <Box sx={{ display: 'flex', gap: 2 }}>
                <Paper sx={{ p: 1.5, bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}><Clock /></Paper>
                <Box>
                  <Typography variant="h6" fontWeight={700}>Working Hours</Typography>
                  <Typography variant="body2" color="text.secondary">Mon - Sat: 9:00 AM - 7:00 PM</Typography>
                </Box>
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} md={7}>
            <Paper elevation={0} sx={{ p: 4, border: '1px solid', borderColor: 'divider', borderRadius: 4 }}>
              <form onSubmit={handleSubmit}>
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Your Name" name="name" value={formData.name} onChange={handleChange} required />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth label="Mobile Number" name="mobile" value={formData.mobile} onChange={handleChange} required />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Email Address" name="email" type="email" value={formData.email} onChange={handleChange} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth label="Subject" name="subject" value={formData.subject} onChange={handleChange} />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField fullWidth multiline rows={4} label="Message" name="message" value={formData.message} onChange={handleChange} required />
                  </Grid>
                  <Grid item xs={12}>
                    <Button type="submit" variant="contained" size="large" fullWidth startIcon={loading ? <CircularProgress size={20}/> : <Send />} disabled={loading}>
                      {loading ? 'Sending...' : 'Send Message'}
                    </Button>
                  </Grid>
                </Grid>
              </form>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

import { CircularProgress } from '@mui/material';
export default ContactUsPage;

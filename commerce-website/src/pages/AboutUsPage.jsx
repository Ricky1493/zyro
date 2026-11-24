import React from 'react';
import { useSelector } from 'react-redux';
import { Container, Typography, Box, Grid, Paper, Divider } from '@mui/material';
import { Helmet } from 'react-helmet-async';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

const AboutUsPage = () => {
  const { branding, config } = useSelector((state) => state.company);

  return (
    <Box sx={{ py: 8 }}>
      <Helmet>
        <title>About Us | {branding?.websiteName || branding?.companyName}</title>
      </Helmet>
      <Container maxWidth="lg">
        <Grid container spacing={6} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography variant="h3" sx={{ fontWeight: 800, mb: 3 }}>
              Driving Excellence in Automotive Spare Parts
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph sx={{ fontSize: '1.1rem' }}>
              Welcome to {branding?.websiteName || branding?.companyName}. We are dedicated to providing the highest quality automotive components to our customers and partners.
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              With decades of industry experience, we understand the critical importance of reliability and precision in every part we supply. Our extensive catalog is curated to ensure that whether you are a retail customer or a large-scale distributor, you find exactly what you need.
            </Typography>
            <Divider sx={{ my: 4 }} />
            <Box sx={{ display: 'flex', gap: 4 }}>
               <Box>
                  <Typography variant="h4" color="primary" fontWeight={800}>20+</Typography>
                  <Typography variant="body2" color="text.secondary">Years Exp</Typography>
               </Box>
               <Box>
                  <Typography variant="h4" color="primary" fontWeight={800}>50k+</Typography>
                  <Typography variant="body2" color="text.secondary">Genuine Parts</Typography>
               </Box>
               <Box>
                  <Typography variant="h4" color="primary" fontWeight={800}>10k+</Typography>
                  <Typography variant="body2" color="text.secondary">Happy Clients</Typography>
               </Box>
            </Box>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 4, bgcolor: 'grey.50', borderRadius: 4, border: '1px solid', borderColor: 'divider' }}>
               <Typography variant="h5" fontWeight={700} gutterBottom>Our Mission</Typography>
               <Typography variant="body2" color="text.secondary" paragraph>
                  To bridge the gap between world-class automotive engineering and the local market by providing seamless access to authentic spare parts.
               </Typography>
               <Typography variant="h5" fontWeight={700} gutterBottom sx={{ mt: 3 }}>Our Vision</Typography>
               <Typography variant="body2" color="text.secondary">
                  To be the most trusted name in the automotive aftermarket, known for our integrity, innovation, and customer-centric approach.
               </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default AboutUsPage;

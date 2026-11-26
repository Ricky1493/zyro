import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, CircularProgress, 
  Switch, FormControlLabel, Grid, Card, CardContent
} from '@mui/material';
import { Save, Person } from '@mui/icons-material';
import { commerceConfigService } from '../../../services/apiServices';

export default function CustomerSettingsTab() {
  const { user } = useSelector(s => s.caAuth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [config, setConfig] = useState(null);

  useEffect(() => {
    if (user?.companyId) {
      loadConfig();
    }
  }, [user]);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const { data } = await commerceConfigService.get(user.companyId);
      if (data.success && data.data) {
        setConfig(data.data);
      }
    } catch (err) {
      console.error('Error loading config', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await commerceConfigService.save(user.companyId, config);
      if (data.success) {
        setMessage('Customer settings saved!');
      } else {
        setMessage(data.message || 'Error saving settings');
      }
    } catch (err) {
      setMessage('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Person fontSize="small" color="primary" /> Customer & Account Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Authentication & Registration
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.custCustomerLogin || false} onChange={handleChange} name="custCustomerLogin" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow Customer Login</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.custCustomerRegistration || false} onChange={handleChange} name="custCustomerRegistration" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow New Customer Registration</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.custGuestCheckout || false} onChange={handleChange} name="custGuestCheckout" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Guest Checkout (No Login Required)</Typography>}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Features & Experience
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.custWishlist || false} onChange={handleChange} name="custWishlist" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Wishlist</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.custMultipleAddresses || false} onChange={handleChange} name="custMultipleAddresses" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow Multiple Shipping Addresses</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.custLoyaltyPoints || false} onChange={handleChange} name="custLoyaltyPoints" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Loyalty Points Program</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.custOrderHistory || false} onChange={handleChange} name="custOrderHistory" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Order History to Customers</Typography>}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box sx={{ mt: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Button 
          variant="contained" 
          onClick={handleSave} 
          disabled={saving}
          startIcon={saving ? <CircularProgress size={20} /> : <Save />}
          sx={{ borderRadius: 1, px: 3, py: 1, textTransform: 'none', fontWeight: 600 }}
        >
          {saving ? 'Saving...' : 'Save Customer Settings'}
        </Button>
        {message && (
          <Typography variant="body2" sx={{ color: message.includes('successfully') || message.includes('saved') ? 'success.main' : 'error.main', fontWeight: 500 }}>
            {message}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

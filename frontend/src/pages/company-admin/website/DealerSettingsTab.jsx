import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, CircularProgress, 
  Switch, FormControlLabel, Grid, Card, CardContent, Divider
} from '@mui/material';
import { Save, Storefront } from '@mui/icons-material';
import { commerceConfigService } from '../../../services/apiServices';

export default function DealerSettingsTab() {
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
        setMessage('Dealer settings saved!');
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
        <Storefront fontSize="small" color="primary" /> Dealer Network Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Access & Onboarding
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.dlrDealerLogin || false} onChange={handleChange} name="dlrDealerLogin" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow Dealer Login</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.dlrDealerRegistration || false} onChange={handleChange} name="dlrDealerRegistration" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow New Dealer Registration</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.dlrRegistrationApproval || false} onChange={handleChange} name="dlrRegistrationApproval" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Requires Approval for Registration</Typography>}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Pricing & Credit
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.dlrDealerPricing || false} onChange={handleChange} name="dlrDealerPricing" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Dealer Specific Pricing</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.dlrBulkOrders || false} onChange={handleChange} name="dlrBulkOrders" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Allow Bulk/Wholesale Orders</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.dlrCreditLimit || false} onChange={handleChange} name="dlrCreditLimit" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Credit Limit & Tracking</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.dlrOutstandingTracking || false} onChange={handleChange} name="dlrOutstandingTracking" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Outstanding Balance to Dealers</Typography>}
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
          sx={{ borderRadius: 2, px: 3, py: 1, textTransform: 'none', fontWeight: 600 }}
        >
          {saving ? 'Saving...' : 'Save Dealer Settings'}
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

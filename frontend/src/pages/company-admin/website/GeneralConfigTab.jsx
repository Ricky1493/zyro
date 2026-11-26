import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, TextField, Button, CircularProgress, 
  Switch, FormControlLabel, Grid, Card, CardContent, Divider
} from '@mui/material';
import { Save, Language } from '@mui/icons-material';
import { commerceConfigService } from '../../../services/apiServices';

export default function GeneralConfigTab() {
  const { user } = useSelector(s => s.caAuth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [fullConfig, setFullConfig] = useState(null);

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
        setFullConfig(data.data);
      }
    } catch (err) {
      console.error('Error loading commerce config', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFullConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await commerceConfigService.save(user.companyId, fullConfig);
      if (data.success) {
        setMessage('Website general configuration saved successfully!');
      } else {
        setMessage(data.message || 'Error saving configuration');
      }
    } catch (err) {
      setMessage('Error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Language fontSize="small" color="primary" /> General & SEO Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Website Details
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <FormControlLabel
                  control={<Switch checked={fullConfig?.webStatus || false} onChange={handleChange} name="webStatus" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Customer Website</Typography>}
                />
                <TextField 
                  fullWidth label="Website Name" name="webName" 
                  value={fullConfig?.webName || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Domain / URL" name="webUrl" 
                  value={fullConfig?.webUrl || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                  placeholder="https://www.example.com"
                />
                <TextField 
                  fullWidth label="Support Email" name="webSupportEmail" 
                  value={fullConfig?.webSupportEmail || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Support Mobile" name="webSupportMobile" 
                  value={fullConfig?.webSupportMobile || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Footer Text" name="webFooterText" 
                  value={fullConfig?.webFooterText || ''} onChange={handleChange} 
                  variant="outlined" size="small" multiline rows={2}
                />
                <TextField 
                  fullWidth label="Copyright Text" name="webCopyrightText" 
                  value={fullConfig?.webCopyrightText || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                SEO Settings
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField 
                  fullWidth label="Meta Title" name="seoMetaTitle" 
                  value={fullConfig?.seoMetaTitle || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Meta Description" name="seoMetaDescription" 
                  value={fullConfig?.seoMetaDescription || ''} onChange={handleChange} 
                  variant="outlined" size="small" multiline rows={2}
                />
                <TextField 
                  fullWidth label="Meta Keywords" name="seoMetaKeywords" 
                  value={fullConfig?.seoMetaKeywords || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                  placeholder="comma, separated, keywords"
                />
                <TextField 
                  fullWidth label="Canonical URL" name="seoCanonicalUrl" 
                  value={fullConfig?.seoCanonicalUrl || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Google Analytics ID" name="seoGoogleAnalytics" 
                      value={fullConfig?.seoGoogleAnalytics || ''} onChange={handleChange} 
                      variant="outlined" size="small" placeholder="G-XXXXXXXXXX"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField 
                      fullWidth label="Google Tag Manager ID" name="seoGoogleTagManager" 
                      value={fullConfig?.seoGoogleTagManager || ''} onChange={handleChange} 
                      variant="outlined" size="small" placeholder="GTM-XXXXXXX"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth label="Facebook Pixel ID" name="seoFacebookPixel" 
                      value={fullConfig?.seoFacebookPixel || ''} onChange={handleChange} 
                      variant="outlined" size="small"
                    />
                  </Grid>
                </Grid>
              </Box>

              <Divider sx={{ my: 3 }} />

              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                WhatsApp Integration
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField 
                  fullWidth label="WhatsApp Number" name="waNumber" 
                  value={fullConfig?.waNumber || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <FormControlLabel
                    control={<Switch checked={fullConfig?.waOrderNotif || false} onChange={handleChange} name="waOrderNotif" size="small" />}
                    label={<Typography variant="body2">Order Notifs</Typography>}
                  />
                  <FormControlLabel
                    control={<Switch checked={fullConfig?.waEnquiryNotif || false} onChange={handleChange} name="waEnquiryNotif" size="small" />}
                    label={<Typography variant="body2">Enquiry Notifs</Typography>}
                  />
                  <FormControlLabel
                    control={<Switch checked={fullConfig?.waOtpNotif || false} onChange={handleChange} name="waOtpNotif" size="small" />}
                    label={<Typography variant="body2">OTP Notifs</Typography>}
                  />
                </Box>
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
          {saving ? 'Saving...' : 'Save Configuration'}
        </Button>
        {message && (
          <Typography variant="body2" sx={{ color: message.includes('successfully') ? 'success.main' : 'error.main', fontWeight: 500 }}>
            {message}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

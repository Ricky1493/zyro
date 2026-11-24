import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, Typography, Button, Paper, Grid, TextField, 
  Divider, InputAdornment, IconButton, Chip, Stack
} from '@mui/material';
import { 
  Save, Language, Facebook, Twitter, Instagram, LinkedIn, 
  Email, Phone, LocationOn, WhatsApp, Map, ViewColumn, Article, OpenInNew 
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import { cmsService } from '../../../services/apiServices';

export default function FooterManager() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const [formData, setFormData] = useState({
    col1Title: 'Get to Know Us',
    col2Title: 'Connect with Us',
    col3Title: 'Business & Fleet',
    col4Title: 'Policies & Help',
    footerDescription: 'Welcome to our official website. We provide the best services and products to our customers worldwide.',
    copyrightText: '© 2026 Acme Corp. All rights reserved.',
    address: '123 Business Avenue, Tech City, 10001',
    email: 'contact@acmecorp.com',
    phone: '+1 234 567 8900',
    whatsapp: '+1 234 567 8900',
    googleMapUrl: 'https://maps.google.com/...',
    socialFacebook: 'https://facebook.com/acme',
    socialTwitter: 'https://twitter.com/acme',
    socialInstagram: 'https://instagram.com/acme',
    socialLinkedIn: 'https://linkedin.com/company/acme',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    if (user?.companyId) {
      loadSettings();
    }
  }, [user]);

  const loadSettings = async () => {
    try {
      setIsLoading(true);
      const res = await cmsService.getFooterSettings(user.companyId);
      if (res.data?.success && res.data.data) {
        setFormData(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData({ ...formData, [field]: e.target.value });
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const res = await cmsService.saveFooterSettings(user.companyId, formData);
      if (res.data?.success) {
        toast.success('Footer settings saved successfully');
      } else {
        toast.error(res.data?.message || 'Failed to save settings');
      }
    } catch (err) {
      console.error("Save error:", err.response?.data || err);
      toast.error(err.response?.data?.Message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1100, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>Footer Management</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your storefront footer column titles, company description, contact details, and social links.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button 
            variant="outlined" 
            startIcon={<Article />} 
            onClick={() => navigate('/ca/website/pages')}
            sx={{ borderRadius: 2 }}
          >
            Manage Static Pages
          </Button>
          <Button 
            variant="contained" 
            startIcon={<Save />} 
            onClick={handleSave} 
            disabled={isSaving}
            sx={{ borderRadius: 2, px: 3 }}
          >
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* ── 1. Footer Column Titles ── */}
        <Grid item xs={12}>
          <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <ViewColumn color="primary" /> Storefront Footer Column Titles
              </Typography>
              <Chip label="Dynamic 4 Columns" color="primary" size="small" variant="outlined" sx={{ fontWeight: 600 }} />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Customize the heading titles for each column in your storefront footer. In <strong>Static Pages</strong>, you can assign each page to one of these 4 columns.
            </Typography>

            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label="Column 1 Title"
                  value={formData.col1Title || ''}
                  onChange={handleChange('col1Title')}
                  helperText="Default: Get to Know Us"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label="Column 2 Title"
                  value={formData.col2Title || ''}
                  onChange={handleChange('col2Title')}
                  helperText="Default: Connect with Us"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label="Column 3 Title"
                  value={formData.col3Title || ''}
                  onChange={handleChange('col3Title')}
                  helperText="Default: Business & Fleet"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  label="Column 4 Title"
                  value={formData.col4Title || ''}
                  onChange={handleChange('col4Title')}
                  helperText="Default: Policies & Help"
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* General Information */}
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Language color="primary" /> General Information
            </Typography>
            
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Footer Description (About Us brief)"
              value={formData.footerDescription}
              onChange={handleChange('footerDescription')}
              sx={{ mb: 3 }}
            />
            
            <TextField
              fullWidth
              label="Copyright Text"
              value={formData.copyrightText}
              onChange={handleChange('copyrightText')}
              sx={{ mb: 3 }}
            />

            <Divider sx={{ my: 3 }} />
            
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <LocationOn color="primary" /> Contact Details
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Physical Address"
                  value={formData.address}
                  onChange={handleChange('address')}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><LocationOn fontSize="small" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email Address"
                  value={formData.email}
                  onChange={handleChange('email')}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Email fontSize="small" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  value={formData.phone}
                  onChange={handleChange('phone')}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Phone fontSize="small" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="WhatsApp Number"
                  value={formData.whatsapp}
                  onChange={handleChange('whatsapp')}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><WhatsApp fontSize="small" /></InputAdornment>,
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Google Map Embed URL"
                  value={formData.googleMapUrl}
                  onChange={handleChange('googleMapUrl')}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><Map fontSize="small" /></InputAdornment>,
                  }}
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Social Media Links */}
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3, borderRadius: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Language color="primary" /> Social Media Links
            </Typography>
            
            <TextField
              fullWidth
              label="Facebook URL"
              value={formData.socialFacebook}
              onChange={handleChange('socialFacebook')}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Facebook sx={{ color: '#1877F2' }} /></InputAdornment>,
              }}
            />
            
            <TextField
              fullWidth
              label="Twitter / X URL"
              value={formData.socialTwitter}
              onChange={handleChange('socialTwitter')}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Twitter sx={{ color: '#1DA1F2' }} /></InputAdornment>,
              }}
            />
            
            <TextField
              fullWidth
              label="Instagram URL"
              value={formData.socialInstagram}
              onChange={handleChange('socialInstagram')}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><Instagram sx={{ color: '#E4405F' }} /></InputAdornment>,
              }}
            />
            
            <TextField
              fullWidth
              label="LinkedIn URL"
              value={formData.socialLinkedIn}
              onChange={handleChange('socialLinkedIn')}
              sx={{ mb: 3 }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><LinkedIn sx={{ color: '#0A66C2' }} /></InputAdornment>,
              }}
            />

            <Box sx={{ mt: 2, p: 2, bgcolor: 'primary.50', borderRadius: 2, border: '1px dashed', borderColor: 'primary.main' }}>
              <Typography variant="body2" color="primary.dark">
                <strong>Tip:</strong> Leave a social media URL blank to hide its icon from your website's footer automatically.
              </Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}

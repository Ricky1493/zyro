import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, TextField, Button, CircularProgress, 
  Grid, Card, CardContent, InputAdornment, Avatar,
  Switch, FormControlLabel, Chip, Divider
} from '@mui/material';
import { Save, Palette, Upload, Image as ImageIcon, Verified, HourglassEmpty } from '@mui/icons-material';
import { brandingService } from '../../../services/apiServices';
import { getImageUrl } from '../../../utils/imageUtils';

export default function BrandingTab() {
  const { user } = useSelector(s => s.caAuth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [branding, setBranding] = useState({
    themeColor: '#1976d2',
    primaryColor: '#1976d2',
    secondaryColor: '#dc004e',
    headerStyle: 'standard',
    footerStyle: 'standard',
    loaderSubtitle: 'Loading genuine parts & store catalog…',
    loaderBadge: 'OEM Official',
    showLoader: true
  });
  
  const [logoPreview, setLogoPreview] = useState(null);
  const [faviconPreview, setFaviconPreview] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);

  const logoRef = useRef(null);
  const faviconRef = useRef(null);

  useEffect(() => {
    if (user?.companyId) {
      loadBranding();
    }
  }, [user]);



  const loadBranding = async () => {
    setLoading(true);
    try {
      const { data } = await brandingService.get(user.companyId);
      if (data.success && data.data) {
        setBranding(prev => ({ ...prev, ...data.data }));
        if (data.data.logoUrl) setLogoPreview(getImageUrl(data.data.logoUrl));
        if (data.data.faviconUrl) setFaviconPreview(getImageUrl(data.data.faviconUrl));
      }
    } catch (err) {
      console.error('Error loading branding', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setBranding(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      if (type === 'logo') {
        setLogoPreview(reader.result);
        setLogoFile(file);
      } else {
        setFaviconPreview(reader.result);
        setFaviconFile(file);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    
    const formData = new FormData();
    formData.append('ThemeColor', branding.themeColor || '');
    formData.append('PrimaryColor', branding.primaryColor || '');
    formData.append('SecondaryColor', branding.secondaryColor || '');
    formData.append('HeaderStyle', branding.headerStyle || '');
    formData.append('FooterStyle', branding.footerStyle || '');
    
    // WebsiteName and contact details might come from Company info, but we can pass them if branding has them.
    if (branding.websiteName) formData.append('WebsiteName', branding.websiteName);
    if (branding.contactEmail) formData.append('ContactEmail', branding.contactEmail);
    if (branding.contactPhone) formData.append('ContactPhone', branding.contactPhone);
    if (branding.contactAddress) formData.append('ContactAddress', branding.contactAddress);

    formData.append('LoaderSubtitle', branding.loaderSubtitle || '');
    formData.append('LoaderBadge', branding.loaderBadge || '');
    formData.append('ShowLoader', branding.showLoader !== false ? 'true' : 'false');

    if (logoFile) formData.append('Logo', logoFile);
    if (faviconFile) formData.append('Favicon', faviconFile);

    try {
      const { data } = await brandingService.save(user.companyId, formData);
      if (data.success) {
        setMessage('Branding updated successfully!');
      } else {
        setMessage(data.message || 'Error updating branding');
      }
    } catch (err) {
      setMessage('Error updating branding');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Palette fontSize="small" color="primary" /> Branding & UI Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Brand Assets
              </Typography>
              
              <Box sx={{ mb: 4 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Website Logo</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ 
                    width: 120, height: 60, border: '1px dashed #ccc', borderRadius: 1, 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#fafafa', overflow: 'hidden'
                  }}>
                    {logoPreview ? <img src={logoPreview} alt="Logo" style={{ maxWidth: '100%', maxHeight: '100%' }} /> : <ImageIcon sx={{ color: '#ccc' }} />}
                  </Box>
                  <Button variant="outlined" startIcon={<Upload />} size="small" onClick={() => logoRef.current?.click()}>
                    Upload Logo
                  </Button>
                  <input type="file" ref={logoRef} hidden accept="image/*" onChange={(e) => handleFileChange(e, 'logo')} />
                </Box>
              </Box>

              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>Favicon</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar variant="rounded" sx={{ width: 40, height: 40, border: '1px dashed #ccc', bgcolor: '#fafafa' }} src={faviconPreview}>
                    {!faviconPreview && <ImageIcon sx={{ color: '#ccc', fontSize: 20 }} />}
                  </Avatar>
                  <Button variant="outlined" startIcon={<Upload />} size="small" onClick={() => faviconRef.current?.click()}>
                    Upload Favicon
                  </Button>
                  <input type="file" ref={faviconRef} hidden accept="image/*" onChange={(e) => handleFileChange(e, 'favicon')} />
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Theme Colors & Styling
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <TextField 
                  fullWidth label="Primary Color" name="primaryColor" 
                  value={branding.primaryColor || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: branding.primaryColor || '#ccc' }} />
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField 
                  fullWidth label="Secondary Color" name="secondaryColor" 
                  value={branding.secondaryColor || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: branding.secondaryColor || '#ccc' }} />
                      </InputAdornment>
                    ),
                  }}
                />

                <TextField 
                  fullWidth label="Website Name (Branding)" name="websiteName" 
                  value={branding.websiteName || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                />

                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField 
                      select fullWidth label="Header Style" name="headerStyle" 
                      value={branding.headerStyle || 'standard'} onChange={handleChange} 
                      variant="outlined" size="small"
                      SelectProps={{ native: true }}
                    >
                      <option value="standard">Standard</option>
                      <option value="centered">Centered</option>
                      <option value="minimal">Minimal</option>
                      <option value="transparent">Transparent</option>
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField 
                      select fullWidth label="Footer Style" name="footerStyle" 
                      value={branding.footerStyle || 'standard'} onChange={handleChange} 
                      variant="outlined" size="small"
                      SelectProps={{ native: true }}
                    >
                      <option value="standard">Standard</option>
                      <option value="detailed">Detailed</option>
                      <option value="minimal">Minimal</option>
                    </TextField>
                  </Grid>
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Storefront Preloader Screen Settings */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <HourglassEmpty fontSize="small" color="primary" /> Storefront Preloader Screen
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Configure the full-screen spinning loader displayed on website launch while catalog and products load.
                  </Typography>
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={branding.showLoader !== false}
                      onChange={(e) => setBranding(prev => ({ ...prev, showLoader: e.target.checked }))}
                      color="primary"
                    />
                  }
                  label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Enable Preloader</Typography>}
                />
              </Box>

              <Divider sx={{ mb: 3 }} />

              <Grid container spacing={3} alignItems="center">
                <Grid item xs={12} md={7}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <TextField
                      fullWidth
                      label="Loading Subtitle / Tagline"
                      name="loaderSubtitle"
                      placeholder="e.g. Loading genuine parts & store catalog…"
                      value={branding.loaderSubtitle || ''}
                      onChange={handleChange}
                      variant="outlined"
                      size="small"
                      helperText="Text displayed underneath the brand logo while sections load"
                    />
                    <TextField
                      fullWidth
                      label="Badge Label"
                      name="loaderBadge"
                      placeholder="e.g. OEM Official / Official Store"
                      value={branding.loaderBadge || ''}
                      onChange={handleChange}
                      variant="outlined"
                      size="small"
                      helperText="Verification chip shown beside the company name"
                    />
                  </Box>
                </Grid>

                {/* Live Preloader Miniature Preview */}
                <Grid item xs={12} md={5}>
                  <Box
                    sx={{
                      p: 3,
                      borderRadius: 2,
                      bgcolor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      textAlign: 'center',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      position: 'relative'
                    }}
                  >
                    <Typography variant="caption" sx={{ position: 'absolute', top: 8, left: 12, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                      Live Preview
                    </Typography>

                    {/* Miniature Spinning Ring */}
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        mt: 1.5,
                        mb: 1.5,
                        borderRadius: '50%',
                        border: '3px solid #e2e8f0',
                        borderTopColor: branding.primaryColor || '#1976d2',
                        borderRightColor: branding.primaryColor || '#1976d2',
                        animation: 'spin 1s linear infinite'
                      }}
                    >
                      <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                    </Box>

                    {/* Logo or Brand Name */}
                    {logoPreview ? (
                      <Box
                        component="img"
                        src={logoPreview}
                        alt="Logo Preview"
                        sx={{ maxHeight: 36, maxWidth: 160, objectFit: 'contain', mb: 0.8 }}
                      />
                    ) : (
                      <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 0.5 }}>
                        {branding.websiteName || 'Gabriel India'}
                      </Typography>
                    )}

                    {branding.loaderBadge && (
                      <Chip
                        icon={<Verified sx={{ fontSize: 13, color: `${branding.primaryColor || '#1976d2'} !important` }} />}
                        label={branding.loaderBadge}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: `${branding.primaryColor || '#1976d2'}15`,
                          color: branding.primaryColor || '#1976d2',
                          mb: 1
                        }}
                      />
                    )}

                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.75rem' }}>
                      {branding.loaderSubtitle || 'Loading genuine parts & store catalog…'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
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
          {saving ? 'Saving...' : 'Save Branding'}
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

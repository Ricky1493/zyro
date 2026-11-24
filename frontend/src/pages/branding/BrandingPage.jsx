import { useEffect, useState } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, TextField, MenuItem,
  Button, CircularProgress, Alert, Avatar, IconButton, Tooltip,
} from '@mui/material';
import { Save, CloudUpload, Palette } from '@mui/icons-material';
import { companyService, brandingService } from '../../services/apiServices';
import { getImageUrl } from '../../utils/imageUtils';
import { useForm } from 'react-hook-form';

export default function BrandingPage({ companyId: propCompanyId }) {
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(propCompanyId || '');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [faviconPreview, setFaviconPreview] = useState('');

  const { register, handleSubmit, reset, watch } = useForm({
    defaultValues: { themeColor: '#6366f1' },
  });
  const themeColor = watch('themeColor');

  useEffect(() => {
    if (!propCompanyId) {
      companyService.getAll({ pageSize: 999 }).then(({ data }) => setCompanies(data.data?.items || []));
    }
  }, [propCompanyId]);

  useEffect(() => {
    if (propCompanyId) {
      loadBranding(propCompanyId);
    }
  }, [propCompanyId]);

  const loadBranding = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    try {
      const { data } = await brandingService.get(companyId);
      if (data.data) {
        const d = data.data;
        reset({ themeColor: d.themeColor, websiteName: d.websiteName,
          contactEmail: d.contactEmail, contactPhone: d.contactPhone, contactAddress: d.contactAddress });
        setLogoPreview(d.logoUrl ? getImageUrl(d.logoUrl) : '');
        setFaviconPreview(d.faviconUrl ? getImageUrl(d.faviconUrl) : '');
      }
    } catch {} finally { setLoading(false); }
  };

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (type === 'logo') { setLogoFile(file); setLogoPreview(url); }
    else { setFaviconFile(file); setFaviconPreview(url); }
  };

  const onSubmit = async (values) => {
    setSaving(true); setSuccess(''); setError('');
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (logoFile) fd.append('logo', logoFile);
      if (faviconFile) fd.append('favicon', faviconFile);
      await brandingService.save(selectedCompany, fd);
      setSuccess('Branding saved successfully!');
    } catch { setError('Failed to save branding.'); }
    finally { setSaving(false); }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Company Branding</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Manage logo, favicon, theme color, and contact info per company
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {!propCompanyId && (
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Select Company</Typography>
                <TextField id="brand-company" select fullWidth label="Company" value={selectedCompany}
                  onChange={(e) => loadBranding(e.target.value)}>
                  {companies.map((c) => <MenuItem key={c.id} value={c.id}>{c.companyName}</MenuItem>)}
                </TextField>

                {selectedCompany && !loading && (
                  <Box sx={{ mt: 3, textAlign: 'center' }}>
                    <Avatar src={logoPreview} sx={{
                      width: 80, height: 80, mx: 'auto', mb: 1,
                      bgcolor: themeColor || '#6366f1', fontSize: '2rem',
                      border: `3px solid ${themeColor || '#6366f1'}`,
                    }}>
                      {companies.find(c => c.id == selectedCompany)?.companyName?.[0]}
                    </Avatar>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Logo Preview</Typography>

                    {faviconPreview && (
                      <Box sx={{ mt: 2 }}>
                        <img src={faviconPreview} alt="Favicon" style={{ width: 32, height: 32 }} />
                        <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary' }}>Favicon</Typography>
                      </Box>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        )}

        <Grid item xs={12} md={propCompanyId ? 12 : 8}>
          {!selectedCompany ? (
            <Card><CardContent sx={{ p: 4, textAlign: 'center' }}>
              <Typography sx={{ color: 'text.secondary' }}>Select a company to manage branding</Typography>
            </CardContent></Card>
          ) : loading ? <CircularProgress /> : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <Grid container spacing={3}>
                {/* File Uploads */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Assets</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <Box>
                            <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>Company Logo</Typography>
                            <Button component="label" variant="outlined" startIcon={<CloudUpload />} fullWidth size="small">
                              Upload Logo
                              <input id="brand-logo" type="file" hidden accept="image/*" onChange={(e) => handleFileChange(e, 'logo')} />
                            </Button>
                          </Box>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <Box>
                            <Typography variant="body2" sx={{ mb: 1, color: 'text.secondary' }}>Favicon (32×32)</Typography>
                            <Button component="label" variant="outlined" startIcon={<CloudUpload />} fullWidth size="small">
                              Upload Favicon
                              <input id="brand-favicon" type="file" hidden accept="image/*" onChange={(e) => handleFileChange(e, 'favicon')} />
                            </Button>
                          </Box>
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Theme & Name */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Identity</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={8}>
                          <TextField id="brand-name" label="Website Name" fullWidth {...register('websiteName')} />
                        </Grid>
                        <Grid item xs={12} sm={4}>
                          <TextField id="brand-color" label="Theme Color" fullWidth {...register('themeColor')}
                            slotProps={{ input: { startAdornment: <Box sx={{ width: 20, height: 20, bgcolor: themeColor, borderRadius: 0.5, mr: 1 }} /> } }} />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Contact */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent sx={{ p: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Contact Information</Typography>
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <TextField id="brand-email" label="Contact Email" fullWidth {...register('contactEmail')} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField id="brand-phone" label="Contact Phone" fullWidth {...register('contactPhone')} />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField id="brand-address" label="Contact Address" multiline rows={2} fullWidth {...register('contactAddress')} />
                        </Grid>
                      </Grid>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              {success && <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert>}
              {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                <Button id="brand-save" type="submit" variant="contained"
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />} disabled={saving}>
                  Save Branding
                </Button>
              </Box>
            </form>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}

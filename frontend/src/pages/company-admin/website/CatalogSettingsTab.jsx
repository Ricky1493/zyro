import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, Button, CircularProgress, 
  Switch, FormControlLabel, Grid, Card, CardContent,
  FormControl, Select, MenuItem, TextField, Chip, Stack
} from '@mui/material';
import { Save, LibraryBooks, ShoppingCart, Search, TrendingUp } from '@mui/icons-material';
import { commerceConfigService } from '../../../services/apiServices';

export default function CatalogSettingsTab() {
  const { user } = useSelector(s => s.caAuth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [config, setConfig] = useState(null);
  const [trendingKeywords, setTrendingKeywords] = useState('');

  useEffect(() => {
    if (user?.companyId) {
      loadConfig();
    }
  }, [user]);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const [cfgRes, trendRes] = await Promise.all([
        commerceConfigService.get(user.companyId),
        commerceConfigService.getTrendingSearches(user.companyId).catch(() => ({ data: { data: '' } }))
      ]);
      if (cfgRes.data?.success && cfgRes.data.data) {
        setConfig(cfgRes.data.data);
      }
      if (trendRes.data?.data) {
        setTrendingKeywords(trendRes.data.data);
      }
    } catch (err) {
      console.error('Error loading config', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const [cfgRes] = await Promise.all([
        commerceConfigService.save(user.companyId, config),
        commerceConfigService.saveTrendingSearches(user.companyId, trendingKeywords)
      ]);
      if (cfgRes.data?.success) {
        setMessage('Catalog & Search settings saved successfully!');
      } else {
        setMessage(cfgRes.data?.message || 'Error saving settings');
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
        <LibraryBooks fontSize="small" color="primary" /> Catalog & Product Display Settings
      </Typography>

      {/* Ordering & Enquiry Mode */}
      <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid #c7d2fe', bgcolor: '#f5f3ff', boxShadow: '0 4px 14px rgba(124, 58, 237, 0.08)' }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <ShoppingCart sx={{ color: '#7c3aed' }} />
            <Typography variant="subtitle1" fontWeight={800} color="#4c1d95">
              Website Ordering & Enquiry Mode
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Control whether storefront customers can purchase products online with Razorpay, request B2B quotations, or both.
          </Typography>

          <FormControl fullWidth size="small" sx={{ bgcolor: '#fff', borderRadius: 1.5, maxWidth: 450 }}>
            <Select
              name="websiteOrderingMode"
              value={config?.websiteOrderingMode ?? 3}
              onChange={handleChange}
            >
              <MenuItem value={3}>
                <strong>Both Online Orders & B2B Enquiry (Recommended)</strong>
              </MenuItem>
              <MenuItem value={1}>
                Enquiry Only (Quotation & Lead Capture)
              </MenuItem>
              <MenuItem value={2}>
                Online Orders Only (Direct E-Commerce)
              </MenuItem>
              <MenuItem value={0}>
                Catalog Showcase Only (No cart / enquiry)
              </MenuItem>
            </Select>
          </FormControl>
        </CardContent>
      </Card>

      {/* Trending / Popular Searches Card */}
      <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(0,0,0,0.03)' }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <Search sx={{ color: 'primary.main' }} />
            <Typography variant="subtitle1" fontWeight={800} color="text.primary">
              Trending / Popular Search Keywords
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Define the popular search keywords and chips shown to customers in the store search bar autocomplete. Enter terms separated by commas.
          </Typography>

          <TextField
            fullWidth
            size="small"
            value={trendingKeywords}
            onChange={(e) => setTrendingKeywords(e.target.value)}
            placeholder="e.g. Shock Absorbers, Brake Pads, Monoshock, Front Fork, Damper Assembly, Disc Kits"
            sx={{ bgcolor: '#fff', mb: 2 }}
          />

          <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 2, border: '1px dashed #cbd5e1' }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
              <TrendingUp sx={{ fontSize: 16, color: 'primary.main' }} /> STOREFRONT CHIP PREVIEW
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {trendingKeywords
                .split(',')
                .map(k => k.trim())
                .filter(Boolean)
                .map((term, i) => (
                  <Chip
                    key={i}
                    icon={<Search sx={{ fontSize: '14px !important' }} />}
                    label={term}
                    size="small"
                    variant="outlined"
                    sx={{ bgcolor: '#fff', borderColor: '#cbd5e1', fontWeight: 600, fontSize: '0.75rem' }}
                  />
                ))}
              {(!trendingKeywords || trendingKeywords.trim() === '') && (
                <Typography variant="caption" color="text.secondary">
                  No custom keywords configured. Default category terms will be shown.
                </Typography>
              )}
            </Stack>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Visibility Settings
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.catShowPrice ?? true} onChange={handleChange} name="catShowPrice" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Product Price</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.catShowStock ?? true} onChange={handleChange} name="catShowStock" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Stock Availability</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.catShowDealerPrice ?? false} onChange={handleChange} name="catShowDealerPrice" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Dealer Pricing (if logged in)</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.catShowRelated ?? true} onChange={handleChange} name="catShowRelated" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Related Products</Typography>}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Media & Resources
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.catShowDocuments ?? true} onChange={handleChange} name="catShowDocuments" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Product Documents (PDFs, Manuals)</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.catShowVideos ?? true} onChange={handleChange} name="catShowVideos" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Show Product Videos</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.prodReviews ?? false} onChange={handleChange} name="prodReviews" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Customer Reviews</Typography>}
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
          {saving ? 'Saving...' : 'Save Catalog Settings'}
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

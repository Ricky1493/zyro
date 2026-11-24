import { useEffect, useState } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, TextField, MenuItem,
  Button, CircularProgress, Alert, Switch, Divider, alpha, useTheme, Chip,
} from '@mui/material';
import {
  Language, Save, ShoppingCart, QuestionAnswer, Shuffle,
} from '@mui/icons-material';
import { commerceConfigService } from '../../services/apiServices';

const OrderingModeCard = ({ value, selected, onChange, icon, title, description, chipLabel }) => {
  const theme = useTheme();
  const isSelected = selected === value;

  return (
    <Card
      onClick={() => onChange(value)}
      sx={{
        cursor: 'pointer',
        border: `2px solid ${isSelected ? theme.palette.primary.main : theme.palette.divider}`,
        background: isSelected ? alpha(theme.palette.primary.main, 0.04) : 'background.paper',
        transition: 'all 0.15s ease',
        '&:hover': {
          border: `2px solid ${isSelected ? theme.palette.primary.main : alpha(theme.palette.primary.main, 0.4)}`,
          background: alpha(theme.palette.primary.main, 0.03),
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
          <Box sx={{
            width: 40, height: 40, borderRadius: '10px',
            bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.15) : alpha(theme.palette.text.secondary, 0.07),
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: isSelected ? 'primary.main' : 'text.secondary',
          }}>
            {icon}
          </Box>
          <Box sx={{
            width: 18, height: 18, borderRadius: '50%',
            border: `2px solid ${isSelected ? theme.palette.primary.main : theme.palette.divider}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            {isSelected && (
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main' }} />
            )}
          </Box>
        </Box>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>{title}</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', lineHeight: 1.5, display: 'block' }}>{description}</Typography>
        {chipLabel && (
          <Box sx={{ mt: 1.5 }}>
            <Chip label={chipLabel} size="small" variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
          </Box>
        )}
      </CardContent>
    </Card>
  );
};

const FeatureToggle = ({ id, label, description, checked, onChange }) => (
  <Box sx={{
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    py: 1.75, borderBottom: '1px solid', borderColor: 'divider',
    '&:last-child': { borderBottom: 'none' },
  }}>
    <Box>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
      {description && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{description}</Typography>
      )}
    </Box>
    <Switch id={id} checked={checked} onChange={onChange} size="small" color="primary" />
  </Box>
);

export default function WebsiteModulePage({ companyId }) {
  const [cfg, setCfg] = useState({
    websiteOrderingMode: 3,
    custCustomerLogin: true,
    custGuestCheckout: true,
    dlrDealerLogin: false,
    dlrDealerPricing: false,
    webBlogs: false,
    webTestimonials: false,
    webSeo: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (companyId) {
      setLoading(true);
      commerceConfigService.get(companyId)
        .then(({ data }) => {
          if (data.data) setCfg(prev => ({ ...prev, ...data.data }));
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [companyId]);

  const toggle = (key) => setCfg(prev => ({ ...prev, [key]: !prev[key] }));

  const handleSave = async () => {
    setSaving(true); setSuccess(''); setError('');
    try {
      await commerceConfigService.save(companyId, cfg);
      setSuccess('Website settings saved successfully!');
    } catch {
      setError('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (!companyId) {
    return (
      <Box sx={{ py: 4, textAlign: 'center' }}>
        <Language sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
        <Typography color="text.secondary">Select a company to configure website settings</Typography>
      </Box>
    );
  }

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box>
      {success && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>{error}</Alert>}

      <Grid container spacing={3}>
        {/* Ordering Mode */}
        <Grid item xs={12}>
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>Website Ordering Mode</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Choose how customers interact with your product catalog
            </Typography>
          </Box>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <OrderingModeCard
                value={1}
                selected={cfg.websiteOrderingMode}
                onChange={(v) => setCfg(prev => ({ ...prev, websiteOrderingMode: v }))}
                icon={<QuestionAnswer />}
                title="Enquiry Only"
                description="Visitors submit product enquiries. Best for B2B or custom-quote businesses like Gabriel."
                chipLabel="Best for: Gabriel India"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <OrderingModeCard
                value={2}
                selected={cfg.websiteOrderingMode}
                onChange={(v) => setCfg(prev => ({ ...prev, websiteOrderingMode: v }))}
                icon={<ShoppingCart />}
                title="Order Only"
                description="Standard e-commerce flow — cart, checkout, payment, and order confirmation."
                chipLabel="Best for: Direct retail"
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <OrderingModeCard
                value={3}
                selected={cfg.websiteOrderingMode}
                onChange={(v) => setCfg(prev => ({ ...prev, websiteOrderingMode: v }))}
                icon={<Shuffle />}
                title="Both (Enquiry + Order)"
                description="Customers can place an order OR send a product enquiry. Best for hybrid businesses like Gupta Motors."
                chipLabel="Best for: Gupta Motors"
              />
            </Grid>
          </Grid>
        </Grid>

        {/* Customer Portal */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Customer Portal</Typography>
              </Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                Controls for customer-facing website features
              </Typography>
              <FeatureToggle
                id="web-customer-login"
                label="Customer Login"
                description="Allow customers to register and log in"
                checked={cfg.custCustomerLogin}
                onChange={() => toggle('custCustomerLogin')}
              />
              <FeatureToggle
                id="web-guest-checkout"
                label="Guest Checkout"
                description="Allow ordering without registration"
                checked={cfg.custGuestCheckout}
                onChange={() => toggle('custGuestCheckout')}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Dealer Portal */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>Dealer Portal</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                Same website — dealers see dealer-specific pricing and features
              </Typography>
              <FeatureToggle
                id="web-dealer-login"
                label="Dealer Login"
                description="Allow dealers to log in via the same website"
                checked={cfg.dlrDealerLogin}
                onChange={() => toggle('dlrDealerLogin')}
              />
              <FeatureToggle
                id="web-dealer-pricing"
                label="Dealer Pricing"
                description="Show special dealer pricing to logged-in dealers"
                checked={cfg.dlrDealerPricing}
                onChange={() => toggle('dlrDealerPricing')}
              />
            </CardContent>
          </Card>
        </Grid>

        {/* Website Content Features */}
        <Grid item xs={12}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>Website Content</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                Enable content sections for the public website
              </Typography>
              <Grid container spacing={0}>
                <Grid item xs={12} md={4}>
                  <FeatureToggle id="web-blogs" label="Blog Section" description="Publish articles and news" checked={cfg.webBlogs} onChange={() => toggle('webBlogs')} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FeatureToggle id="web-testimonials" label="Testimonials" description="Customer reviews section" checked={cfg.webTestimonials} onChange={() => toggle('webTestimonials')} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FeatureToggle id="web-seo" label="SEO Tools" description="Meta tags, sitemaps, and SEO settings" checked={cfg.webSeo} onChange={() => toggle('webSeo')} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Save */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
        <Button
          id="website-save"
          variant="contained"
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
          onClick={handleSave}
          disabled={saving}
          size="large"
        >
          Save Website Settings
        </Button>
      </Box>
    </Box>
  );
}

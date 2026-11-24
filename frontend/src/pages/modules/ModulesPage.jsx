import { useEffect, useState } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, TextField, MenuItem,
  Switch, FormControlLabel, Button, CircularProgress, Alert, Divider, IconButton,
} from '@mui/material';
import { Save, Tune, ArrowBack } from '@mui/icons-material';
import { companyService, moduleService } from '../../services/apiServices';
import { useParams, useNavigate } from 'react-router-dom';

export default function ModulesPage({ companyId: propCompanyId }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const effectiveCompanyId = propCompanyId || id;
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(propCompanyId || '');
  const [config, setConfig] = useState({ 
    crmEnabled: false, 
    commerceEnabled: false,
    staticWebsiteEnabled: false,
    saEnquiryEnabled: true,
    saCustomerLoginEnabled: true,
    saDealerLoginEnabled: true,
    billingEnabled: false
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!effectiveCompanyId) {
      companyService.getAll({ pageSize: 999 }).then(({ data }) => {
        setCompanies(data.data?.items || []);
      });
    }
  }, [effectiveCompanyId]);

  useEffect(() => {
    if (effectiveCompanyId) {
      loadModules(effectiveCompanyId);
    }
  }, [effectiveCompanyId]);

  const loadModules = async (companyId) => {
    setSelectedCompany(companyId);
    setLoading(true);
    setSuccess(''); setError('');
    try {
      const { data } = await moduleService.get(companyId);
      const d = data.data;
      const commerceOn = d?.commerceEnabled || false;
      setConfig({ 
        crmEnabled: d?.crmEnabled || false, 
        commerceEnabled: commerceOn,
        staticWebsiteEnabled: commerceOn ? true : (d?.staticWebsiteEnabled || false),
        saEnquiryEnabled: d?.saEnquiryEnabled ?? true,
        saCustomerLoginEnabled: d?.saCustomerLoginEnabled ?? true,
        saDealerLoginEnabled: d?.saDealerLoginEnabled ?? true,
        billingEnabled: d?.billingEnabled || false
      });
    } catch {
      setConfig({ 
        crmEnabled: false, 
        commerceEnabled: false,
        staticWebsiteEnabled: false,
        saEnquiryEnabled: true,
        saCustomerLoginEnabled: true,
        saDealerLoginEnabled: true,
        billingEnabled: false
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true); setSuccess(''); setError('');
    try {
      await moduleService.save(selectedCompany, config);
      setSuccess('Module configuration saved successfully!');
    } catch {
      setError('Failed to save module configuration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
        {id && (
          <IconButton onClick={() => navigate('/companies')} sx={{ bgcolor: 'rgba(25, 118, 210, 0.08)' }}>
            <ArrowBack />
          </IconButton>
        )}
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Module Management</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Enable or disable CRM and Commerce modules per company
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {!effectiveCompanyId && (
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Select Company</Typography>
                <TextField
                  id="module-company-select"
                  select fullWidth label="Company"
                  value={selectedCompany}
                  onChange={(e) => loadModules(e.target.value)}
                >
                  {companies.map((c) => (
                    <MenuItem key={c.id} value={c.id}>{c.companyName}</MenuItem>
                  ))}
                </TextField>
              </CardContent>
            </Card>
          </Grid>
        )}

        <Grid item xs={12} md={effectiveCompanyId ? 12 : 8}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
                <Tune sx={{ color: 'primary.main' }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Module Configuration</Typography>
              </Box>

              {!selectedCompany && (
                <Typography sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                  Select a company to configure modules
                </Typography>
              )}

              {selectedCompany && loading && <CircularProgress />}

              {selectedCompany && !loading && (
                <>
                  {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
                  {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    <Grid container spacing={2.5}>
                      {/* CRM */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Card variant="outlined" sx={{
                          border: config.crmEnabled ? '2px solid #6366f1' : '1px solid rgba(99,102,241,0.2)',
                          transition: 'all 0.2s', p: 2, height: '100%',
                          background: config.crmEnabled ? 'rgba(99,102,241,0.06)' : 'transparent',
                        }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700, color: 'primary.light' }}>CRM</Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Leads & Follow-ups
                              </Typography>
                            </Box>
                            <Switch
                              id="module-crm-toggle"
                              checked={config.crmEnabled}
                              onChange={(e) => setConfig({ ...config, crmEnabled: e.target.checked })}
                              color="primary"
                            />
                          </Box>
                        </Card>
                      </Grid>

                      {/* Commerce */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Card variant="outlined" sx={{
                          border: config.commerceEnabled ? '2px solid #22d3ee' : '1px solid rgba(34,211,238,0.2)',
                          transition: 'all 0.2s', p: 2, height: '100%',
                          background: config.commerceEnabled ? 'rgba(34,211,238,0.06)' : 'transparent',
                        }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700, color: 'secondary.light' }}>Commerce</Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Catalog, orders, stock
                              </Typography>
                            </Box>
                            <Switch
                              id="module-commerce-toggle"
                              checked={config.commerceEnabled}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                setConfig({ 
                                  ...config, 
                                  commerceEnabled: checked,
                                  ...(checked ? { staticWebsiteEnabled: true } : {})
                                });
                              }}
                              color="secondary"
                            />
                          </Box>
                        </Card>
                      </Grid>

                      {/* Static Website */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Card variant="outlined" sx={{
                          border: config.staticWebsiteEnabled ? '2px solid #10b981' : '1px solid rgba(16,185,129,0.2)',
                          transition: 'all 0.2s', p: 2, height: '100%',
                          background: config.staticWebsiteEnabled ? 'rgba(16,185,129,0.06)' : 'transparent',
                        }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.light' }}>Website</Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Public CMS pages
                              </Typography>
                            </Box>
                            <Switch
                              id="module-static-website-toggle"
                              checked={config.commerceEnabled || config.staticWebsiteEnabled}
                              disabled={config.commerceEnabled}
                              onChange={(e) => setConfig({ ...config, staticWebsiteEnabled: e.target.checked })}
                              color="success"
                            />
                          </Box>
                        </Card>
                      </Grid>

                      {/* Billing & POS */}
                      <Grid item xs={12} sm={6} md={3}>
                        <Card variant="outlined" sx={{
                          border: config.billingEnabled ? '2px solid #f59e0b' : '1px solid rgba(245,158,11,0.2)',
                          transition: 'all 0.2s', p: 2, height: '100%',
                          background: config.billingEnabled ? 'rgba(245,158,11,0.06)' : 'transparent',
                        }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 700, color: '#f59e0b' }}>Billing & POS</Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                POS, Invoices & Double-Entry
                              </Typography>
                            </Box>
                            <Switch
                              id="module-billing-toggle"
                              checked={config.billingEnabled}
                              onChange={(e) => setConfig({ ...config, billingEnabled: e.target.checked })}
                              sx={{
                                '& .MuiSwitch-switchBase.Mui-checked': { color: '#f59e0b' },
                                '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { backgroundColor: '#f59e0b' }
                              }}
                            />
                          </Box>
                        </Card>
                      </Grid>

                    {config.commerceEnabled && (
                      <Grid item xs={12}>
                        <Card variant="outlined" sx={{ p: 2, mt: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: 'text.secondary' }}>
                            Commerce Checkout Options (Super Admin Override)
                          </Typography>
                          <Grid container spacing={2}>
                            <Grid item xs={12} sm={4}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={config.saEnquiryEnabled}
                                    onChange={(e) => setConfig({ ...config, saEnquiryEnabled: e.target.checked })}
                                    color="secondary"
                                  />
                                }
                                label="Allow Product Enquiry"
                              />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={config.saCustomerLoginEnabled}
                                    onChange={(e) => setConfig({ ...config, saCustomerLoginEnabled: e.target.checked })}
                                    color="secondary"
                                  />
                                }
                                label="Allow Customer Login"
                              />
                            </Grid>
                            <Grid item xs={12} sm={4}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={config.saDealerLoginEnabled}
                                    onChange={(e) => setConfig({ ...config, saDealerLoginEnabled: e.target.checked })}
                                    color="secondary"
                                  />
                                }
                                label="Allow Dealer Login"
                              />
                            </Grid>
                          </Grid>
                        </Card>
                      </Grid>
                    )}
                  </Grid>

                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                    <Button
                      id="module-save"
                      variant="contained"
                      startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
                      onClick={handleSave}
                      disabled={saving}
                    >
                      Save Modules
                    </Button>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Typography, Button, Paper, TextField, Switch, FormControlLabel,
  Grid, CircularProgress, Alert, Divider, Chip, Card, CardContent,
  Tabs, Tab, Select, MenuItem, FormControl, InputLabel, Tooltip
} from '@mui/material';
import {
  LocalShipping, CheckCircle, Sync, Shield, Info, SwapVert,
  Tune, FlashOn, ContentCopy, RocketLaunch
} from '@mui/icons-material';
import { shippingService } from '../../../services/apiServices';
import toast from 'react-hot-toast';

export default function ShippingGatewaysTab() {
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;

  const [currentTab, setCurrentTab] = useState('vamaship');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [savingPriorities, setSavingPriorities] = useState(false);

  // Priority and failover state
  const [priorityRules, setPriorityRules] = useState({
    primaryCarrier: 'Vamaship',
    secondaryCarrier: 'Shiprocket',
    enableFailover: true
  });

  // Vamaship form data
  const [vamashipData, setVamashipData] = useState({
    providerName: 'Vamaship',
    environment: 'sandbox',
    apiEmail: '',
    apiPassword: '',
    apiKey: '',
    pickupLocation: 'Primary',
    defaultLengthCm: 10,
    defaultBreadthCm: 10,
    defaultHeightCm: 10,
    defaultWeightKg: 0.5,
    autoCreateOrder: false,
    isActive: true,
    priorityOrder: 1,
    enableFailover: true
  });

  // Shiprocket form data
  const [shiprocketData, setShiprocketData] = useState({
    providerName: 'Shiprocket',
    environment: 'production',
    apiEmail: '',
    apiPassword: '',
    pickupLocation: 'Primary',
    defaultLengthCm: 10,
    defaultBreadthCm: 10,
    defaultHeightCm: 10,
    defaultWeightKg: 0.5,
    autoCreateOrder: false,
    isActive: true,
    priorityOrder: 2,
    enableFailover: true
  });

  useEffect(() => {
    if (companyId) loadAllSettings();
  }, [companyId]);

  const loadAllSettings = async () => {
    setLoading(true);
    try {
      const [vamaRes, srRes, allRes] = await Promise.allSettled([
        shippingService.getShippingGateway(companyId, 'Vamaship'),
        shippingService.getShippingGateway(companyId, 'Shiprocket'),
        shippingService.getShippingGateways(companyId)
      ]);

      if (vamaRes.status === 'fulfilled' && vamaRes.value.data?.data) {
        setVamashipData(prev => ({
          ...prev,
          ...vamaRes.value.data.data,
          apiPassword: ''
        }));
      }

      if (srRes.status === 'fulfilled' && srRes.value.data?.data) {
        setShiprocketData(prev => ({
          ...prev,
          ...srRes.value.data.data,
          apiPassword: ''
        }));
      }

      if (allRes.status === 'fulfilled' && allRes.value.data?.data) {
        const gateways = allRes.value.data.data;
        const sorted = [...gateways].sort((a, b) => a.priorityOrder - b.priorityOrder);
        if (sorted.length >= 2) {
          setPriorityRules({
            primaryCarrier: sorted[0].providerName,
            secondaryCarrier: sorted[1].providerName,
            enableFailover: Boolean(sorted[0].enableFailover)
          });
        }
      }
    } catch (err) {
      console.error('Failed to load shipping gateway settings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveVamaship = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await shippingService.saveShippingGateway(companyId, vamashipData);
      if (res.data?.success) {
        toast.success('Vamaship settings saved successfully!');
        loadAllSettings();
      } else {
        toast.error(res.data?.message || 'Failed to save settings.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving Vamaship settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveShiprocket = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const res = await shippingService.saveShippingGateway(companyId, shiprocketData);
      if (res.data?.success) {
        toast.success('Shiprocket settings saved successfully!');
        loadAllSettings();
      } else {
        toast.error(res.data?.message || 'Failed to save settings.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving Shiprocket settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestVamaship = async () => {
    setTesting(true);
    try {
      const res = await shippingService.testVamashipConnection(companyId);
      if (res.data?.success) {
        toast.success(res.data.message || 'Vamaship connection verified successfully!');
      } else {
        toast.error(res.data?.message || 'Connection test failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to test Vamaship connection.');
    } finally {
      setTesting(false);
    }
  };

  const handleTestShiprocket = async () => {
    setTesting(true);
    try {
      const res = await shippingService.testConnection(companyId);
      if (res.data?.success) {
        toast.success(res.data.message || 'Shiprocket connection verified successfully!');
      } else {
        toast.error(res.data?.message || 'Connection test failed.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to connect to Shiprocket.');
    } finally {
      setTesting(false);
    }
  };

  const handleSavePriorities = async () => {
    setSavingPriorities(true);
    try {
      const payload = [
        {
          providerName: priorityRules.primaryCarrier,
          priorityOrder: 1,
          enableFailover: priorityRules.enableFailover
        },
        {
          providerName: priorityRules.secondaryCarrier,
          priorityOrder: 2,
          enableFailover: priorityRules.enableFailover
        }
      ];
      const res = await shippingService.updateGatewayPriorities(companyId, payload);
      if (res.data?.success) {
        toast.success('Carrier priorities and failover rules updated!');
        loadAllSettings();
      } else {
        toast.error(res.data?.message || 'Failed to update priorities.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update gateway priorities.');
    } finally {
      setSavingPriorities(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 5, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* ── PRIORITY & AUTO-FAILOVER ENGINE CARD ──────────────────────────── */}
      <Card sx={{ mb: 4, borderRadius: 1, border: '1px solid #c7d2fe', bgcolor: '#f5f3ff', boxShadow: '0 4px 14px rgba(124, 58, 237, 0.08)' }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <FlashOn sx={{ color: '#7c3aed', fontSize: 28 }} />
              <Box>
                <Typography variant="h6" fontWeight={800} color="#4c1d95">
                  Multi-Carrier Priority & Auto-Failover Engine
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  If booking or serviceability fails on Priority 1, the system automatically dispatches via Priority 2.
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              size="small"
              onClick={handleSavePriorities}
              disabled={savingPriorities}
              sx={{ bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' }, fontWeight: 700, textTransform: 'none' }}
            >
              {savingPriorities ? 'Saving Rules…' : 'Save Priority Rules'}
            </Button>
          </Box>

          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small" sx={{ bgcolor: '#fff', borderRadius: 1.5 }}>
                <InputLabel>Priority #1 (Primary Carrier)</InputLabel>
                <Select
                  value={priorityRules.primaryCarrier}
                  label="Priority #1 (Primary Carrier)"
                  onChange={(e) => {
                    const newPrimary = e.target.value;
                    const newSecondary = newPrimary === 'Vamaship' ? 'Shiprocket' : 'Vamaship';
                    setPriorityRules(prev => ({ ...prev, primaryCarrier: newPrimary, secondaryCarrier: newSecondary }));
                  }}
                >
                  <MenuItem value="Vamaship">🚢 Vamaship Logistics (Priority 1)</MenuItem>
                  <MenuItem value="Shiprocket">🚀 Shiprocket Gateway (Priority 1)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small" sx={{ bgcolor: '#fff', borderRadius: 1.5 }}>
                <InputLabel>Priority #2 (Fallback Carrier)</InputLabel>
                <Select
                  value={priorityRules.secondaryCarrier}
                  label="Priority #2 (Fallback Carrier)"
                  disabled
                >
                  <MenuItem value="Shiprocket">🚀 Shiprocket Gateway (Failover 2)</MenuItem>
                  <MenuItem value="Vamaship">🚢 Vamaship Logistics (Failover 2)</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControlLabel
                control={
                  <Switch
                    checked={priorityRules.enableFailover}
                    onChange={(e) => setPriorityRules(prev => ({ ...prev, enableFailover: e.target.checked }))}
                    color="secondary"
                  />
                }
                label={
                  <Box>
                    <Typography variant="body2" fontWeight={700}>
                      Enable Auto-Failover
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Prevent order dispatch delays
                    </Typography>
                  </Box>
                }
              />
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* ── GATEWAY SELECTION TABS ───────────────────────────────────────── */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={currentTab} onChange={(_, val) => setCurrentTab(val)} textColor="primary" indicatorColor="primary">
          <Tab
            value="vamaship"
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalShipping fontSize="small" sx={{ color: '#0284c7' }} />
                <span>Vamaship Logistics</span>
                <Chip
                  label={vamashipData.environment === 'sandbox' ? 'Sandbox Demo' : 'Live'}
                  size="small"
                  sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, bgcolor: vamashipData.environment === 'sandbox' ? '#e0f2fe' : '#dcfce7', color: vamashipData.environment === 'sandbox' ? '#0369a1' : '#15803d' }}
                />
              </Box>
            }
          />
          <Tab
            value="shiprocket"
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <RocketLaunch fontSize="small" sx={{ color: '#7c3aed' }} />
                <span>Shiprocket Gateway</span>
                <Chip
                  label={shiprocketData.isActive ? 'Active' : 'Disabled'}
                  size="small"
                  color={shiprocketData.isActive ? 'success' : 'default'}
                  sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
                />
              </Box>
            }
          />
        </Tabs>
      </Box>

      {/* ── VAMASHIP CONFIGURATION PANEL ─────────────────────────────────── */}
      {currentTab === 'vamaship' && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalShipping fontSize="small" sx={{ color: '#0284c7' }} /> Vamaship Logistics & Shipping Gateway
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Integrated logistics aggregation across Blue Dart, Delhivery, Shadowfax, and Xpressbees with instant live rates & smart failover.
              </Typography>
            </Box>
            <Chip
              label={vamashipData.isActive ? 'Gateway Active' : 'Gateway Disabled'}
              color={vamashipData.isActive ? 'success' : 'default'}
              sx={{ fontWeight: 600 }}
            />
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  Environment & Credentials
                </Typography>

                <Alert severity={vamashipData.environment === 'sandbox' ? 'info' : 'warning'} sx={{ mb: 3 }}>
                  {vamashipData.environment === 'sandbox' ? (
                    <span>
                      <strong>Built-in Sandbox Simulation Active:</strong> No live Vamaship account is required! You can test live courier rate quotes, generate test AWBs, print labels, and track milestones immediately.
                    </span>
                  ) : (
                    <span>
                      <strong>Production Live Mode:</strong> Requests are sent directly to Vamaship Live API (`https://api.vamaship.com/ecom/v1`). Ensure your Bearer API Key is valid.
                    </span>
                  )}
                </Alert>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Environment Mode</InputLabel>
                      <Select
                        value={vamashipData.environment}
                        label="Environment Mode"
                        onChange={(e) => setVamashipData({ ...vamashipData, environment: e.target.value })}
                      >
                        <MenuItem value="sandbox">Sandbox / Demo Simulation Mode</MenuItem>
                        <MenuItem value="production">Live Production (Real API Key)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Vamaship Bearer API Key"
                      fullWidth
                      size="small"
                      type="password"
                      value={vamashipData.apiKey || ''}
                      onChange={e => setVamashipData({ ...vamashipData, apiKey: e.target.value })}
                      placeholder={vamashipData.environment === 'sandbox' ? 'Optional in sandbox mode' : 'Enter live Bearer Token'}
                      helperText={vamashipData.environment === 'sandbox' ? 'Simulation active (key optional)' : 'Found in Vamaship Panel > API Keys'}
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Account Email / Identifier"
                      fullWidth
                      size="small"
                      value={vamashipData.apiEmail}
                      onChange={e => setVamashipData({ ...vamashipData, apiEmail: e.target.value })}
                      placeholder="e.g. logistics@yourcompany.com"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Pickup Location / Origin Pincode"
                      fullWidth
                      size="small"
                      value={vamashipData.pickupLocation}
                      onChange={e => setVamashipData({ ...vamashipData, pickupLocation: e.target.value })}
                      placeholder="Primary Warehouse / 110001"
                      helperText="Default origin warehouse reference"
                      required
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                  Default Package Dimensions & Weight
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Used to estimate carrier volumetric weight and freight calculation when booking shipments.
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Length (cm)" type="number" fullWidth size="small"
                      value={vamashipData.defaultLengthCm}
                      onChange={e => setVamashipData({ ...vamashipData, defaultLengthCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Breadth (cm)" type="number" fullWidth size="small"
                      value={vamashipData.defaultBreadthCm}
                      onChange={e => setVamashipData({ ...vamashipData, defaultBreadthCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Height (cm)" type="number" fullWidth size="small"
                      value={vamashipData.defaultHeightCm}
                      onChange={e => setVamashipData({ ...vamashipData, defaultHeightCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Weight (kg)" type="number" step="0.1" fullWidth size="small"
                      value={vamashipData.defaultWeightKg}
                      onChange={e => setVamashipData({ ...vamashipData, defaultWeightKg: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                  Automation & Toggles
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={vamashipData.autoCreateOrder}
                        onChange={e => setVamashipData({ ...vamashipData, autoCreateOrder: e.target.checked })}
                        color="primary"
                      />
                    }
                    label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Auto-push order to Vamaship when Order Status is changed to "Processing"</Typography>}
                  />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={vamashipData.isActive}
                        onChange={e => setVamashipData({ ...vamashipData, isActive: e.target.checked })}
                        color="success"
                      />
                    }
                    label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Enable Vamaship for this Company</Typography>}
                  />
                </Box>

                <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
                  <Button
                    variant="contained"
                    onClick={handleSaveVamaship}
                    disabled={saving}
                    sx={{ px: 4, py: 1, fontWeight: 700, bgcolor: '#0284c7', '&:hover': { bgcolor: '#0369a1' } }}
                  >
                    {saving ? <CircularProgress size={24} color="inherit" /> : 'Save Vamaship Settings'}
                  </Button>

                  <Button
                    variant="outlined"
                    onClick={handleTestVamaship}
                    disabled={testing}
                    startIcon={testing ? <CircularProgress size={16} /> : <Sync />}
                    sx={{ px: 3, fontWeight: 600, borderColor: '#0284c7', color: '#0284c7' }}
                  >
                    {testing ? 'Verifying…' : 'Test Vamaship Connection'}
                  </Button>
                </Box>
              </Paper>
            </Grid>

            {/* Sidebar Guide */}
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 1, bgcolor: '#f8fafc' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Info fontSize="small" color="primary" /> Vamaship Workflow Guide
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  1. Keep <strong>Sandbox Demo</strong> active while you evaluate without live API keys.
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  2. In Order Details, click <strong>"Ship with Vamaship"</strong> or <strong>"Smart Dispatch"</strong> to compare live courier rates (Blue Dart Air, Delhivery Surface, Shadowfax, Xpressbees).
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  3. If you set Vamaship as <strong>Priority #1</strong> with <strong>Auto-Failover enabled</strong>, any unserviceable pincode automatically reroutes via Shiprocket!
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Shield fontSize="small" sx={{ color: '#2e7d32' }} /> Webhook URL (Real-time tracking)
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  Register this URL in your Vamaship dashboard to receive live delivery status updates:
                </Typography>
                <Box sx={{
                  p: 1.5, bgcolor: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: 1.5,
                  fontSize: '0.75rem', fontFamily: 'monospace', wordBreak: 'break-all', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <span>{window.location.origin}/api/public/shipping/vamaship-webhook</span>
                  <Tooltip title="Copy URL">
                    <Button size="small" onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/api/public/shipping/vamaship-webhook`);
                      toast.success('Webhook URL copied!');
                    }}>
                      <ContentCopy fontSize="small" />
                    </Button>
                  </Tooltip>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      )}

      {/* ── SHIPROCKET CONFIGURATION PANEL ───────────────────────────────── */}
      {currentTab === 'shiprocket' && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <RocketLaunch fontSize="small" sx={{ color: '#7c3aed' }} /> Shiprocket Logistics & Shipping Gateway
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Connect your Shiprocket account to automate order shipments, compare courier rates, generate AWBs & print labels.
              </Typography>
            </Box>
            <Chip
              label={shiprocketData.isActive ? 'Gateway Active' : 'Gateway Disabled'}
              color={shiprocketData.isActive ? 'success' : 'default'}
              sx={{ fontWeight: 600 }}
            />
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  Shiprocket Credentials
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Shiprocket Account Email"
                      fullWidth size="small"
                      value={shiprocketData.apiEmail}
                      onChange={e => setShiprocketData({ ...shiprocketData, apiEmail: e.target.value })}
                      placeholder="your-email@domain.com"
                      required
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      label="Shiprocket Account Password"
                      type="password"
                      fullWidth size="small"
                      value={shiprocketData.apiPassword}
                      onChange={e => setShiprocketData({ ...shiprocketData, apiPassword: e.target.value })}
                      placeholder="Enter to update password"
                      helperText="Leave blank to keep existing password"
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      label="Registered Pickup Location Nickname"
                      fullWidth size="small"
                      value={shiprocketData.pickupLocation}
                      onChange={e => setShiprocketData({ ...shiprocketData, pickupLocation: e.target.value })}
                      placeholder="Primary"
                      helperText="Exact nickname configured in your Shiprocket Settings > Pickup Locations"
                      required
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                  Default Package Dimensions & Weight
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Used to calculate courier serviceability and freight estimates when shipping orders.
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Length (cm)" type="number" fullWidth size="small"
                      value={shiprocketData.defaultLengthCm}
                      onChange={e => setShiprocketData({ ...shiprocketData, defaultLengthCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Breadth (cm)" type="number" fullWidth size="small"
                      value={shiprocketData.defaultBreadthCm}
                      onChange={e => setShiprocketData({ ...shiprocketData, defaultBreadthCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Height (cm)" type="number" fullWidth size="small"
                      value={shiprocketData.defaultHeightCm}
                      onChange={e => setShiprocketData({ ...shiprocketData, defaultHeightCm: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      label="Weight (kg)" type="number" step="0.1" fullWidth size="small"
                      value={shiprocketData.defaultWeightKg}
                      onChange={e => setShiprocketData({ ...shiprocketData, defaultWeightKg: parseFloat(e.target.value) || 0 })}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                  Automation & Toggles
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={shiprocketData.autoCreateOrder}
                        onChange={e => setShiprocketData({ ...shiprocketData, autoCreateOrder: e.target.checked })}
                        color="primary"
                      />
                    }
                    label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Auto-push order to Shiprocket when Order Status is changed to "Processing"</Typography>}
                  />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={shiprocketData.isActive}
                        onChange={e => setShiprocketData({ ...shiprocketData, isActive: e.target.checked })}
                        color="success"
                      />
                    }
                    label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Enable Shiprocket for this Company</Typography>}
                  />
                </Box>

                <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
                  <Button
                    variant="contained"
                    onClick={handleSaveShiprocket}
                    disabled={saving}
                    sx={{ px: 4, py: 1, fontWeight: 700, bgcolor: '#7c3aed', '&:hover': { bgcolor: '#6d28d9' } }}
                  >
                    {saving ? <CircularProgress size={24} color="inherit" /> : 'Save Shiprocket Settings'}
                  </Button>

                  <Button
                    variant="outlined"
                    onClick={handleTestShiprocket}
                    disabled={testing}
                    startIcon={testing ? <CircularProgress size={16} /> : <Sync />}
                    sx={{ px: 3, fontWeight: 600, borderColor: '#7c3aed', color: '#7c3aed' }}
                  >
                    {testing ? 'Testing…' : 'Test Shiprocket Connection'}
                  </Button>
                </Box>
              </Paper>
            </Grid>

            {/* Sidebar Guide */}
            <Grid item xs={12} md={4}>
              <Paper elevation={0} sx={{ p: 3, border: '1px solid #e0e0e0', borderRadius: 1, bgcolor: '#f8fafc' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Info fontSize="small" color="primary" /> Shiprocket Integration Guide
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  1. Enter your primary account email and password from your Shiprocket dashboard.
                </Typography>
                <Typography variant="caption" color="text.secondary" paragraph>
                  2. Ensure your Pickup Location nickname matches the location registered in Shiprocket.
                </Typography>

                <Divider sx={{ my: 2 }} />

                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Shield fontSize="small" sx={{ color: '#2e7d32' }} /> Webhook URL
                </Typography>
                <Box sx={{
                  p: 1.5, bgcolor: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: 1.5,
                  fontSize: '0.75rem', fontFamily: 'monospace', wordBreak: 'break-all', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <span>{window.location.origin}/api/public/shipping/shiprocket-webhook</span>
                  <Tooltip title="Copy URL">
                    <Button size="small" onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/api/public/shipping/shiprocket-webhook`);
                      toast.success('Webhook URL copied!');
                    }}>
                      <ContentCopy fontSize="small" />
                    </Button>
                  </Tooltip>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Box>
      )}
    </Box>
  );
}

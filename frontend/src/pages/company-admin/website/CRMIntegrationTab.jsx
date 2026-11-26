import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, TextField, Button, CircularProgress, 
  Switch, FormControlLabel, Grid, Card, CardContent, Divider, MenuItem
} from '@mui/material';
import { Save, Hub } from '@mui/icons-material';
import { commerceConfigService } from '../../../services/apiServices';

export default function CRMIntegrationTab() {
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
    const { name, value, type, checked } = e.target;
    setConfig(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await commerceConfigService.save(user.companyId, config);
      if (data.success) {
        setMessage('CRM Integration settings saved!');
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
        <Hub fontSize="small" color="primary" /> CRM Integration Settings
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Lead Generation Rules
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <FormControlLabel
                  control={<Switch checked={config?.crmWebEnquiryToLead || false} onChange={handleChange} name="crmWebEnquiryToLead" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Convert Website Enquiries to Leads</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.crmProductEnquiryToLead || false} onChange={handleChange} name="crmProductEnquiryToLead" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Convert Product Enquiries to Leads</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.crmDealerEnquiryToLead || false} onChange={handleChange} name="crmDealerEnquiryToLead" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Convert Dealer Enquiries to Leads</Typography>}
                />
                <Divider sx={{ my: 1 }} />
                <FormControlLabel
                  control={<Switch checked={config?.crmAutoLeadAssignment || false} onChange={handleChange} name="crmAutoLeadAssignment" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Auto Lead Assignment</Typography>}
                />
                <FormControlLabel
                  control={<Switch checked={config?.crmAutoFollowup || false} onChange={handleChange} name="crmAutoFollowup" color="primary" />}
                  label={<Typography sx={{ fontWeight: 500 }}>Enable Auto Follow-up Reminders</Typography>}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 3, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Default Values
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <TextField 
                  fullWidth label="Default Lead Source" name="crmDefaultLeadSource" 
                  value={config?.crmDefaultLeadSource || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                  placeholder="e.g. Website"
                />
                
                <TextField 
                  select fullWidth label="Default Lead Owner" name="crmDefaultLeadOwner" 
                  value={config?.crmDefaultLeadOwner || ''} onChange={handleChange} 
                  variant="outlined" size="small"
                >
                  <MenuItem value="">Unassigned</MenuItem>
                  <MenuItem value={user?.id}>Current User ({user?.fullName})</MenuItem>
                </TextField>
                
                <Typography variant="caption" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                  * New leads created from website will be assigned to this owner if auto-assignment is disabled or fails.
                </Typography>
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
          {saving ? 'Saving...' : 'Save CRM Settings'}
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

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  Box, Typography, TextField, Button, CircularProgress, 
  Grid, Card, CardContent, Switch, FormControlLabel, Divider
} from '@mui/material';
import { Save, Email, Send } from '@mui/icons-material';
import { phase7WebsiteService } from '../../../services/apiServices';
import toast from 'react-hot-toast';

export default function EmailConfigTab() {
  const { user } = useSelector(s => s.caAuth);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState('');
  
  const [formData, setFormData] = useState({
    apiUsername: '', apiPassword: '', baseUrl: '',
    senderId: '', displayName: '', replyToEmail: '', emailEnabled: false
  });

  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    if (user?.companyId) loadSettings();
  }, [user]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const { data } = await phase7WebsiteService.getEmailSettings(user.companyId);
      if (data.success && data.data) {
        setFormData({
          apiUsername: data.data.apiUsername || '',
          apiPassword: data.data.apiPassword || '',
          baseUrl: data.data.baseUrl || '',
          senderId: data.data.senderId || '',
          displayName: data.data.displayName || '',
          replyToEmail: data.data.replyToEmail || '',
          emailEnabled: data.data.emailEnabled || false
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { data } = await phase7WebsiteService.updateEmailSettings(user.companyId, formData);
      if (data.success) {
        setMessage('Email settings saved successfully!');
      } else {
        setMessage(data.message || 'Error saving settings');
      }
    } catch (err) {
      setMessage('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      toast("Please enter a test email address.");
      return;
    }
    setTesting(true);
    try {
      const { data } = await phase7WebsiteService.sendTestEmail(user.companyId, {
        toEmail: testEmail,
        subject: 'Test Email from Zyro',
        body: '<p>This is a test email sent from your Zyro application.</p>',
        isHtml: true
      });
      toast.success(data.message || (data.success ? 'Test email sent successfully' : 'Failed to send test email'));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error sending test email');
    } finally {
      setTesting(false);
    }
  };

  if (loading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Email fontSize="small" color="primary" /> Email Configuration (Way2WebWorld API)
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ mb: 3 }}>
                <FormControlLabel
                  control={<Switch checked={formData.emailEnabled} onChange={handleChange} name="emailEnabled" color="primary" />}
                  label={<Typography sx={{ fontWeight: 600 }}>Enable Email Sending</Typography>}
                />
              </Box>

              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                API Credentials
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mb: 4 }}>
                <TextField 
                  fullWidth label="API Base URL" name="baseUrl" 
                  value={formData.baseUrl} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="API Username" name="apiUsername" 
                  value={formData.apiUsername} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="API Password" name="apiPassword" type="password"
                  value={formData.apiPassword} onChange={handleChange} 
                  variant="outlined" size="small"
                />
              </Box>

              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Sender Info
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <TextField 
                  fullWidth label="Sender ID" name="senderId" 
                  value={formData.senderId} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Display Name" name="displayName" 
                  value={formData.displayName} onChange={handleChange} 
                  variant="outlined" size="small"
                />
                <TextField 
                  fullWidth label="Reply-To Email" name="replyToEmail" 
                  value={formData.replyToEmail} onChange={handleChange} 
                  variant="outlined" size="small"
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, textTransform: 'uppercase', color: 'text.secondary', letterSpacing: '0.05em' }}>
                Test Configuration
              </Typography>
              <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                Save your settings first, then enter an email address below to send a test message.
              </Typography>
              <TextField 
                fullWidth label="Test Email Address" 
                value={testEmail} onChange={e => setTestEmail(e.target.value)} 
                variant="outlined" size="small" sx={{ mb: 2 }}
              />
              <Button 
                variant="outlined" 
                onClick={handleTestEmail} 
                disabled={testing || !formData.emailEnabled}
                startIcon={testing ? <CircularProgress size={20} /> : <Send />}
                fullWidth
              >
                {testing ? 'Sending...' : 'Send Test Email'}
              </Button>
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
          {saving ? 'Saving...' : 'Save Settings'}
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

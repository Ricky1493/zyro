import { useEffect, useState } from 'react';
import { Box, Typography, Grid, TextField, Button, MenuItem, CircularProgress, Alert, Switch, FormControlLabel } from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { companyService } from '../../services/apiServices';
import { Save } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { ModernTextField } from '../../components/ModernTextField';

export default function CompanyEmailSettingsForm({ companyId }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, control, watch, setValue } = useForm({
    defaultValues: {
      isActive: true,
      providerName: 'Way2Web API',
      providerType: 'API',
      enableSSL: false
    }
  });

  const providerType = watch('providerType');
  const providerName = watch('providerName');

  useEffect(() => {
    if (providerName === 'Way2Web API' || providerName === 'SendGrid' || providerName === 'Mailgun') {
      setValue('providerType', 'API');
    } else if (providerName === 'SMTP' || providerName === 'SES') {
      setValue('providerType', 'SMTP');
    }
  }, [providerName, setValue]);

  const loadData = async () => {
    try {
      setLoading(true);
      const settingsRes = await companyService.getEmailSettings(companyId);

      if (settingsRes.data?.data) {
        reset(settingsRes.data.data);
      }
    } catch (err) {
      toast.error('Failed to load email settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [companyId]);

  const onSubmit = async (data) => {
    try {
      setSaving(true);
      
      // Fix for "smtpPort cannot be converted to Nullable Int32" error
      const payload = { ...data };
      if (payload.smtpPort === "") {
        payload.smtpPort = null;
      } else if (payload.smtpPort) {
        payload.smtpPort = parseInt(payload.smtpPort, 10);
      }
      
      await companyService.saveEmailSettings(companyId, payload);
      toast.success('Email settings saved successfully');
      loadData();
    } catch (err) {
      toast.error('Failed to save email settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Grid container spacing={3}>
        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            select
            label="Email Provider"
            defaultValue="Way2Web API"
            {...register('providerName', { required: 'Provider is required' })}
            required
          >
            {['Way2Web API', 'SMTP', 'SendGrid', 'SES', 'Mailgun'].map(opt => (
              <MenuItem key={opt} value={opt}>{opt}</MenuItem>
            ))}
          </ModernTextField>
        </Grid>
        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            label="Provider Type"
            value={providerType}
            InputProps={{ readOnly: true }}
            disabled
          />
        </Grid>

        {/* API Settings */}
        {providerType === 'API' && (
          <>
            <Grid item xs={12}>
              <ModernTextField fullWidth label="API URL" {...register('apiUrl')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <ModernTextField fullWidth label="API Username / Key" {...register('apiUsername')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <ModernTextField fullWidth label="API Password / Secret" type="password" {...register('apiPassword')} />
            </Grid>
          </>
        )}

        {/* SMTP Settings */}
        {providerType === 'SMTP' && (
          <>
            <Grid item xs={12} sm={8}>
              <ModernTextField fullWidth label="SMTP Host" {...register('smtpHost')} />
            </Grid>
            <Grid item xs={12} sm={4}>
              <ModernTextField fullWidth type="number" label="SMTP Port" {...register('smtpPort')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <ModernTextField fullWidth label="SMTP Username" {...register('apiUsername')} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <ModernTextField fullWidth label="SMTP Password" type="password" {...register('apiPassword')} />
            </Grid>
            <Grid item xs={12}>
              <Controller
                name="enableSSL"
                control={control}
                render={({ field }) => (
                  <FormControlLabel control={<Switch {...field} checked={field.value} />} label="Enable SSL" />
                )}
              />
            </Grid>
          </>
        )}

        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            label="From Name"
            {...register('fromName', { required: 'From Name is required' })}
            required
            placeholder="e.g. Acme Corp Support"
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            type="email"
            label="From Email"
            {...register('fromEmail', {
              required: 'From Email is required',
              pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' }
            })}
            required
            placeholder="e.g. support@acme.com"
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            label="Reply-To Email"
            type="email"
            {...register('replyToEmail')}
            placeholder="e.g. support@acmecorp.com"
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <ModernTextField
            fullWidth
            label="Sender ID"
            {...register('senderId')}
            placeholder="e.g. ACMECP"
          />
        </Grid>

        <Grid item xs={12} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Controller
            name="isActive"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch {...field} checked={field.value} />}
                label="Enable Email Sending for this Company"
              />
            )}
          />
          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <Save />}
            sx={{ borderRadius: '4px', fontWeight: 700, px: 4, py: 1, boxShadow: '0 4px 14px rgba(39,176,139,0.25)' }}
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </Grid>
      </Grid>
    </Box>
  );
}

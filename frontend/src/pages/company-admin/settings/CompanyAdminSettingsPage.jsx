import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Button, TextField,
  Grid, CircularProgress, Divider, Switch, FormControlLabel
} from '@mui/material';
import { fetchCaSettings } from '../../../redux/slices/caSettingsSlice';

export default function CompanyAdminSettingsPage() {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { data: settings, loading } = useSelector(s => s.caSettings);

  useEffect(() => {
    if (user?.companyId) {
      dispatch(fetchCaSettings(user.companyId));
    }
  }, [dispatch, user]);

  if (loading && !settings) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Company Settings</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>Configure global settings for your workspace.</Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card sx={{ borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', mb: 3 }}>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>General Preferences</Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Timezone" defaultValue={settings?.timezone || 'UTC'} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Date Format" defaultValue={settings?.dateFormat || 'YYYY-MM-DD'} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Default Currency" defaultValue={settings?.currency || 'USD'} />
                </Grid>
              </Grid>

              <Divider sx={{ my: 4 }} />

              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Security & Access</Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <TextField 
                    fullWidth 
                    type="number" 
                    label="Session Timeout (Minutes)" 
                    defaultValue={settings?.sessionTimeoutMinutes || 60} 
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField 
                    fullWidth 
                    type="number" 
                    label="Minimum Password Length" 
                    defaultValue={settings?.passwordMinLength || 8} 
                  />
                </Grid>
                <Grid item xs={12}>
                  <FormControlLabel 
                    control={<Switch defaultChecked={settings?.require2Fa || false} color="primary" />} 
                    label="Require Two-Factor Authentication (2FA) for all employees" 
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 4, display: 'flex', justifyContent: 'flex-end' }}>
                <Button variant="contained" size="large" sx={{ borderRadius: 1 }}>Save Settings</Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

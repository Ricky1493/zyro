import { useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, TextField, Button, Grid, Avatar, Divider, alpha, useTheme
} from '@mui/material';
import { Person, Email, VpnKey, Save, CameraAlt } from '@mui/icons-material';

export default function CompanyAdminProfilePage() {
  const { user } = useSelector((state) => state.caAuth);
  const theme = useTheme();
  
  const [formData, setFormData] = useState({
    fullName: user?.fullName || 'Company Admin',
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 'none', height: '100%' }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3.5 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>My Profile</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Manage your account settings and preferences
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={3} sx={{ alignItems: 'stretch' }}>
        
        {/* Left: Profile Card */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ height: '100%', borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', textAlign: 'center' }}>
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ position: 'relative', display: 'inline-block', mb: 3 }}>
                <Avatar
                  sx={{
                    width: 120, height: 120,
                    bgcolor: theme.palette.primary.main,
                    fontSize: '3rem', fontWeight: 800,
                    border: `4px solid ${theme.palette.background.paper}`,
                    boxShadow: `0 8px 24px ${alpha(theme.palette.primary.main, 0.4)}`,
                    mx: 'auto',
                  }}
                >
                  {formData.fullName?.[0] ?? 'A'}
                </Avatar>
                <Button
                  variant="contained"
                  sx={{
                    position: 'absolute', bottom: 0, right: 0,
                    minWidth: 0, width: 36, height: 36, borderRadius: '4px', p: 0,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                  }}
                >
                  <CameraAlt fontSize="small" />
                </Button>
              </Box>

              <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
                {formData.fullName}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
                {user?.roleName || 'Company Administrator'}
              </Typography>
              
              <Divider sx={{ my: 3 }} />
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main' }}>
                    <Email fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block' }}>Email Address</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{formData.email}</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ p: 1, borderRadius: 1, bgcolor: alpha(theme.palette.success.main, 0.1), color: 'success.main' }}>
                    <Person fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block' }}>Role</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{user?.roleName || 'Company Admin'}</Typography>
                  </Box>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Right: Settings Form */}
        <Grid item xs={12} lg={8}>
          <Card sx={{ height: '100%', borderRadius: 1, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ p: { xs: 3, md: 5 }, flexGrow: 1 }}>
              
              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>Personal Information</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 4 }}>Update your basic profile information.</Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" sx={{ fontWeight: 700, mb: 1, display: 'block' }}>Full Name</Typography>
                  <TextField 
                    fullWidth 
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" sx={{ fontWeight: 700, mb: 1, display: 'block' }}>Email Address</Typography>
                  <TextField 
                    fullWidth 
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </Grid>
              </Grid>

              <Divider sx={{ my: 5 }} />

              <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>Change Password</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 4 }}>Ensure your account is using a long, random password to stay secure.</Typography>
              
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Typography variant="caption" sx={{ fontWeight: 700, mb: 1, display: 'block' }}>Current Password</Typography>
                  <TextField 
                    fullWidth 
                    type="password"
                    name="currentPassword"
                    value={formData.currentPassword}
                    onChange={handleChange}
                    placeholder="Enter current password"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" sx={{ fontWeight: 700, mb: 1, display: 'block' }}>New Password</Typography>
                  <TextField 
                    fullWidth 
                    type="password"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="Enter new password"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" sx={{ fontWeight: 700, mb: 1, display: 'block' }}>Confirm New Password</Typography>
                  <TextField 
                    fullWidth 
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm new password"
                  />
                </Grid>
              </Grid>

            </CardContent>
            
            <Box sx={{ p: { xs: 3, md: 4 }, bgcolor: 'rgba(0,0,0,0.02)', borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                variant="contained"
                startIcon={<Save />}
                sx={{ minWidth: 160, py: 1.25, borderRadius: 1, fontWeight: 700, boxShadow: '0 8px 16px rgba(25,118,210,0.2)' }}
              >
                Save Changes
              </Button>
            </Box>
          </Card>
        </Grid>
        
      </Grid>
    </Box>
  );
}

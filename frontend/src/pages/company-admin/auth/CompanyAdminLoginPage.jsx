import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box, Typography, Card, CardContent, TextField, Button,
  Alert, InputAdornment, IconButton, CircularProgress, alpha, useTheme
} from '@mui/material';
import { Email, Lock, Visibility, VisibilityOff, Business, VpnKey, Password } from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { caLoginAsync, caClearError } from '../../../redux/slices/caAuthSlice';
import api, { getFullAssetUrl } from '../../../services/api';

const loginSchema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required'),
});

const forgotEmailSchema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
});

const otpSchema = yup.object({
  otp: yup.string().required('OTP is required').length(6, 'OTP must be 6 digits'),
});

const resetPassSchema = yup.object({
  newPassword: yup.string().required('New password is required').min(8, 'Minimum 8 characters'),
  confirmPassword: yup.string()
    .required('Confirm password is required')
    .oneOf([yup.ref('newPassword'), null], 'Passwords must match')
});

export default function CompanyAdminLoginPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading: authLoading, error: authError, isAuthenticated, user } = useSelector((state) => state.caAuth);
  const [showPass, setShowPass] = useState(false);

  // Views: LOGIN, FORGOT_EMAIL, FORGOT_OTP, RESET_PASS
  const [view, setView] = useState('LOGIN');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');

  // Local state for forgot password API calls
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Resolved company from hostname
  const [companyConfig, setCompanyConfig] = useState(null);
  const [hostLoading, setHostLoading] = useState(true);
  const [hostError, setHostError] = useState(null);

  const { register: registerLogin, handleSubmit: handleLoginSubmit, formState: { errors: loginErrors } } = useForm({
    resolver: yupResolver(loginSchema),
    defaultValues: { email: '', password: '' }
  });

  const { register: registerEmail, handleSubmit: handleEmailSubmit, formState: { errors: emailErrors } } = useForm({
    resolver: yupResolver(forgotEmailSchema),
    defaultValues: { email: '' }
  });

  const { register: registerOtp, handleSubmit: handleOtpSubmit, formState: { errors: otpErrors } } = useForm({
    resolver: yupResolver(otpSchema),
    defaultValues: { otp: '' }
  });

  const { register: registerReset, handleSubmit: handleResetSubmit, formState: { errors: resetErrors } } = useForm({
    resolver: yupResolver(resetPassSchema),
    defaultValues: { newPassword: '' }
  });

  useEffect(() => {
    const host = window.location.hostname;
    api.get('/public/company-config', { params: { host } })
      .then(({ data }) => {
        const payload = data?.data ?? data?.Data;
        const branding = payload?.branding ?? payload?.Branding ?? payload;
        const companyCode = branding?.companyCode ?? branding?.CompanyCode;
        const companyName = branding?.companyName ?? branding?.CompanyName ?? '';
        const logoUrl = branding?.logoUrl ?? branding?.LogoUrl ?? '';
        const themeColor = branding?.theme_color ?? branding?.themeColor ?? branding?.ThemeColor ?? theme.palette.primary.main;
        if (!companyCode) {
          setHostError('No company is associated with this domain. Please contact your administrator.');
        } else {
          setCompanyConfig({ companyCode, companyName, logoUrl, themeColor });
          document.title = `${companyName} — Company Portal`;
        }
      })
      .catch(() => {
        setHostError('Unable to identify the company for this domain. Please contact your administrator.');
      })
      .finally(() => setHostLoading(false));
  }, []);

  useEffect(() => {
    if (view === 'LOGIN') {
      dispatch(caClearError());
    }
  }, [dispatch, view]);

  useEffect(() => {
    if (isAuthenticated && user?.roleId) {
      const role = user.roleName || '';
      const lower = role.toLowerCase();
      const isVisitOnly = lower === 'field sales manager' ||
        lower === 'field sales executive' ||
        lower === 'visit manager' ||
        lower === 'visit executive' ||
        (lower.includes('field sales') && !lower.includes('crm')) ||
        (lower.includes('visit') && !lower.includes('crm'));
      if (isVisitOnly) {
        navigate('/ca/field-sales/dashboard');
      } else {
        navigate('/ca/dashboard');
      }
    }
  }, [isAuthenticated, user, navigate]);

  const onLoginSubmit = (data) => {
    if (!companyConfig?.companyCode) return;
    dispatch(caLoginAsync({ ...data, companyCode: companyConfig.companyCode }));
  };

  const onForgotEmailSubmit = async (data) => {
    setLoading(true); setError(null); setSuccessMsg(null);
    try {
      const res = await api.post('/ca/auth/forgot-password', { email: data.email });
      setForgotEmail(data.email);
      setSuccessMsg(res.data?.message || 'OTP sent to your email.');
      setView('FORGOT_OTP');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const onForgotOtpSubmit = async (data) => {
    setLoading(true); setError(null); setSuccessMsg(null);
    try {
      const res = await api.post('/ca/auth/verify-otp', { email: forgotEmail, otp: data.otp });
      setForgotOtp(data.otp);
      setSuccessMsg(res.data?.message || 'OTP verified.');
      setView('RESET_PASS');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const onResetPassSubmit = async (data) => {
    setLoading(true); setError(null); setSuccessMsg(null);
    try {
      const res = await api.post('/ca/auth/reset-password', { email: forgotEmail, otp: forgotOtp, newPassword: data.newPassword });
      setSuccessMsg(res.data?.message || 'Password reset successfully.');
      setView('LOGIN');
      setForgotEmail(''); setForgotOtp('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  const switchView = (newView) => {
    setError(null);
    setSuccessMsg(null);
    setView(newView);
  };

  return (
    <Box sx={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: `linear-gradient(135deg, ${alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.05)}, ${alpha(theme.palette.info.main, 0.1)})`,
      p: 2
    }}>
      <Card sx={{ maxWidth: 420, width: '100%', borderRadius: 4, boxShadow: '0 24px 48px rgba(0,0,0,0.08)' }}>
        <Box sx={{
          pt: 4, pb: 3, px: 3, textAlign: 'center',
          background: `linear-gradient(135deg, ${companyConfig?.themeColor || theme.palette.primary.main}, ${alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.8)})`,
          color: '#fff',
          position: 'relative',
        }}>
          {companyConfig?.logoUrl ? (
            <Box sx={{
              width: 80, height: 80, borderRadius: 1, mx: 'auto', mb: 2,
              bgcolor: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
              overflow: 'hidden',
            }}>
              <Box
                component="img"
                src={getFullAssetUrl(companyConfig.logoUrl)}
                alt={companyConfig.companyName}
                onError={(e) => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }}
                sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 1 }}
              />
              <Business sx={{ fontSize: 36, color: 'primary.main', display: 'none' }} />
            </Box>
          ) : (
            <Box sx={{
              width: 72, height: 72, borderRadius: 1, mx: 'auto', mb: 2,
              bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Business sx={{ fontSize: 36, color: '#fff', opacity: 0.9 }} />
            </Box>
          )}

          <Typography variant="caption" sx={{ fontWeight: 600, opacity: 0.75, letterSpacing: 1.5, textTransform: 'uppercase', display: 'block' }}>
            Company Portal
          </Typography>
          {hostLoading ? (
            <Typography variant="h6" sx={{ opacity: 0.7, fontWeight: 700, mt: 0.5 }}>Detecting workspace…</Typography>
          ) : companyConfig?.companyName ? (
            <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: '-0.3px', mt: 0.5 }}>
              {companyConfig.companyName}
            </Typography>
          ) : (
            <Typography variant="h6" sx={{ opacity: 0.85, fontWeight: 700, mt: 0.5 }}>Sign in to your workspace</Typography>
          )}
        </Box>

        <CardContent sx={{ p: 4 }}>
          {hostLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={32} />
            </Box>
          )}

          {!hostLoading && hostError && (
            <Alert severity="error" sx={{ borderRadius: 1 }}>{hostError}</Alert>
          )}

          {!hostLoading && !hostError && companyConfig && (
            <>
              {authError && view === 'LOGIN' && <Alert severity="error" sx={{ mb: 3, borderRadius: 1 }}>{authError}</Alert>}
              {error && view !== 'LOGIN' && <Alert severity="error" sx={{ mb: 3, borderRadius: 1 }}>{error}</Alert>}
              {successMsg && <Alert severity="success" sx={{ mb: 3, borderRadius: 1 }}>{successMsg}</Alert>}

              {view === 'LOGIN' && (
                <Box component="form" onSubmit={handleLoginSubmit(onLoginSubmit)} noValidate>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    Email Address
                  </Typography>
                  <TextField
                    fullWidth
                    type="email"
                    placeholder="admin@acme.com"
                    {...registerLogin('email')}
                    error={!!loginErrors.email}
                    helperText={loginErrors.email?.message}
                    sx={{ mb: 2.5 }}
                    slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
                  />

                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    Password
                  </Typography>
                  <TextField
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...registerLogin('password')}
                    error={!!loginErrors.password}
                    helperText={loginErrors.password?.message}
                    sx={{ mb: 4 }}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment>,
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                              {showPass ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={authLoading}
                    sx={{
                      py: 1.5, borderRadius: 1, fontWeight: 800, fontSize: '1rem', mb: 2,
                      bgcolor: companyConfig?.themeColor || theme.palette.primary.main,
                      '&:hover': { bgcolor: alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.9) },
                      boxShadow: `0 8px 24px ${alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.3)}`
                    }}
                  >
                    {authLoading ? <CircularProgress size={24} color="inherit" /> : 'Sign In'}
                  </Button>

                  <Box textAlign="center">
                    <Button variant="text" size="small" onClick={() => switchView('FORGOT_EMAIL')} sx={{ fontWeight: 600, color: companyConfig?.themeColor || theme.palette.primary.main }}>
                      Forgot Password?
                    </Button>
                  </Box>
                </Box>
              )}

              {view === 'FORGOT_EMAIL' && (
                <Box component="form" onSubmit={handleEmailSubmit(onForgotEmailSubmit)} noValidate>
                  <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                    Enter your email address and we'll send you an OTP to reset your password.
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    Email Address
                  </Typography>
                  <TextField
                    fullWidth
                    type="email"
                    placeholder="admin@acme.com"
                    {...registerEmail('email')}
                    error={!!emailErrors.email}
                    helperText={emailErrors.email?.message}
                    sx={{ mb: 4 }}
                    slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={loading}
                    sx={{
                      py: 1.5, borderRadius: 1, fontWeight: 800, fontSize: '1rem', mb: 2,
                      bgcolor: companyConfig?.themeColor || theme.palette.primary.main,
                      '&:hover': { bgcolor: alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.9) }
                    }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Send OTP'}
                  </Button>

                  <Box textAlign="center">
                    <Button variant="text" size="small" onClick={() => switchView('LOGIN')} sx={{ fontWeight: 600, color: companyConfig?.themeColor || theme.palette.primary.main }}>
                      Back to Login
                    </Button>
                  </Box>
                </Box>
              )}

              {view === 'FORGOT_OTP' && (
                <Box component="form" onSubmit={handleOtpSubmit(onForgotOtpSubmit)} noValidate>
                  <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                    Please enter the 6-digit OTP sent to <strong>{forgotEmail}</strong>.
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    One Time Password (OTP)
                  </Typography>
                  <TextField
                    fullWidth
                    placeholder="123456"
                    {...registerOtp('otp')}
                    error={!!otpErrors.otp}
                    helperText={otpErrors.otp?.message}
                    sx={{ mb: 4 }}
                    slotProps={{ input: { startAdornment: <InputAdornment position="start"><VpnKey sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={loading}
                    sx={{
                      py: 1.5, borderRadius: 1, fontWeight: 800, fontSize: '1rem', mb: 2,
                      bgcolor: companyConfig?.themeColor || theme.palette.primary.main,
                      '&:hover': { bgcolor: alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.9) }
                    }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Verify OTP'}
                  </Button>

                  <Box textAlign="center">
                    <Button variant="text" size="small" onClick={() => switchView('FORGOT_EMAIL')} sx={{ fontWeight: 600, color: companyConfig?.themeColor || theme.palette.primary.main }}>
                      Change Email
                    </Button>
                  </Box>
                </Box>
              )}

              {view === 'RESET_PASS' && (
                <Box component="form" onSubmit={handleResetSubmit(onResetPassSubmit)} noValidate>
                  <Typography variant="body2" sx={{ mb: 3, color: 'text.secondary' }}>
                    Enter a new strong password for your account.
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    New Password
                  </Typography>
                  <TextField
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...registerReset('newPassword')}
                    error={!!resetErrors.newPassword}
                    helperText={resetErrors.newPassword?.message}
                    sx={{ mb: 2.5 }}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start"><Password sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment>,
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                              {showPass ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }
                    }}
                  />

                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5, textTransform: 'uppercase' }}>
                    Confirm Password
                  </Typography>
                  <TextField
                    fullWidth
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    {...registerReset('confirmPassword')}
                    error={!!resetErrors.confirmPassword}
                    helperText={resetErrors.confirmPassword?.message}
                    sx={{ mb: 4 }}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start"><Password sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment>,
                      }
                    }}
                  />

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={loading}
                    sx={{
                      py: 1.5, borderRadius: 1, fontWeight: 800, fontSize: '1rem',
                      bgcolor: companyConfig?.themeColor || theme.palette.primary.main,
                      '&:hover': { bgcolor: alpha(companyConfig?.themeColor || theme.palette.primary.main, 0.9) }
                    }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Reset Password'}
                  </Button>
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

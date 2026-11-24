import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import {
  Box, Typography, TextField, Button,
  InputAdornment, IconButton, Alert, CircularProgress,
} from '@mui/material';
import { Visibility, VisibilityOff, Lock, AlternateEmail } from '@mui/icons-material';
import { loginAsync, clearError } from '../../redux/slices/authSlice';

const schema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Min 6 characters').required('Password is required'),
});

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (values) => {
    dispatch(clearError());
    const payload = { ...values, email: values.email.trim() };
    const result = await dispatch(loginAsync(payload));
    if (loginAsync.fulfilled.match(result)) navigate('/dashboard');
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 420 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{
          width: 48, height: 48, borderRadius: '12px',
          background: 'linear-gradient(135deg, #1976D2, #00ACC1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          mb: 3,
          boxShadow: '0 8px 20px rgba(25,118,210,0.3)',
        }}>
          <Lock sx={{ color: '#fff', fontSize: 24 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
          Welcome back
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Sign in to your Zyro Super Admin account
        </Typography>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          onClose={() => dispatch(clearError())}
        >
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField
            id="login-email"
            label="Email Address"
            type="email"
            fullWidth
            size="medium"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AlternateEmail sx={{ color: 'text.secondary', fontSize: 18 }} />
                  </InputAdornment>
                ),
              }
            }}
          />

          <TextField
            id="login-password"
            label="Password"
            type={showPwd ? 'text' : 'password'}
            fullWidth
            size="medium"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock sx={{ color: 'text.secondary', fontSize: 18 }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowPwd(!showPwd)} edge="end">
                      {showPwd ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }
            }}
          />

          <Box sx={{ textAlign: 'right' }}>
            <Link to="/forgot-password" style={{ textDecoration: 'none' }}>
              <Typography
                variant="body2"
                sx={{ color: 'primary.main', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
              >
                Forgot password?
              </Typography>
            </Link>
          </Box>

          <Button
            id="login-submit"
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={loading}
            sx={{
              py: 1.5,
              fontSize: '0.9375rem',
              fontWeight: 700,
              background: 'linear-gradient(135deg, #1976D2, #1565C0)',
              boxShadow: '0 4px 14px rgba(25,118,210,0.35)',
              '&:hover': {
                background: 'linear-gradient(135deg, #1565C0, #0d47a1)',
                boxShadow: '0 6px 20px rgba(25,118,210,0.45)',
              },
              mt: 0.5,
            }}
          >
            {loading ? <CircularProgress size={22} color="inherit" /> : 'Sign In'}
          </Button>
        </Box>
      </form>

      <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: 'text.disabled', mt: 4 }}>
        © {new Date().getFullYear()} Zyro CRM + Commerce — All rights reserved
      </Typography>
    </Box>
  );
}

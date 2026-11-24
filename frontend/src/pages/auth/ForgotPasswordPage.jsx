import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link } from 'react-router-dom';
import {
  Box, Typography, TextField, Button,
  Alert, CircularProgress, InputAdornment,
} from '@mui/material';
import { AlternateEmail, ArrowBack, LockReset } from '@mui/icons-material';
import { authService } from '../../services/apiServices';

const schema = yup.object({ email: yup.string().email('Invalid email').required('Email is required') });

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: yupResolver(schema) });

  const onSubmit = async ({ email }) => {
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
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
          <LockReset sx={{ color: '#fff', fontSize: 24 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary', mb: 0.5 }}>
          Forgot Password
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Enter your email and we&apos;ll send you a reset link.
        </Typography>
      </Box>

      {sent ? (
        <Alert severity="success" sx={{ borderRadius: 2 }}>
          If this email exists in our system, a reset link has been sent. Please check your inbox.
        </Alert>
      ) : (
        <>
          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                id="forgot-email"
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

              <Button
                id="forgot-submit"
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
                  },
                }}
              >
                {loading ? <CircularProgress size={22} color="inherit" /> : 'Send Reset Link'}
              </Button>
            </Box>
          </form>
        </>
      )}

      <Box sx={{ mt: 3, textAlign: 'center' }}>
        <Link to="/login" style={{ textDecoration: 'none' }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'primary.main', '&:hover': { textDecoration: 'underline' } }}>
            <ArrowBack fontSize="small" />
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'primary.main' }}>Back to Login</Typography>
          </Box>
        </Link>
      </Box>
    </Box>
  );
}

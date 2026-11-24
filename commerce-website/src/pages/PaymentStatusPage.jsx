import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Box, Container, Paper, Typography, Button, CircularProgress, Alert, Divider } from '@mui/material';
import { CheckCircle, AlertCircle, ShoppingBag, ArrowRight, RefreshCw } from 'lucide-react';
import { publicService } from '../services/api';

const PaymentStatusPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const orderId = searchParams.get('orderId');
  const txnId = searchParams.get('txnId') || searchParams.get('merchantTransactionId') || searchParams.get('transactionId');
  const gateway = searchParams.get('gateway') || 'PhonePe';

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState('');
  const [details, setDetails] = useState(null);

  const verifyPayment = async () => {
    if (!orderId) {
      setLoading(false);
      setMessage('Missing order identifier in redirect URL.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const res = await publicService.verifyPayment(orderId, {
        gateway: gateway,
        merchantTransactionId: txnId
      });

      if (res.data?.success) {
        setSuccess(true);
        setMessage(res.data.message || 'Payment has been successfully verified.');
        setDetails(res.data);
      } else {
        setSuccess(false);
        setMessage(res.data?.message || 'Payment verification failed.');
      }
    } catch (err) {
      console.error('Payment verification error:', err);
      setSuccess(false);
      const errMsg = err.response?.data?.message || err.response?.data || 'Unable to verify payment with payment gateway.';
      setMessage(typeof errMsg === 'string' ? errMsg : 'Payment verification failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verifyPayment();
  }, [orderId, txnId]);

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #e0e0e0', textAlign: 'center' }}>
        {loading ? (
          <Box sx={{ py: 6 }}>
            <CircularProgress size={56} sx={{ mb: 3 }} />
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
              Verifying Your Payment
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Please wait while we confirm your transaction with {gateway}...
            </Typography>
          </Box>
        ) : success ? (
          <Box sx={{ py: 2 }}>
            <Box sx={{ display: 'inline-flex', p: 2, bgcolor: '#e8f5e9', borderRadius: '50%', color: '#2e7d32', mb: 2 }}>
              <CheckCircle size={56} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#1b5e20', mb: 1 }}>
              Payment Successful!
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              {message}
            </Typography>

            <Divider sx={{ my: 3 }} />

            <Box sx={{ textAlign: 'left', bgcolor: '#f9fafb', p: 2.5, borderRadius: 2, mb: 3, fontSize: '0.9rem' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Order ID:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>#{orderId}</Typography>
              </Box>
              {txnId && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary">Transaction ID:</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: 'break-all' }}>{txnId}</Typography>
                </Box>
              )}
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Payment Gateway:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{gateway}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <Button 
                variant="contained" 
                fullWidth 
                startIcon={<ShoppingBag size={18} />}
                onClick={() => navigate('/profile')}
                sx={{ py: 1.2 }}
              >
                View My Orders
              </Button>
              <Button 
                variant="outlined" 
                fullWidth 
                endIcon={<ArrowRight size={18} />}
                onClick={() => navigate('/products')}
                sx={{ py: 1.2 }}
              >
                Continue Shopping
              </Button>
            </Box>
          </Box>
        ) : (
          <Box sx={{ py: 2 }}>
            <Box sx={{ display: 'inline-flex', p: 2, bgcolor: '#ffebee', borderRadius: '50%', color: '#c62828', mb: 2 }}>
              <AlertCircle size={56} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#b71c1c', mb: 1 }}>
              Payment Verification Failed
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              {message || 'We could not confirm your payment. If funds were debited, they will be reconciled automatically.'}
            </Typography>

            <Alert severity="warning" sx={{ mb: 3, textAlign: 'left' }}>
              Your order #{orderId} has been saved as <strong>Pending Payment</strong>. You can retry paying from your account profile.
            </Alert>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <Button 
                variant="contained" 
                fullWidth 
                startIcon={<RefreshCw size={18} />}
                onClick={verifyPayment}
                sx={{ py: 1.2 }}
              >
                Retry Verification
              </Button>
              <Button 
                variant="outlined" 
                fullWidth 
                onClick={() => navigate('/profile')}
                sx={{ py: 1.2 }}
              >
                Go to Profile
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default PaymentStatusPage;

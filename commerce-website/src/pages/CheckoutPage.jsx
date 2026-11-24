import React, { useState, useEffect } from 'react';
import { 
  Box, Container, Typography, Paper, Button, CircularProgress, Alert, 
  TextField, Grid, Divider, Card, CardContent, CardActionArea, Radio, 
  FormControlLabel, Checkbox, Chip 
} from '@mui/material';
import { CheckCircle, AlertCircle, Plus, CreditCard, Smartphone, Banknote, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart } from '../redux/enquiryCartSlice';
import { publicService } from '../services/api';

const CheckoutPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { items } = useSelector(state => state.enquiryCart);
  const { user } = useSelector(state => state.auth);
  const { paymentGateways, branding, config } = useSelector(state => state.company);

  const loadRazorpay = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [address, setAddress] = useState({
    contactPerson: '',
    mobile: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    isDefaultBilling: false,
    isDefaultShipping: false
  });

  // Active Gateways
  const activeGateways = (paymentGateways || []).filter(g => g.isActive);
  const hasRazorpay = activeGateways.some(g => g.gatewayName?.toLowerCase() === 'razorpay');
  const hasPhonePe = activeGateways.some(g => g.gatewayName?.toLowerCase() === 'phonepe');
  const isCodAllowed = config?.payCod !== false;

  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(() => {
    if (hasRazorpay) return 'Razorpay';
    if (hasPhonePe) return 'PhonePe';
    return isCodAllowed ? 'COD' : '';
  });

  // Sync selected gateway when gateways load
  useEffect(() => {
    if (activeGateways.length > 0) {
      const sorted = [...activeGateways].sort((a, b) => (a.priority || 0) - (b.priority || 0));
      const topGateway = sorted[0]?.gatewayName;
      if (topGateway?.toLowerCase() === 'phonepe' && !hasRazorpay) {
        setSelectedPaymentMethod('PhonePe');
      } else if (topGateway?.toLowerCase() === 'razorpay') {
        setSelectedPaymentMethod('Razorpay');
      } else if (hasPhonePe && !hasRazorpay) {
        setSelectedPaymentMethod('PhonePe');
      }
    } else if (isCodAllowed) {
      setSelectedPaymentMethod('COD');
    }
  }, [paymentGateways]);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const res = await publicService.getAddresses();
        if (res.data?.success && res.data.addresses?.length > 0) {
          setSavedAddresses(res.data.addresses);
          setSelectedAddressId(res.data.addresses[0].id);
        } else {
          setIsAddingNew(true);
        }
      } catch (err) {
        console.error('Error fetching addresses:', err);
        setIsAddingNew(true);
      }
    };
    fetchAddresses();
  }, []);

  const handleInputChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setAddress({ ...address, [e.target.name]: value });
  };

  // Compute Total
  const totalAmount = items.reduce((acc, item) => acc + (item.price || item.sellingPrice || item.mrp || 0) * (item.quantity || 1), 0);

  const handleConfirmOrder = async () => {
    if (!items || items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    if (!selectedPaymentMethod) {
      setError('Please select a payment method.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      let addressesPayload = [];

      if (isAddingNew) {
        const hasAddress = Object.values(address).some(val => typeof val === 'string' && val.trim() !== '');
        if (hasAddress) {
          const saveRes = await publicService.saveAddress({
            CustomerId: user?.userType === 'Customer' ? (user?.id || 0) : 0,
            DealerId: user?.userType === 'Dealer' ? (user?.id || 0) : 0,
            AddressType: 'Shipping',
            ContactPerson: address.contactPerson || '',
            Mobile: address.mobile || '',
            AlternateMobile: '',
            Email: '',
            GstNumber: '',
            AddressLine1: address.addressLine1 || '',
            AddressLine2: '',
            Landmark: '',
            City: address.city || '',
            State: address.state || '',
            Pincode: address.pincode || '',
            Country: 'India',
            Status: 'Active',
            IsDefaultBilling: address.isDefaultBilling,
            IsDefaultShipping: address.isDefaultShipping
          });
          
          if (saveRes.data?.success) {
            addressesPayload = [{
              AddressType: 'Shipping',
              ContactPerson: address.contactPerson || '',
              Mobile: address.mobile || '',
              AddressLine1: address.addressLine1 || '',
              AddressLine2: '',
              Landmark: '',
              City: address.city || '',
              State: address.state || '',
              Pincode: address.pincode || '',
              Country: 'India'
            }];
          }
        }
      } else if (selectedAddressId) {
        const sel = savedAddresses.find(a => a.id === selectedAddressId);
        if (sel) {
          addressesPayload = [{
            AddressType: sel.addressType || 'Shipping',
            ContactPerson: sel.contactPerson || '',
            Mobile: sel.mobile || '',
            AddressLine1: sel.addressLine1 || '',
            AddressLine2: sel.addressLine2 || '',
            Landmark: sel.landmark || '',
            City: sel.city || '',
            State: sel.state || '',
            Pincode: sel.pincode || '',
            Country: sel.country || 'India'
          }];
        }
      }

      const payload = {
        Remarks: `Order placed from website via ${selectedPaymentMethod}`,
        PaymentGateway: selectedPaymentMethod,
        Items: items.map(item => ({
          ProductId: item.id,
          Quantity: item.quantity || 1,
          Rate: item.price || item.sellingPrice || item.mrp || 0
        })),
        Addresses: addressesPayload
      };

      // 1. Create Order in Backend
      const checkoutRes = await publicService.checkout(payload);
      if (!checkoutRes.data?.success) {
        setError(checkoutRes.data?.message || 'Failed to place order');
        setLoading(false);
        return;
      }

      const orderId = checkoutRes.data.orderId;
      const orderNumber = checkoutRes.data.orderNumber;
      dispatch(clearCart());

      // 2. Route based on selected payment gateway
      if (selectedPaymentMethod === 'PhonePe') {
        const returnUrl = `${window.location.origin}/payment-status?orderId=${orderId}&gateway=PhonePe`;
        try {
          const initRes = await publicService.initiatePayment(orderId, {
            gateway: 'PhonePe',
            redirectUrl: returnUrl
          });

          if (initRes.data?.success && initRes.data.redirectUrl) {
            // Redirect customer to PhonePe payment page
            window.location.href = initRes.data.redirectUrl;
            return;
          } else {
            setError(`Order #${orderNumber} created, but PhonePe initiation failed: ${initRes.data?.message || 'Unknown error'}. You can retry from your profile.`);
            setLoading(false);
          }
        } catch (phonePeErr) {
          console.error('PhonePe error:', phonePeErr);
          setError(`Order #${orderNumber} created, but PhonePe payment initiation failed.`);
          setLoading(false);
        }
      } else if (selectedPaymentMethod === 'Razorpay') {
        try {
          const initRes = await publicService.initiatePayment(orderId, { gateway: 'Razorpay' });
          if (!initRes.data?.success) {
            setError(`Order #${orderNumber} created, but failed to initiate Razorpay payment. You can retry from your profile.`);
            setLoading(false);
            return;
          }

          const rzpLoaded = await loadRazorpay();
          if (!rzpLoaded) {
            setError('Razorpay SDK failed to load.');
            setLoading(false);
            return;
          }

          const options = {
            key: initRes.data.apiKey,
            amount: Math.round(totalAmount * 100),
            currency: "INR",
            name: branding?.companyName || "Store",
            description: `Payment for Order #${orderNumber}`,
            order_id: initRes.data.razorpayOrderId,
            handler: async function (paymentResponse) {
               try {
                  const verifyRes = await publicService.verifyPayment(orderId, {
                    gateway: 'Razorpay',
                    razorpayPaymentId: paymentResponse.razorpay_payment_id,
                    razorpayOrderId: paymentResponse.razorpay_order_id,
                    razorpaySignature: paymentResponse.razorpay_signature
                  });
                  if (verifyRes.data?.success) {
                    setSuccess(`Order confirmed! Order Number: ${orderNumber}`);
                    setTimeout(() => navigate('/profile'), 2500);
                  } else {
                    setError('Payment verification failed. Please contact support.');
                  }
               } catch(e) {
                  setError('Failed to verify payment with our servers.');
               } finally {
                  setLoading(false);
               }
            },
            prefill: {
              name: user?.name || "",
              email: user?.email || ""
            },
            theme: {
              color: branding?.primaryColor || "#1976d2"
            },
            modal: {
              ondismiss: function() {
                setError(`Payment cancelled. Order #${orderNumber} is saved as Pending Payment.`);
                setLoading(false);
              }
            }
          };

          const paymentObject = new window.Razorpay(options);
          paymentObject.on('payment.failed', function () {
             setError(`Payment failed. Order #${orderNumber} is saved as Pending Payment.`);
             setLoading(false);
          });
          paymentObject.open();
        } catch (initErr) {
          setError(`Order #${orderNumber} created, but Razorpay initiation failed.`);
          setLoading(false);
        }
      } else {
        // COD or Direct confirmation
        setSuccess(`Order confirmed! Order Number: ${orderNumber}`);
        setTimeout(() => navigate('/profile'), 2500);
        setLoading(false);
      }
    } catch (err) {
      console.error('Checkout error:', err);
      let errMsg = 'An error occurred during checkout.';
      if (err.response?.data) {
        if (typeof err.response.data === 'string') errMsg = err.response.data;
        else if (err.response.data.message) errMsg = err.response.data.message;
        else if (err.response.data.title) {
          errMsg = err.response.data.title;
          if (err.response.data.errors) {
            errMsg += ' ' + Object.values(err.response.data.errors).flat().join(', ');
          }
        }
      }
      setError(errMsg);
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #e2e8f0' }}>
        {success ? (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto', marginBottom: '16px' }} />
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Order Confirmed!</Typography>
            <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>
            <Button variant="contained" onClick={() => navigate('/profile')}>Go to My Orders</Button>
          </Box>
        ) : (
          <>
            <Box sx={{ mb: 4, textAlign: 'left' }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#1e293b' }}>
                Secure Checkout
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Review your address, choose your preferred payment method, and confirm your order.
              </Typography>
            </Box>

            {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

            {/* Address Selection */}
            <Box sx={{ textAlign: 'left', mb: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                1. Shipping Address
              </Typography>
              
              {!isAddingNew && savedAddresses.length > 0 && (
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  {savedAddresses.map(addr => (
                    <Grid item xs={12} sm={6} key={addr.id}>
                      <Card 
                        variant="outlined" 
                        sx={{ 
                          borderRadius: 2,
                          borderColor: selectedAddressId === addr.id ? 'primary.main' : '#e2e8f0',
                          bgcolor: selectedAddressId === addr.id ? '#f0f9ff' : 'background.paper',
                          transition: 'all 0.2s ease-in-out'
                        }}
                      >
                        <CardActionArea onClick={() => setSelectedAddressId(addr.id)}>
                          <CardContent sx={{ display: 'flex', alignItems: 'flex-start', p: 2 }}>
                            <Radio checked={selectedAddressId === addr.id} size="small" sx={{ p: 0, mr: 1.5, mt: 0.5 }} />
                            <Box>
                              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{addr.contactPerson}</Typography>
                              <Typography variant="body2" color="text.secondary">{addr.addressLine1}</Typography>
                              <Typography variant="body2" color="text.secondary">{addr.city}, {addr.state} - {addr.pincode}</Typography>
                              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Mobile: {addr.mobile}</Typography>
                            </Box>
                          </CardContent>
                        </CardActionArea>
                      </Card>
                    </Grid>
                  ))}
                  <Grid item xs={12}>
                    <Button startIcon={<Plus size={16} />} onClick={() => setIsAddingNew(true)}>
                      Add New Address
                    </Button>
                  </Grid>
                </Grid>
              )}

              {isAddingNew && (
                <Box component="form" sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                  {savedAddresses.length > 0 && (
                    <Button sx={{ mb: 2 }} size="small" onClick={() => setIsAddingNew(false)}>
                      Cancel New Address
                    </Button>
                  )}
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="Contact Person" name="contactPerson" value={address.contactPerson} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="Mobile Number" name="mobile" value={address.mobile} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Address Line 1" name="addressLine1" value={address.addressLine1} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <TextField fullWidth size="small" label="City" name="city" value={address.city} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <TextField fullWidth size="small" label="State" name="state" value={address.state} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <TextField fullWidth size="small" label="Pincode" name="pincode" value={address.pincode} onChange={handleInputChange} required />
                    </Grid>
                    <Grid item xs={12}>
                      <FormControlLabel
                        control={<Checkbox checked={address.isDefaultBilling} onChange={handleInputChange} name="isDefaultBilling" size="small" />}
                        label={<Typography variant="body2">Set as Default Billing Address</Typography>}
                      />
                      <FormControlLabel
                        control={<Checkbox checked={address.isDefaultShipping} onChange={handleInputChange} name="isDefaultShipping" size="small" />}
                        label={<Typography variant="body2">Set as Default Shipping Address</Typography>}
                      />
                    </Grid>
                  </Grid>
                </Box>
              )}
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Payment Method Selection */}
            <Box sx={{ textAlign: 'left', mb: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                  2. Choose Payment Method
                </Typography>
                <Chip icon={<ShieldCheck size={16} />} label="100% Secure Checkout" size="small" color="success" variant="outlined" />
              </Box>

              <Grid container spacing={2}>
                {/* Razorpay Option */}
                {hasRazorpay && (
                  <Grid item xs={12}>
                    <Card 
                      variant="outlined"
                      sx={{ 
                        borderRadius: 2,
                        cursor: 'pointer',
                        borderColor: selectedPaymentMethod === 'Razorpay' ? '#0284c7' : '#e2e8f0',
                        bgcolor: selectedPaymentMethod === 'Razorpay' ? '#f0f9ff' : 'background.paper',
                        boxShadow: selectedPaymentMethod === 'Razorpay' ? '0 0 0 1px #0284c7' : 'none',
                        transition: 'all 0.2s ease-in-out'
                      }}
                      onClick={() => setSelectedPaymentMethod('Razorpay')}
                    >
                      <CardContent sx={{ display: 'flex', alignItems: 'flex-start', p: 2 }}>
                        <Radio checked={selectedPaymentMethod === 'Razorpay'} size="small" sx={{ p: 0, mr: 2, mt: 0.5 }} />
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <CreditCard size={20} color="#0284c7" />
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0f172a' }}>
                              Razorpay
                            </Typography>
                            <Chip label="UPI, Cards & Netbanking" size="small" sx={{ bgcolor: '#e0f2fe', color: '#0369a1', fontWeight: 600, height: 22, fontSize: '0.75rem' }} />
                          </Box>
                          <Typography variant="body2" color="text.secondary">
                            Instant online payment via Google Pay, PhonePe UPI, Paytm, Visa, Mastercard, RuPay & 50+ Banks.
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                )}

                {/* PhonePe Option */}
                {hasPhonePe && (
                  <Grid item xs={12}>
                    <Card 
                      variant="outlined"
                      sx={{ 
                        borderRadius: 2,
                        cursor: 'pointer',
                        borderColor: selectedPaymentMethod === 'PhonePe' ? '#7c3aed' : '#e2e8f0',
                        bgcolor: selectedPaymentMethod === 'PhonePe' ? '#faf5ff' : 'background.paper',
                        boxShadow: selectedPaymentMethod === 'PhonePe' ? '0 0 0 1px #7c3aed' : 'none',
                        transition: 'all 0.2s ease-in-out'
                      }}
                      onClick={() => setSelectedPaymentMethod('PhonePe')}
                    >
                      <CardContent sx={{ display: 'flex', alignItems: 'flex-start', p: 2 }}>
                        <Radio checked={selectedPaymentMethod === 'PhonePe'} size="small" sx={{ p: 0, mr: 2, mt: 0.5, color: '#7c3aed', '&.Mui-checked': { color: '#7c3aed' } }} />
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Smartphone size={20} color="#7c3aed" />
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0f172a' }}>
                              PhonePe Payment Gateway
                            </Typography>
                            <Chip label="Direct UPI & QR" size="small" sx={{ bgcolor: '#ede9fe', color: '#6d28d9', fontWeight: 600, height: 22, fontSize: '0.75rem' }} />
                          </Box>
                          <Typography variant="body2" color="text.secondary">
                            Fast & secure checkout using PhonePe UPI Intent, QR Code Scan, PhonePe Wallet, Debit/Credit Cards.
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                )}

                {/* COD Option */}
                {isCodAllowed && (
                  <Grid item xs={12}>
                    <Card 
                      variant="outlined"
                      sx={{ 
                        borderRadius: 2,
                        cursor: 'pointer',
                        borderColor: selectedPaymentMethod === 'COD' ? '#16a34a' : '#e2e8f0',
                        bgcolor: selectedPaymentMethod === 'COD' ? '#f0fdf4' : 'background.paper',
                        boxShadow: selectedPaymentMethod === 'COD' ? '0 0 0 1px #16a34a' : 'none',
                        transition: 'all 0.2s ease-in-out'
                      }}
                      onClick={() => setSelectedPaymentMethod('COD')}
                    >
                      <CardContent sx={{ display: 'flex', alignItems: 'flex-start', p: 2 }}>
                        <Radio checked={selectedPaymentMethod === 'COD'} size="small" sx={{ p: 0, mr: 2, mt: 0.5, color: '#16a34a', '&.Mui-checked': { color: '#16a34a' } }} />
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Banknote size={20} color="#16a34a" />
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#0f172a' }}>
                              Cash on Delivery (COD)
                            </Typography>
                          </Box>
                          <Typography variant="body2" color="text.secondary">
                            Pay with cash or UPI upon delivery directly to the courier executive.
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                )}
              </Grid>
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Order Summary & Confirm Action */}
            <Box sx={{ bgcolor: '#f8fafc', p: 3, borderRadius: 2, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Cart Items:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{items.length} item(s)</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="body2" color="text.secondary">Selected Payment:</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: selectedPaymentMethod === 'PhonePe' ? '#7c3aed' : (selectedPaymentMethod === 'Razorpay' ? '#0284c7' : '#16a34a') }}>
                  {selectedPaymentMethod || 'None'}
                </Typography>
              </Box>
              <Divider sx={{ my: 1.5 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Total Payable:</Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main' }}>
                  ₹{totalAmount.toFixed(2)}
                </Typography>
              </Box>
            </Box>

            <Box display="flex" justifyContent="space-between" alignItems="center" gap={2}>
              <Button variant="outlined" onClick={() => navigate(-1)} disabled={loading}>
                Back to Cart
              </Button>
              <Button 
                variant="contained" 
                size="large"
                onClick={handleConfirmOrder} 
                disabled={loading || items.length === 0 || !selectedPaymentMethod}
                sx={{ 
                  py: 1.4, 
                  px: 4, 
                  fontWeight: 700,
                  bgcolor: selectedPaymentMethod === 'PhonePe' ? '#7c3aed' : (selectedPaymentMethod === 'COD' ? '#16a34a' : 'primary.main'),
                  '&:hover': {
                    bgcolor: selectedPaymentMethod === 'PhonePe' ? '#6d28d9' : (selectedPaymentMethod === 'COD' ? '#15803d' : 'primary.dark')
                  }
                }}
              >
                {loading ? (
                  <CircularProgress size={24} sx={{ color: '#fff' }} />
                ) : selectedPaymentMethod === 'PhonePe' ? (
                  `Pay ₹${totalAmount.toFixed(2)} with PhonePe →`
                ) : selectedPaymentMethod === 'Razorpay' ? (
                  `Pay ₹${totalAmount.toFixed(2)} with Razorpay →`
                ) : (
                  `Confirm Order (₹${totalAmount.toFixed(2)})`
                )}
              </Button>
            </Box>
          </>
        )}
      </Paper>
    </Container>
  );
};

export default CheckoutPage;

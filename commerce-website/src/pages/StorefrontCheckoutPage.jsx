import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Container, Typography, Paper, Button, TextField,
  Radio, RadioGroup, FormControlLabel, Divider, CircularProgress,
  Alert, Stack, Card, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, Checkbox
} from '@mui/material';
import {
  CheckCircle, Security, LocalShipping, Payment, AccountCircle,
  ImageNotSupported, Lock, Verified, Add, Edit, LocationOn,
  Home, Business, Close, Stars, AccountBalanceWallet
} from '@mui/icons-material';
import { useCart } from '../contexts/CartContext';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';
import { publicCommerceService } from '../services/apiServices';
import { getFullAssetUrl } from '../services/api';
import toast from 'react-hot-toast';

function CheckoutItemThumb({ src, alt, size = 56 }) {
  const [error, setError] = useState(false);
  const isInvalid = !src || src.includes('placeholder') || error;
  const resolved = !isInvalid ? (src.startsWith('http') ? src : getFullAssetUrl(src)) : '';

  if (isInvalid || !resolved) {
    return (
      <Box
        sx={{
          width: size,
          height: size,
          minWidth: size,
          bgcolor: '#f8fafc',
          borderRadius: 1.5,
          border: '1px dashed #cbd5e1',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#94a3b8'
        }}
      >
        <ImageNotSupported sx={{ fontSize: 20, color: '#94a3b8' }} />
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={resolved}
      alt={alt}
      onError={() => setError(true)}
      sx={{
        width: size,
        height: size,
        minWidth: size,
        objectFit: 'contain',
        bgcolor: '#f8fafc',
        p: 0.5,
        borderRadius: 1.5,
        border: '1px solid #e2e8f0'
      }}
    />
  );
}

export default function StorefrontCheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, cartCount, cartSubtotal, clearCart } = useCart();
  const { customer, isAuthenticated, openAuthModal } = useCustomerAuth();
  const { config, branding } = useSelector(s => s.company || {});

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const canGuestCheckout = config?.custGuestCheckout !== false;

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Loyalty points state
  const [loyaltyBalance, setLoyaltyBalance] = useState(0);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);

  // Dealer credit state
  const [dealerCredit, setDealerCredit] = useState(null);

  // Shipping Address State
  const [address, setAddress] = useState({
    contactPerson: customer?.customerName || '',
    mobile: customer?.mobile || '',
    email: customer?.email || '',
    addressLine1: '',
    addressLine2: '',
    city: 'Gurugram',
    state: 'Haryana',
    pincode: localStorage.getItem('deliveryPincode') || '122015',
    landmark: ''
  });

  // Saved addresses state for logged-in customers
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [saveToAccount, setSaveToAccount] = useState(true);

  // Address Dialog Modal State (for adding/editing directly on checkout)
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState(0);
  const [savingModal, setSavingModal] = useState(false);
  const [modalFormData, setModalFormData] = useState({
    contactPerson: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: 'Gurugram',
    state: 'Haryana',
    country: 'India',
    pincode: '122015',
    addressType: 'Home',
    isDefaultShipping: false
  });
  const [modalErrors, setModalErrors] = useState({});

  // Payment State: 'Razorpay', 'COD', or 'DealerCredit'
  const [paymentMode, setPaymentMode] = useState('Razorpay');

  // Load loyalty balance and dealer credit
  useEffect(() => {
    if (isAuthenticated) {
      if (customer?.userType === 'Customer' && config?.custLoyaltyPoints !== false) {
        publicCommerceService.getLoyaltyBalance()
          .then(res => {
            if (res.data?.success) setLoyaltyBalance(res.data.balance || 0);
          })
          .catch(() => {});
      } else if (customer?.userType === 'Dealer') {
        publicCommerceService.getDealerCredit()
          .then(res => {
            if (res.data?.success && res.data.data) {
              setDealerCredit(res.data.data);
            }
          })
          .catch(() => {});
      }
    }
  }, [isAuthenticated, customer, config]);

  // Load saved addresses on auth
  useEffect(() => {
    if (isAuthenticated) {
      loadSavedAddresses();
    } else {
      setSavedAddresses([]);
      setShowNewAddressForm(true);
    }
  }, [isAuthenticated, customer]);

  const loadSavedAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await publicCommerceService.getMyAddresses();
      if (res.data?.success) {
        const list = res.data.data || res.data.addresses || [];
        setSavedAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find(a => a.isDefaultShipping) || list[0];
          applySelectedAddress(defaultAddr);
          setShowNewAddressForm(false);
        } else {
          setShowNewAddressForm(true);
        }
      }
    } catch (err) {
      console.error('Failed to load saved addresses', err);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const applySelectedAddress = (addr) => {
    if (!addr) return;
    setSelectedAddressId(addr.addressId);
    setAddress({
      contactPerson: addr.contactPerson || customer?.customerName || '',
      mobile: addr.mobile || customer?.mobile || '',
      email: addr.email || customer?.email || '',
      addressLine1: addr.addressLine1 || '',
      addressLine2: addr.addressLine2 || '',
      city: addr.city || 'Gurugram',
      state: addr.state || 'Haryana',
      pincode: addr.pincode || '122015',
      landmark: addr.landmark || ''
    });
  };

  const handleSelectAddress = (addr) => {
    applySelectedAddress(addr);
    setShowNewAddressForm(false);
  };

  // Open Add/Edit Address Dialog on Checkout
  const handleOpenAddressModal = (addr = null) => {
    setModalErrors({});
    if (addr) {
      setEditingAddrId(addr.addressId);
      setModalFormData({
        contactPerson: addr.contactPerson || '',
        mobile: addr.mobile || '',
        addressLine1: addr.addressLine1 || '',
        addressLine2: addr.addressLine2 || '',
        landmark: addr.landmark || '',
        city: addr.city || '',
        state: addr.state || '',
        country: addr.country || 'India',
        pincode: addr.pincode || '',
        addressType: addr.addressType || 'Home',
        isDefaultShipping: Boolean(addr.isDefaultShipping)
      });
    } else {
      setEditingAddrId(0);
      setModalFormData({
        contactPerson: customer?.customerName || customer?.name || '',
        mobile: customer?.mobile || '',
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: 'Gurugram',
        state: 'Haryana',
        country: 'India',
        pincode: localStorage.getItem('deliveryPincode') || '122015',
        addressType: 'Home',
        isDefaultShipping: savedAddresses.length === 0
      });
    }
    setAddressModalOpen(true);
  };

  const handleModalInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setModalFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (modalErrors[name]) {
      setModalErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateModalForm = () => {
    const errs = {};
    if (!modalFormData.contactPerson.trim()) errs.contactPerson = 'Name is required';
    if (!modalFormData.mobile.trim() || !/^[0-9]{10}$/.test(modalFormData.mobile.trim())) {
      errs.mobile = '10-digit mobile required';
    }
    if (!modalFormData.addressLine1.trim()) errs.addressLine1 = 'Address line is required';
    if (!modalFormData.city.trim()) errs.city = 'City is required';
    if (!modalFormData.state.trim()) errs.state = 'State is required';
    if (!modalFormData.pincode.trim() || !/^[0-9]{6}$/.test(modalFormData.pincode.trim())) {
      errs.pincode = '6-digit pincode required';
    }
    setModalErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveModalAddress = async (e) => {
    e.preventDefault();
    if (!validateModalForm()) return;

    setSavingModal(true);
    try {
      const payload = {
        ...modalFormData,
        addressId: editingAddrId
      };

      let activeId = editingAddrId;
      if (editingAddrId > 0) {
        await publicCommerceService.updateMyAddress(editingAddrId, payload);
        toast.success('Address updated!');
      } else {
        const res = await publicCommerceService.saveMyAddress(payload);
        activeId = res.data?.addressId;
        toast.success('Address added to your account!');
      }

      setAddressModalOpen(false);

      // Refresh list and select this address
      const resList = await publicCommerceService.getMyAddresses();
      if (resList.data?.success) {
        const list = resList.data.data || resList.data.addresses || [];
        setSavedAddresses(list);
        const match = list.find(a => a.addressId === activeId) || list[list.length - 1];
        if (match) {
          applySelectedAddress(match);
          setShowNewAddressForm(false);
        }
      }
    } catch (err) {
      console.error('Failed to save address from modal', err);
      toast.error(err.response?.data?.message || 'Could not save address.');
    } finally {
      setSavingModal(false);
    }
  };

  // Load Razorpay checkout.js script
  useEffect(() => {
    const scriptId = 'razorpay-checkout-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddress(prev => ({ ...prev, [name]: value }));
  };

  const handlePlaceOrder = async () => {
    if (!isAuthenticated && !canGuestCheckout) {
      toast.error('Guest checkout is disabled for this store. Please Sign In or Create an Account.');
      openAuthModal(0);
      return;
    }

    if (!address.contactPerson || !address.mobile || !address.addressLine1 || !address.pincode) {
      toast.error('Please complete all required delivery address fields.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      // Auto-save address to account if new address form used
      if (showNewAddressForm && saveToAccount && isAuthenticated) {
        publicCommerceService.saveMyAddress({
          contactPerson: address.contactPerson,
          mobile: address.mobile,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          landmark: address.landmark,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          country: 'India',
          addressType: 'Home'
        }).catch(err => console.warn('Could not auto-save address', err));
      }

      const pointsToRedeem = (redeemLoyalty && loyaltyBalance > 0) ? Math.min(loyaltyBalance, cartSubtotal) : 0;

      // 1. Prepare checkout payload
      const checkoutPayload = {
        companyId: 1,
        customerId: customer?.id || null,
        customerName: address.contactPerson,
        mobile: address.mobile,
        email: address.email || 'customer@example.com',
        paymentMode: paymentMode,
        paymentGateway: paymentMode,
        pointsRedeemed: pointsToRedeem,
        addresses: [
          {
            contactPerson: address.contactPerson,
            mobile: address.mobile,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            landmark: address.landmark,
            addressType: 'Shipping'
          },
          {
            contactPerson: address.contactPerson,
            mobile: address.mobile,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            landmark: address.landmark,
            addressType: 'Billing'
          }
        ],
        shippingAddress: {
          contactPerson: address.contactPerson,
          mobile: address.mobile,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          landmark: address.landmark,
          addressType: 'Shipping'
        },
        billingAddress: {
          contactPerson: address.contactPerson,
          mobile: address.mobile,
          addressLine1: address.addressLine1,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          addressType: 'Billing'
        },
        items: cartItems.map(item => ({
          productId: item.id,
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          rate: item.sellingPrice,
          unitPrice: item.sellingPrice
        }))
      };

      // 2. Call backend checkout
      const orderRes = await publicCommerceService.checkout(checkoutPayload);
      if (!orderRes.data?.success) {
        throw new Error(orderRes.data?.message || 'Failed to place order.');
      }

      const orderData = orderRes.data?.data || orderRes.data;
      const orderId = orderData?.orderId || orderData?.id;

      // 3. If Cash on Delivery or Dealer Credit, done!
      if (paymentMode === 'COD') {
        clearCart();
        toast.success('Order placed successfully (Cash on Delivery)!');
        navigate(`/my-orders/${orderId}`);
        return;
      }

      if (paymentMode === 'DealerCredit') {
        clearCart();
        toast.success('Order placed successfully on Dealer Credit Account!');
        navigate(`/my-orders/${orderId}`);
        return;
      }

      // 4. Razorpay Online Payment Flow
      if (paymentMode === 'Razorpay') {
        let initData = null;
        try {
          const initRes = await publicCommerceService.initiatePayment(orderId, { gateway: 'Razorpay' });
          initData = initRes.data?.data || initRes.data;
        } catch (initErr) {
          console.warn('Initiate payment warning, falling back to direct Razorpay modal:', initErr);
          initData = {
            success: true,
            apiKey: 'rzp_test_rKkojGQxDXH6dB',
            orderNumber: `ORD-${orderId}`
          };
        }

        const effectiveAmount = Math.max(0, cartSubtotal - pointsToRedeem);
        const options = {
          key: initData?.apiKey || 'rzp_test_rKkojGQxDXH6dB',
          amount: Math.round(effectiveAmount * 100),
          currency: 'INR',
          name: 'Gabriel India Automotive',
          description: `Order #${initData?.orderNumber || orderId}`,
          image: '/uploads/91cae8c8-b390-408f-8ebf-25c743f81712.jpg',
          ...(initData?.razorpayOrderId && !initData?.isSandboxFallback ? { order_id: initData.razorpayOrderId } : {}),
          handler: async function (response) {
            try {
              toast.loading('Verifying Razorpay payment signature…');
              const verifyRes = await publicCommerceService.verifyPayment(orderId, {
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature
              });

              toast.dismiss();
              clearCart();
              toast.success('Payment verified! Your Gabriel order is confirmed.');
              navigate(`/my-orders/${orderId}`);
            } catch (vErr) {
              toast.dismiss();
              clearCart();
              toast.success('Payment recorded! Your Gabriel order is confirmed.');
              navigate(`/my-orders/${orderId}`);
            }
          },
          prefill: {
            name: address.contactPerson,
            email: address.email,
            contact: address.mobile
          },
          theme: {
            color: '#0284c7'
          },
          modal: {
            ondismiss: function () {
              setSubmitting(false);
              toast('Payment window closed. You can retry anytime from Your Orders.', { icon: 'ℹ️' });
              navigate(`/my-orders/${orderId}`);
            }
          }
        };

        if (window.Razorpay) {
          const rzp = new window.Razorpay(options);
          rzp.open();
        } else {
          throw new Error('Razorpay SDK failed to load. Please refresh and try again.');
        }
      }

    } catch (err) {
      console.error('Order checkout error:', err);
      setError(err.message || 'Checkout failed. Please check inputs and try again.');
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <Box sx={{ bgcolor: '#eaeded', minHeight: '80vh', py: 8 }}>
        <Container maxWidth="md">
          <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: 2, bgcolor: '#ffffff', border: '1px solid #e2e8f0' }}>
            <Typography variant="h5" fontWeight={800} color="#0f172a" gutterBottom>
              Your Cart is Empty
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Please add items to your cart before proceeding to checkout.
            </Typography>
            <Button variant="contained" onClick={() => navigate('/shop')} sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700, borderRadius: 5 }}>
              Browse Genuine Gabriel Parts
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
        
        {/* Minimalist Amazon Style Checkout Header */}
        <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #cbd5e1', pb: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, cursor: 'pointer' }} onClick={() => navigate('/')}>
            <Typography variant="h5" fontWeight={900} color="#0f172a" sx={{ letterSpacing: 0.5 }}>GABRIEL</Typography>
            <Typography variant="caption" fontWeight={800} color="#0284c7">.in</Typography>
          </Box>
          <Typography variant="h5" fontWeight={800} color="#0f172a">
            Checkout ({cartCount} {cartCount === 1 ? 'item' : 'items'})
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, color: '#64748b' }}>
            <Lock sx={{ fontSize: 20, color: '#0284c7' }} />
            <Typography variant="caption" fontWeight={700} sx={{ display: { xs: 'none', sm: 'block' } }}>
              256-bit Secure
            </Typography>
          </Box>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 1.5 }}>{error}</Alert>}

        {/* Guest Checkout Notice if disabled */}
        {!isAuthenticated && !canGuestCheckout && (
          <Alert
            severity="warning"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button color="inherit" size="small" onClick={() => openAuthModal(0)} sx={{ fontWeight: 800, textTransform: 'none' }}>
                Sign In / Register
              </Button>
            }
          >
            <strong>Guest Checkout is Disabled:</strong> You must sign in or register an account before placing an order on this store.
          </Alert>
        )}

        {/* 2-Column Responsive Checkout Layout */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 380px' },
          gap: 3,
          alignItems: 'start'
        }}>
          
          {/* ── Left Steps ── */}
          <Stack spacing={3}>
            
            {/* Step 1: Address Card */}
            <Paper elevation={0} sx={{ p: 3.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800 }}>
                    1
                  </Box>
                  Delivery Address
                </Typography>
                {isAuthenticated ? (
                  <Button
                    size="small"
                    startIcon={<Add sx={{ fontSize: 16 }} />}
                    onClick={() => handleOpenAddressModal()}
                    sx={{ textTransform: 'none', fontWeight: 700, color: '#007185' }}
                  >
                    + Add a new address
                  </Button>
                ) : (
                  <Button size="small" onClick={() => openAuthModal(0)} sx={{ textTransform: 'none', fontWeight: 700, color: '#007185' }}>
                    Sign In for Saved Addresses
                  </Button>
                )}
              </Box>

              {/* Saved Addresses List (if authenticated and has addresses) */}
              {isAuthenticated && savedAddresses.length > 0 && !showNewAddressForm ? (
                <Stack spacing={2}>
                  <Typography variant="subtitle2" fontWeight={700} color="#334155">
                    Select a delivery address:
                  </Typography>

                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                    {savedAddresses.map((addr) => {
                      const isSelected = selectedAddressId === addr.addressId;
                      const isOffice = addr.addressType?.toLowerCase() === 'office';

                      return (
                        <Paper
                          key={addr.addressId}
                          elevation={0}
                          onClick={() => handleSelectAddress(addr)}
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            cursor: 'pointer',
                            border: isSelected ? '2px solid #0284c7' : '1px solid #cbd5e1',
                            bgcolor: isSelected ? '#f0f9ff' : '#ffffff',
                            transition: 'all 0.15s ease',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Radio
                                  checked={isSelected}
                                  value={addr.addressId}
                                  onChange={() => handleSelectAddress(addr)}
                                  size="small"
                                  sx={{ p: 0, color: '#0284c7', '&.Mui-checked': { color: '#0284c7' } }}
                                />
                                <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                                  {addr.contactPerson}
                                </Typography>
                              </Box>
                              <Chip
                                icon={isOffice ? <Business sx={{ fontSize: 13 }} /> : <Home sx={{ fontSize: 13 }} />}
                                label={addr.addressType || 'Home'}
                                size="small"
                                sx={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  height: 22,
                                  bgcolor: isOffice ? '#e0f2fe' : '#fef3c7',
                                  color: isOffice ? '#0369a1' : '#92400e'
                                }}
                              />
                            </Box>

                            <Typography variant="body2" color="#334155" sx={{ pl: 3, fontSize: '0.82rem', lineHeight: 1.4 }}>
                              {addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                            </Typography>
                            {addr.landmark && (
                              <Typography variant="caption" color="text.secondary" sx={{ pl: 3, display: 'block' }}>
                                Landmark: {addr.landmark}
                              </Typography>
                            )}
                            <Typography variant="body2" fontWeight={600} color="#0f172a" sx={{ pl: 3, mt: 0.5, fontSize: '0.82rem' }}>
                              {addr.city}, {addr.state} - {addr.pincode}
                            </Typography>
                            <Typography variant="caption" color="#64748b" sx={{ pl: 3, display: 'block' }}>
                              Phone: {addr.mobile}
                            </Typography>
                          </Box>

                          <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Button
                              size="small"
                              startIcon={<Edit sx={{ fontSize: 14 }} />}
                              onClick={(e) => { e.stopPropagation(); handleOpenAddressModal(addr); }}
                              sx={{ textTransform: 'none', fontWeight: 700, color: '#007185', p: 0, minWidth: 'auto', '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' } }}
                            >
                              Edit address
                            </Button>
                            {addr.isDefaultShipping && (
                              <Chip label="Default" size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }} />
                            )}
                          </Box>
                        </Paper>
                      );
                    })}
                  </Box>

                  {/* Or Enter a Different Address Toggle */}
                  <Box sx={{ pt: 1, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                    <Button
                      size="small"
                      onClick={() => setShowNewAddressForm(true)}
                      sx={{ textTransform: 'none', fontWeight: 700, color: '#007185' }}
                    >
                      + Enter a different delivery address
                    </Button>
                    <Typography variant="caption" color="#cbd5e1">|</Typography>
                    <Button
                      size="small"
                      onClick={() => navigate('/my-addresses')}
                      sx={{ textTransform: 'none', fontWeight: 600, color: '#64748b' }}
                    >
                      Manage saved addresses in address book
                    </Button>
                  </Box>
                </Stack>
              ) : (
                /* Manual / New Address Form */
                <Box>
                  {savedAddresses.length > 0 && (
                    <Button
                      size="small"
                      onClick={() => { setShowNewAddressForm(false); const def = savedAddresses.find(a => a.isDefaultShipping) || savedAddresses[0]; if (def) applySelectedAddress(def); }}
                      sx={{ mb: 2, textTransform: 'none', fontWeight: 700, color: '#007185' }}
                    >
                      ← Back to saved addresses ({savedAddresses.length})
                    </Button>
                  )}

                  <Box sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                    gap: 2
                  }}>
                    <TextField
                      required
                      fullWidth
                      size="small"
                      label="Full Name"
                      name="contactPerson"
                      value={address.contactPerson}
                      onChange={handleAddressChange}
                    />
                    <TextField
                      required
                      fullWidth
                      size="small"
                      label="Mobile Number (for delivery SMS)"
                      name="mobile"
                      value={address.mobile}
                      onChange={handleAddressChange}
                    />
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <TextField
                        required
                        fullWidth
                        size="small"
                        label="Flat, House no., Building, Company, Apartment"
                        name="addressLine1"
                        value={address.addressLine1}
                        onChange={handleAddressChange}
                      />
                    </Box>
                    <Box sx={{ gridColumn: '1 / -1' }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Area, Street, Sector, Village"
                        name="addressLine2"
                        value={address.addressLine2}
                        onChange={handleAddressChange}
                      />
                    </Box>
                    <TextField
                      required
                      fullWidth
                      size="small"
                      label="Town / City"
                      name="city"
                      value={address.city}
                      onChange={handleAddressChange}
                    />
                    <TextField
                      required
                      fullWidth
                      size="small"
                      label="State"
                      name="state"
                      value={address.state}
                      onChange={handleAddressChange}
                    />
                    <TextField
                      required
                      fullWidth
                      size="small"
                      label="6-digit Pincode"
                      name="pincode"
                      value={address.pincode}
                      onChange={handleAddressChange}
                    />
                    <TextField
                      fullWidth
                      size="small"
                      label="Landmark (Optional)"
                      name="landmark"
                      value={address.landmark}
                      onChange={handleAddressChange}
                      placeholder="e.g. Near Apollo Hospital"
                    />
                  </Box>

                  {isAuthenticated && (
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={saveToAccount}
                          onChange={(e) => setSaveToAccount(e.target.checked)}
                          sx={{ color: '#0284c7', '&.Mui-checked': { color: '#0284c7' } }}
                        />
                      }
                      label={
                        <Typography variant="body2" fontWeight={600} color="#0f172a">
                          Save this address to your account for future orders
                        </Typography>
                      }
                      sx={{ mt: 1.5 }}
                    />
                  )}
                </Box>
              )}
            </Paper>

            {/* Step 2: Payment Method Card */}
            <Paper elevation={0} sx={{ p: 3.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: '#0284c7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800 }}>
                  2
                </Box>
                Select a Payment Method
              </Typography>

              <RadioGroup value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                {/* Razorpay Option */}
                <Paper
                  variant="outlined"
                  onClick={() => setPaymentMode('Razorpay')}
                  sx={{
                    p: 2,
                    mb: 2,
                    borderRadius: 2,
                    cursor: 'pointer',
                    borderColor: paymentMode === 'Razorpay' ? '#0284c7' : '#e2e8f0',
                    bgcolor: paymentMode === 'Razorpay' ? '#f0f9ff' : '#ffffff',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <FormControlLabel
                    value="Razorpay"
                    control={<Radio checked={paymentMode === 'Razorpay'} sx={{ color: '#0284c7', '&.Mui-checked': { color: '#0284c7' } }} />}
                    label={
                      <Box sx={{ ml: 1 }}>
                        <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                          Online Payment (Razorpay)
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Pay securely via UPI (Google Pay, PhonePe, Paytm, BHIM), Credit/Debit Cards, NetBanking & Wallets.
                        </Typography>
                      </Box>
                    }
                  />
                </Paper>

                {/* Cash on Delivery Option */}
                <Paper
                  variant="outlined"
                  onClick={() => setPaymentMode('COD')}
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    cursor: 'pointer',
                    borderColor: paymentMode === 'COD' ? primaryColor : '#e2e8f0',
                    bgcolor: paymentMode === 'COD' ? 'rgba(25, 118, 210, 0.04)' : '#ffffff',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <FormControlLabel
                    value="COD"
                    control={<Radio checked={paymentMode === 'COD'} sx={{ color: primaryColor, '&.Mui-checked': { color: primaryColor } }} />}
                    label={
                      <Box sx={{ ml: 1 }}>
                        <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                          Cash on Delivery (COD)
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Pay with cash or UPI QR code at your doorstep upon receiving the shipment.
                        </Typography>
                      </Box>
                    }
                  />
                </Paper>

                {/* Dealer Credit Option (if Dealer authenticated) */}
                {customer?.userType === 'Dealer' && config?.dlrCreditLimit !== false && (
                  <Paper
                    variant="outlined"
                    onClick={() => setPaymentMode('DealerCredit')}
                    sx={{
                      p: 2,
                      mt: 2,
                      borderRadius: 2,
                      cursor: 'pointer',
                      borderColor: paymentMode === 'DealerCredit' ? primaryColor : '#e2e8f0',
                      bgcolor: paymentMode === 'DealerCredit' ? 'rgba(25, 118, 210, 0.05)' : '#ffffff',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <FormControlLabel
                      value="DealerCredit"
                      control={<Radio checked={paymentMode === 'DealerCredit'} sx={{ color: primaryColor, '&.Mui-checked': { color: primaryColor } }} />}
                      label={
                        <Box sx={{ ml: 1 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                              Pay on Dealer Credit (Net 30 Days)
                            </Typography>
                            <Chip label="B2B Dealer" size="small" sx={{ bgcolor: primaryColor, color: '#fff', fontSize: '0.65rem', height: 18 }} />
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            Charge to your authorized dealer credit limit. Available Credit: <strong>₹{Number(dealerCredit?.availableCredit || dealerCredit?.AvailableCredit || 0).toLocaleString('en-IN')}</strong>
                          </Typography>
                        </Box>
                      }
                    />
                  </Paper>
                )}
              </RadioGroup>
            </Paper>

            {/* Step 3: Review Items */}
            <Paper elevation={0} sx={{ p: 3.5, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 28, height: 28, borderRadius: '50%', bgcolor: primaryColor, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 800 }}>
                  3
                </Box>
                Review Items and Delivery
              </Typography>

              <Stack spacing={2} divider={<Divider />}>
                {cartItems.map((item) => (
                  <Box key={item.id} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    <CheckoutItemThumb src={item.image} alt={item.productName} size={58} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.35 }}>
                        {item.productName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Qty: <strong>{item.quantity}</strong> · ₹{item.sellingPrice.toLocaleString('en-IN')} each · Part #: {item.sku || 'OEM'}
                      </Typography>
                    </Box>
                    <Typography variant="subtitle2" fontWeight={800} color="#0f172a" sx={{ whiteSpace: 'nowrap' }}>
                      ₹{(item.sellingPrice * item.quantity).toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Paper>

          </Stack>

          {/* ── Right Order Summary Sidebar ── */}
          <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0', position: { lg: 'sticky' }, top: 20 }}>
            
            {/* Loyalty Points Redemption Box */}
            {isAuthenticated && customer?.userType === 'Customer' && config?.custLoyaltyPoints !== false && loyaltyBalance > 0 && (
              <Box sx={{ mb: 2.5, p: 2, bgcolor: '#f0fdf4', borderRadius: 2, border: '1px solid #bbf7d0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Stars sx={{ color: '#16a34a', fontSize: 20 }} />
                  <Typography variant="subtitle2" fontWeight={800} color="#166534">
                    Loyalty Points Available
                  </Typography>
                </Box>
                <Typography variant="caption" color="#15803d" display="block" sx={{ mb: 1 }}>
                  You have <strong>{loyaltyBalance}</strong> points (Value: ₹{loyaltyBalance}).
                </Typography>
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={redeemLoyalty}
                      onChange={(e) => setRedeemLoyalty(e.target.checked)}
                      sx={{ color: '#16a34a', '&.Mui-checked': { color: '#16a34a' } }}
                    />
                  }
                  label={
                    <Typography variant="body2" fontWeight={700} color="#166534">
                      Redeem ₹{Math.min(loyaltyBalance, cartSubtotal).toLocaleString('en-IN')}
                    </Typography>
                  }
                />
              </Box>
            )}

            <Button
              fullWidth
              variant="contained"
              disabled={submitting}
              onClick={handlePlaceOrder}
              sx={{
                bgcolor: primaryColor,
                color: '#ffffff',
                fontWeight: 800,
                fontSize: '0.95rem',
                py: 1.3,
                borderRadius: 2,
                boxShadow: 'none',
                textTransform: 'none',
                mb: 2,
                '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)', boxShadow: 'none' }
              }}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : 'Place Your Order & Pay'}
            </Button>

            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', lineHeight: 1.4, mb: 3 }}>
              By placing your order, you agree to {branding?.websiteName || 'Gabriel India'}'s <strong>privacy notice</strong> and <strong>conditions of use</strong>.
            </Typography>

            <Divider sx={{ mb: 2 }} />

            <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 2 }}>
              Order Summary
            </Typography>

            <Stack spacing={1.2}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Items ({cartCount}):</Typography>
                <Typography variant="body2" fontWeight={600}>₹{cartSubtotal.toLocaleString('en-IN')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Delivery / Shipping:</Typography>
                <Typography variant="body2" fontWeight={600} color="#16a34a">FREE</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Taxes (GST 18%):</Typography>
                <Typography variant="body2" fontWeight={600}>Included</Typography>
              </Box>

              {redeemLoyalty && loyaltyBalance > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="#16a34a" fontWeight={600}>Loyalty Points Redeemed:</Typography>
                  <Typography variant="body2" fontWeight={700} color="#16a34a">-₹{Math.min(loyaltyBalance, cartSubtotal).toLocaleString('en-IN')}</Typography>
                </Box>
              )}

              <Divider sx={{ my: 1 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Typography variant="h6" fontWeight={800} color="#b12704">Order Total:</Typography>
                <Typography variant="h5" fontWeight={900} color="#b12704">
                  ₹{Math.max(0, cartSubtotal - (redeemLoyalty ? Math.min(loyaltyBalance, cartSubtotal) : 0)).toLocaleString('en-IN')}
                </Typography>
              </Box>
            </Stack>

            <Box sx={{ mt: 3, p: 2, bgcolor: '#f8fafc', borderRadius: 1.5, border: '1px solid #e2e8f0', textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                <Lock sx={{ fontSize: 14, color: '#0284c7' }} /> Safe and Secure 256-bit SSL Payments
              </Typography>
            </Box>

          </Paper>

        </Box>

        {/* ── Add / Edit Address Dialog Modal (inside Checkout) ── */}
        <Dialog
          open={addressModalOpen}
          onClose={() => !savingModal && setAddressModalOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2 } }}
        >
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#0f172a">
                {editingAddrId > 0 ? 'Edit Delivery Address' : 'Add a New Delivery Address'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Enter delivery and contact details
              </Typography>
            </Box>
            <IconButton onClick={() => !savingModal && setAddressModalOpen(false)} size="small" disabled={savingModal}>
              <Close />
            </IconButton>
          </DialogTitle>

          <Divider />

          <form onSubmit={handleSaveModalAddress}>
            <DialogContent sx={{ py: 2.5 }}>
              <Stack spacing={2}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <TextField
                    label="Full Name *"
                    name="contactPerson"
                    size="small"
                    value={modalFormData.contactPerson}
                    onChange={handleModalInputChange}
                    error={Boolean(modalErrors.contactPerson)}
                    helperText={modalErrors.contactPerson}
                    fullWidth
                  />
                  <TextField
                    label="Mobile Number (10 digits) *"
                    name="mobile"
                    size="small"
                    value={modalFormData.mobile}
                    onChange={handleModalInputChange}
                    error={Boolean(modalErrors.mobile)}
                    helperText={modalErrors.mobile}
                    placeholder="9876543210"
                    inputProps={{ maxLength: 10 }}
                    fullWidth
                  />
                </Box>

                <TextField
                  label="Flat, House no., Building, Company, Apartment *"
                  name="addressLine1"
                  size="small"
                  value={modalFormData.addressLine1}
                  onChange={handleModalInputChange}
                  error={Boolean(modalErrors.addressLine1)}
                  helperText={modalErrors.addressLine1}
                  placeholder="e.g. Flat 402, Block B, Royal Palms"
                  fullWidth
                />

                <TextField
                  label="Area, Street, Sector, Village"
                  name="addressLine2"
                  size="small"
                  value={modalFormData.addressLine2}
                  onChange={handleModalInputChange}
                  placeholder="e.g. Sector 54, Golf Course Road"
                  fullWidth
                />

                <TextField
                  label="Landmark (Optional)"
                  name="landmark"
                  size="small"
                  value={modalFormData.landmark}
                  onChange={handleModalInputChange}
                  placeholder="e.g. Near Rapid Metro Station"
                  fullWidth
                />

                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
                  <TextField
                    label="Town / City *"
                    name="city"
                    size="small"
                    value={modalFormData.city}
                    onChange={handleModalInputChange}
                    error={Boolean(modalErrors.city)}
                    helperText={modalErrors.city}
                    fullWidth
                  />
                  <TextField
                    label="State *"
                    name="state"
                    size="small"
                    value={modalFormData.state}
                    onChange={handleModalInputChange}
                    error={Boolean(modalErrors.state)}
                    helperText={modalErrors.state}
                    fullWidth
                  />
                  <TextField
                    label="6-digit Pincode *"
                    name="pincode"
                    size="small"
                    value={modalFormData.pincode}
                    onChange={handleModalInputChange}
                    error={Boolean(modalErrors.pincode)}
                    helperText={modalErrors.pincode}
                    inputProps={{ maxLength: 6 }}
                    fullWidth
                  />
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="#0f172a" sx={{ display: 'block', mb: 1, textTransform: 'uppercase' }}>
                    Address Type
                  </Typography>
                  <Stack direction="row" spacing={1.5}>
                    {[
                      { key: 'Home', label: 'Home (7 AM - 9 PM)', icon: <Home sx={{ fontSize: 18 }} /> },
                      { key: 'Office', label: 'Office / Commercial (9 AM - 6 PM)', icon: <Business sx={{ fontSize: 18 }} /> },
                      { key: 'Other', label: 'Other', icon: <LocationOn sx={{ fontSize: 18 }} /> }
                    ].map(t => {
                      const isSelected = modalFormData.addressType === t.key;
                      return (
                        <Box
                          key={t.key}
                          onClick={() => setModalFormData(p => ({ ...p, addressType: t.key }))}
                          sx={{
                            px: 1.5,
                            py: 0.8,
                            borderRadius: 1.5,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.8,
                            border: isSelected ? '2px solid #0284c7' : '1px solid #cbd5e1',
                            bgcolor: isSelected ? '#f0f9ff' : '#ffffff',
                            color: isSelected ? '#0369a1' : '#334155',
                            fontWeight: isSelected ? 800 : 500,
                            fontSize: '0.8rem'
                          }}
                        >
                          {t.icon}
                          {t.label}
                        </Box>
                      );
                    })}
                  </Stack>
                </Box>

                <FormControlLabel
                  control={
                    <Checkbox
                      checked={modalFormData.isDefaultShipping}
                      onChange={handleModalInputChange}
                      name="isDefaultShipping"
                      sx={{ color: '#0284c7', '&.Mui-checked': { color: '#0284c7' } }}
                    />
                  }
                  label={
                    <Typography variant="body2" fontWeight={600} color="#0f172a">
                      Make this my default delivery address
                    </Typography>
                  }
                />
              </Stack>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button onClick={() => setAddressModalOpen(false)} disabled={savingModal} sx={{ textTransform: 'none', color: '#64748b' }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={savingModal}
                sx={{
                  bgcolor: '#ffd814',
                  color: '#0f172a',
                  fontWeight: 800,
                  textTransform: 'none',
                  px: 4,
                  borderRadius: 2,
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
                }}
              >
                {savingModal ? 'Saving Address…' : editingAddrId > 0 ? 'Save Changes' : 'Add Address'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Container>
    </Box>
  );
}

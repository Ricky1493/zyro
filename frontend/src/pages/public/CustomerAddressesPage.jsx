import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Paper, Button, Divider, Stack,
  Chip, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, FormControlLabel, Checkbox, RadioGroup, Radio,
  CircularProgress, Breadcrumbs, Link, Alert, IconButton
} from '@mui/material';
import {
  Add, Edit, Delete, LocationOn, Home, Business,
  CheckCircle, Close, Star, StarBorder, LocalShipping
} from '@mui/icons-material';
import { publicCommerceService } from '../../services/apiServices';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';
import toast from 'react-hot-toast';

export default function CustomerAddressesPage() {
  const navigate = useNavigate();
  const { customer, isAuthenticated, openAuthModal } = useCustomerAuth();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog State
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(0); // 0 = create, > 0 = edit
  const [formData, setFormData] = useState({
    contactPerson: '',
    mobile: '',
    alternateMobile: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: 'Gurugram',
    state: 'Haryana',
    country: 'India',
    pincode: '122015',
    addressType: 'Home',
    isDefaultShipping: false,
    isDefaultBilling: false
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    loadAddresses();
  }, [isAuthenticated]);

  const loadAddresses = async () => {
    setLoading(true);
    try {
      const res = await publicCommerceService.getMyAddresses();
      if (res.data?.success) {
        setAddresses(res.data.data || res.data.addresses || []);
      }
    } catch (err) {
      console.error('Failed to load customer addresses', err);
      toast.error('Could not load addresses.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (addr = null) => {
    setErrors({});
    if (addr) {
      setEditId(addr.addressId);
      setFormData({
        contactPerson: addr.contactPerson || '',
        mobile: addr.mobile || '',
        alternateMobile: addr.alternateMobile || '',
        addressLine1: addr.addressLine1 || '',
        addressLine2: addr.addressLine2 || '',
        landmark: addr.landmark || '',
        city: addr.city || '',
        state: addr.state || '',
        country: addr.country || 'India',
        pincode: addr.pincode || '',
        addressType: addr.addressType || 'Home',
        isDefaultShipping: Boolean(addr.isDefaultShipping),
        isDefaultBilling: Boolean(addr.isDefaultBilling)
      });
    } else {
      setEditId(0);
      setFormData({
        contactPerson: customer?.customerName || customer?.name || '',
        mobile: customer?.mobile || '',
        alternateMobile: '',
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: 'Gurugram',
        state: 'Haryana',
        country: 'India',
        pincode: localStorage.getItem('deliveryPincode') || '122015',
        addressType: 'Home',
        isDefaultShipping: addresses.length === 0, // auto default if first
        isDefaultBilling: addresses.length === 0
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const errs = {};
    if (!formData.contactPerson.trim()) errs.contactPerson = 'Full Name is required';
    if (!formData.mobile.trim()) {
      errs.mobile = 'Mobile number is required';
    } else if (!/^[0-9]{10}$/.test(formData.mobile.trim())) {
      errs.mobile = 'Mobile number must be exactly 10 digits';
    }
    if (!formData.addressLine1.trim()) errs.addressLine1 = 'Flat / House No / Building is required';
    if (!formData.city.trim()) errs.city = 'City is required';
    if (!formData.state.trim()) errs.state = 'State is required';
    if (!formData.pincode.trim()) {
      errs.pincode = 'Pincode is required';
    } else if (!/^[0-9]{6}$/.test(formData.pincode.trim())) {
      errs.pincode = 'Pincode must be 6 digits';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        ...formData,
        addressId: editId
      };

      if (editId > 0) {
        await publicCommerceService.updateMyAddress(editId, payload);
        toast.success('Address updated successfully!');
      } else {
        await publicCommerceService.saveMyAddress(payload);
        toast.success('New address added successfully!');
      }

      setModalOpen(false);
      await loadAddresses();
    } catch (err) {
      console.error('Failed to save address', err);
      toast.error(err.response?.data?.message || 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addressId) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      await publicCommerceService.deleteMyAddress(addressId);
      toast.success('Address removed.');
      loadAddresses();
    } catch (err) {
      console.error('Failed to delete address', err);
      toast.error('Could not delete address.');
    }
  };

  const handleSetDefaultShipping = async (addressId) => {
    try {
      await publicCommerceService.setDefaultShippingAddress(addressId);
      toast.success('Default delivery address updated!');
      loadAddresses();
    } catch (err) {
      console.error('Failed to set default address', err);
      toast.error('Could not update default address.');
    }
  };

  if (!isAuthenticated) {
    return (
      <Box sx={{ py: 12, bgcolor: '#eaeded', minHeight: '80vh' }}>
        <Container maxWidth="sm">
          <Paper elevation={0} sx={{ p: 5, textAlign: 'center', borderRadius: 2, border: '1px solid #d5d9d9' }}>
            <LocationOn sx={{ fontSize: 60, color: '#f59e0b', mb: 2 }} />
            <Typography variant="h5" fontWeight={800} color="#0f172a" gutterBottom>
              Your Address Book
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              Sign in to manage and edit your delivery addresses, set default shipping destinations, and enjoy 1-click checkout.
            </Typography>
            <Button
              variant="contained"
              onClick={() => openAuthModal(0)}
              sx={{
                bgcolor: '#ffd814',
                color: '#0f172a',
                fontWeight: 800,
                px: 5,
                py: 1.2,
                borderRadius: 2,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
              }}
            >
              Sign In to Your Account
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        {/* Breadcrumbs */}
        <Breadcrumbs sx={{ mb: 2 }}>
          <Link
            underline="hover"
            color="inherit"
            href="#"
            onClick={(e) => { e.preventDefault(); navigate('/'); }}
            sx={{ fontSize: '0.85rem' }}
          >
            Gabriel Store
          </Link>
          <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
            Your Account
          </Typography>
          <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 700 }}>
            Your Addresses
          </Typography>
        </Breadcrumbs>

        {/* Top Account Navigation Bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="#0f172a">
              Your Addresses
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Manage saved addresses for fast delivery across home, office, and commercial sites.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              onClick={() => navigate('/my-orders')}
              sx={{
                borderColor: '#cbd5e1',
                color: '#0f172a',
                textTransform: 'none',
                fontWeight: 700,
                borderRadius: 2,
                '&:hover': { bgcolor: '#ffffff', borderColor: '#94a3b8' }
              }}
            >
              View Orders
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenModal()}
              sx={{
                bgcolor: '#ffd814',
                color: '#0f172a',
                textTransform: 'none',
                fontWeight: 800,
                borderRadius: 2,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
              }}
            >
              Add New Address
            </Button>
          </Stack>
        </Box>

        {loading ? (
          <Box sx={{ py: 12, textAlign: 'center' }}>
            <CircularProgress sx={{ color: '#0284c7' }} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Loading your addresses…
            </Typography>
          </Box>
        ) : (
          /* Address Cards Grid */
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
              gap: 3
            }}
          >
            {/* 1. Add Address Dashed Card */}
            <Paper
              elevation={0}
              onClick={() => handleOpenModal()}
              sx={{
                minHeight: 260,
                border: '2px dashed #94a3b8',
                borderRadius: 2,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                bgcolor: '#ffffff',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: '#0284c7',
                  bgcolor: '#f0f9ff',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  bgcolor: '#e0f2fe',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0284c7',
                  mb: 1.5
                }}
              >
                <Add sx={{ fontSize: 32 }} />
              </Box>
              <Typography variant="h6" fontWeight={800} color="#0f172a">
                Add Address
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Add home, office, or site delivery location
              </Typography>
            </Paper>

            {/* 2. Saved Address Cards */}
            {addresses.map((addr) => {
              const isDefault = Boolean(addr.isDefaultShipping);
              const isOffice = addr.addressType?.toLowerCase() === 'office';

              return (
                <Paper
                  key={addr.addressId}
                  elevation={0}
                  sx={{
                    minHeight: 260,
                    borderRadius: 2,
                    border: isDefault ? '2px solid #0284c7' : '1px solid #d5d9d9',
                    bgcolor: '#ffffff',
                    p: 2.5,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    transition: 'box-shadow 0.2s',
                    '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }
                  }}
                >
                  <Box>
                    {/* Header Badges */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                      <Chip
                        icon={isOffice ? <Business sx={{ fontSize: 16 }} /> : <Home sx={{ fontSize: 16 }} />}
                        label={addr.addressType || 'Home'}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          bgcolor: isOffice ? '#e0f2fe' : '#fef3c7',
                          color: isOffice ? '#0369a1' : '#92400e'
                        }}
                      />
                      {isDefault && (
                        <Chip
                          icon={<CheckCircle sx={{ fontSize: 14 }} />}
                          label="Default Delivery"
                          size="small"
                          color="primary"
                          sx={{ fontWeight: 800, fontSize: '0.7rem' }}
                        />
                      )}
                    </Box>

                    {/* Contact Person & Address */}
                    <Typography variant="subtitle1" fontWeight={800} color="#0f172a">
                      {addr.contactPerson}
                    </Typography>

                    <Typography variant="body2" color="#334155" sx={{ mt: 0.5, lineHeight: 1.4 }}>
                      {addr.addressLine1}
                      {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                    </Typography>

                    {addr.landmark && (
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.85rem' }}>
                        Landmark: {addr.landmark}
                      </Typography>
                    )}

                    <Typography variant="body2" fontWeight={600} color="#0f172a" sx={{ mt: 0.5 }}>
                      {addr.city}, {addr.state} - {addr.pincode}
                    </Typography>

                    <Typography variant="body2" color="text.secondary">
                      {addr.country || 'India'}
                    </Typography>

                    <Typography variant="body2" color="#0f172a" sx={{ mt: 1, fontSize: '0.85rem' }}>
                      Phone number: <strong>{addr.mobile}</strong>
                      {addr.alternateMobile ? ` / ${addr.alternateMobile}` : ''}
                    </Typography>
                  </Box>

                  {/* Actions Bar */}
                  <Box sx={{ pt: 2, mt: 1, borderTop: '1px solid #f1f5f9' }}>
                    <Stack direction="row" spacing={1.5} alignItems="center">
                      <Button
                        size="small"
                        startIcon={<Edit sx={{ fontSize: 15 }} />}
                        onClick={() => handleOpenModal(addr)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 700,
                          color: '#007185',
                          p: 0,
                          minWidth: 'auto',
                          '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' }
                        }}
                      >
                        Edit
                      </Button>
                      <Typography variant="caption" color="#cbd5e1">|</Typography>
                      <Button
                        size="small"
                        startIcon={<Delete sx={{ fontSize: 15 }} />}
                        onClick={() => handleDelete(addr.addressId)}
                        sx={{
                          textTransform: 'none',
                          fontWeight: 700,
                          color: '#dc2626',
                          p: 0,
                          minWidth: 'auto',
                          '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' }
                        }}
                      >
                        Remove
                      </Button>
                      {!isDefault && (
                        <>
                          <Typography variant="caption" color="#cbd5e1">|</Typography>
                          <Button
                            size="small"
                            onClick={() => handleSetDefaultShipping(addr.addressId)}
                            sx={{
                              textTransform: 'none',
                              fontWeight: 700,
                              color: '#007185',
                              p: 0,
                              minWidth: 'auto',
                              '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' }
                            }}
                          >
                            Set as Default
                          </Button>
                        </>
                      )}
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}

        {/* ── Add / Edit Address Dialog ── */}
        <Dialog
          open={modalOpen}
          onClose={handleCloseModal}
          maxWidth="sm"
          fullWidth
          PaperProps={{ sx: { borderRadius: 2 } }}
        >
          <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
            <Box>
              <Typography variant="h6" fontWeight={800} color="#0f172a">
                {editId > 0 ? 'Edit Delivery Address' : 'Add a New Delivery Address'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Please enter full contact and delivery details
              </Typography>
            </Box>
            <IconButton onClick={handleCloseModal} size="small" disabled={saving}>
              <Close />
            </IconButton>
          </DialogTitle>

          <Divider />

          <form onSubmit={handleSave}>
            <DialogContent sx={{ py: 2.5 }}>
              <Stack spacing={2}>
                {/* Contact Name & Mobile */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                  <TextField
                    label="Full Name *"
                    name="contactPerson"
                    size="small"
                    value={formData.contactPerson}
                    onChange={handleInputChange}
                    error={Boolean(errors.contactPerson)}
                    helperText={errors.contactPerson}
                    fullWidth
                  />
                  <TextField
                    label="Mobile Number (10 digits) *"
                    name="mobile"
                    size="small"
                    value={formData.mobile}
                    onChange={handleInputChange}
                    error={Boolean(errors.mobile)}
                    helperText={errors.mobile}
                    placeholder="9876543210"
                    inputProps={{ maxLength: 10 }}
                    fullWidth
                  />
                </Box>

                {/* Flat, House No, Building */}
                <TextField
                  label="Flat, House no., Building, Company, Apartment *"
                  name="addressLine1"
                  size="small"
                  value={formData.addressLine1}
                  onChange={handleInputChange}
                  error={Boolean(errors.addressLine1)}
                  helperText={errors.addressLine1}
                  placeholder="e.g. Flat 402, Block B, Royal Palms"
                  fullWidth
                />

                {/* Area, Street, Sector */}
                <TextField
                  label="Area, Street, Sector, Village"
                  name="addressLine2"
                  size="small"
                  value={formData.addressLine2}
                  onChange={handleInputChange}
                  placeholder="e.g. Sector 54, Golf Course Road"
                  fullWidth
                />

                {/* Landmark */}
                <TextField
                  label="Landmark (Optional)"
                  name="landmark"
                  size="small"
                  value={formData.landmark}
                  onChange={handleInputChange}
                  placeholder="e.g. Near Rapid Metro Station"
                  fullWidth
                />

                {/* City, State, Pincode */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
                  <TextField
                    label="Town / City *"
                    name="city"
                    size="small"
                    value={formData.city}
                    onChange={handleInputChange}
                    error={Boolean(errors.city)}
                    helperText={errors.city}
                    fullWidth
                  />
                  <TextField
                    label="State *"
                    name="state"
                    size="small"
                    value={formData.state}
                    onChange={handleInputChange}
                    error={Boolean(errors.state)}
                    helperText={errors.state}
                    fullWidth
                  />
                  <TextField
                    label="6-digit Pincode *"
                    name="pincode"
                    size="small"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    error={Boolean(errors.pincode)}
                    helperText={errors.pincode}
                    inputProps={{ maxLength: 6 }}
                    fullWidth
                  />
                </Box>

                {/* Address Type Selection */}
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
                      const isSelected = formData.addressType === t.key;
                      return (
                        <Box
                          key={t.key}
                          onClick={() => setFormData(p => ({ ...p, addressType: t.key }))}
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
                            fontSize: '0.8rem',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {t.icon}
                          {t.label}
                        </Box>
                      );
                    })}
                  </Stack>
                </Box>

                {/* Default Checkbox */}
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.isDefaultShipping}
                      onChange={handleInputChange}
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
              <Button onClick={handleCloseModal} disabled={saving} sx={{ textTransform: 'none', color: '#64748b' }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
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
                {saving ? 'Saving Address…' : editId > 0 ? 'Save Changes' : 'Add Address'}
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </Container>
    </Box>
  );
}

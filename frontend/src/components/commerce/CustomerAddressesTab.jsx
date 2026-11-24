import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Button, Checkbox, FormControlLabel, Typography, Table, TableBody, TableCell, TableHead, TableRow, IconButton, Dialog, DialogContent, DialogActions, TextField, Grid, MenuItem, Chip, CircularProgress, alpha } from '@mui/material';
import { Add, Edit, Delete, Star, StarBorder, LocationOn } from '@mui/icons-material';
import { fetchCustomerAddresses, saveCustomerAddress, deleteCustomerAddress, setCustomerDefaultBilling, setCustomerDefaultShipping } from '../../redux/slices/commerceCustomerAddressSlice';
import { toast } from 'react-hot-toast';

export default function CustomerAddressesTab({ companyId, customerId }) {
  const dispatch = useDispatch();
  const { addresses, loading } = useSelector(state => state.commerceCustomerAddress);
  
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState(0);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    addressType: 'Home',
    contactPerson: '',
    mobile: '',
    alternateMobile: '',
    email: '',
    gstNumber: '',
    addressLine1: '',
    addressLine2: '',
    landmark: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    isDefaultBilling: false,
    isDefaultShipping: false,
    status: 'Active'
  });

  useEffect(() => {
    if (companyId && customerId) {
      dispatch(fetchCustomerAddresses({ companyId, customerId }));
    }
  }, [dispatch, companyId, customerId]);

  const handleOpen = (addr = null) => {
    setErrors({});
    if (addr) {
      setEditId(addr.addressId);
      setFormData({
        addressType: addr.addressType || 'Home',
        contactPerson: addr.contactPerson || '',
        mobile: addr.mobile || '',
        alternateMobile: addr.alternateMobile || '',
        email: addr.email || '',
        gstNumber: addr.gstNumber || '',
        addressLine1: addr.addressLine1 || '',
        addressLine2: addr.addressLine2 || '',
        landmark: addr.landmark || '',
        city: addr.city || '',
        state: addr.state || '',
        country: addr.country || 'India',
        pincode: addr.pincode || '',
        isDefaultBilling: Boolean(addr.isDefaultBilling),
        isDefaultShipping: Boolean(addr.isDefaultShipping),
        status: addr.status || 'Active'
      });
    } else {
      setEditId(0);
      setFormData({
        addressType: 'Home',
        contactPerson: '',
        mobile: '',
        alternateMobile: '',
        email: '',
        gstNumber: '',
        addressLine1: '',
        addressLine2: '',
        landmark: '',
        city: '',
        state: '',
        country: 'India',
        pincode: '',
        isDefaultBilling: false,
        isDefaultShipping: false,
        status: 'Active'
      });
    }
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const validateField = (name, value) => {
    let error = '';
    if (name === 'mobile' && value && !/^[0-9]{10}$/.test(value)) error = 'Mobile must be 10 digits';
    if (name === 'alternateMobile' && value && !/^[0-9]{10}$/.test(value)) error = 'Must be 10 digits';
    if (name === 'email' && value && !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)) error = 'Invalid email format';
    if (name === 'gstNumber' && value && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(value)) error = 'Invalid GST format';
    return error;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let val = type === 'checkbox' ? checked : value;
    if (name === 'gstNumber') val = val.toUpperCase();

    setFormData(prev => ({ ...prev, [name]: val }));
    
    if (type !== 'checkbox') {
      const error = validateField(name, val);
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.addressLine1) newErrors.addressLine1 = 'Required';
    if (!formData.city) newErrors.city = 'Required';
    if (!formData.state) newErrors.state = 'Required';
    if (!formData.pincode) newErrors.pincode = 'Required';
    
    ['mobile', 'alternateMobile', 'email', 'gstNumber'].forEach(key => {
      const err = validateField(key, formData[key]);
      if (err) newErrors[key] = err;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error('Please fix the validation errors');
      return;
    }
    try {
      await dispatch(saveCustomerAddress({ companyId, customerId, addressData: formData, addressId: editId })).unwrap();
      toast.success(editId ? 'Address updated' : 'Address added');
      handleClose();
      dispatch(fetchCustomerAddresses({ companyId, customerId }));
    } catch (err) {
      toast.error(err || 'Failed to save address');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this address?')) {
      try {
        await dispatch(deleteCustomerAddress({ companyId, customerId, addressId: id })).unwrap();
        toast.success('Address deleted');
      } catch (err) {
        toast.error(err || 'Failed to delete address');
      }
    }
  };

  const handleSetDefaultBilling = async (id) => {
    try {
      await dispatch(setCustomerDefaultBilling({ companyId, customerId, addressId: id })).unwrap();
      toast.success('Default billing updated');
    } catch (err) {
      toast.error(err || 'Failed to set default billing');
    }
  };

  const handleSetDefaultShipping = async (id) => {
    try {
      await dispatch(setCustomerDefaultShipping({ companyId, customerId, addressId: id })).unwrap();
      toast.success('Default shipping updated');
    } catch (err) {
      toast.error(err || 'Failed to set default shipping');
    }
  };

  if (loading && !addresses.length) return <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={32} /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1a1a2e' }}>Saved Addresses</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>Add New Address</Button>
      </Box>

      <Table size="small" sx={{ mb: 2 }}>
        <TableHead sx={{ bgcolor: alpha('#1a237e', 0.04) }}>
          <TableRow>
            {['Type', 'Address', 'Contact', 'GST/Tax', 'Defaults', 'Actions'].map((h) => (
              <TableCell key={h} sx={{ fontWeight: 700, py: 1.5 }}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {addresses.map((addr, idx) => (
            <TableRow key={addr.addressId} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4) }}>
              <TableCell>
                <Chip size="small" label={addr.addressType} sx={{ fontWeight: 600, fontSize: '0.75rem', bgcolor: addr.status === 'Active' ? alpha('#3949ab', 0.1) : alpha('#9e9e9e', 0.2), color: addr.status === 'Active' ? '#3949ab' : '#616161' }} />
              </TableCell>
              <TableCell>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#1a1a2e' }}>{addr.addressLine1}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {addr.addressLine2 && `${addr.addressLine2}, `}
                  {addr.city}, {addr.state} - {addr.pincode}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography variant="caption" display="block" sx={{ fontWeight: 600 }}>{addr.contactPerson || '—'}</Typography>
                <Typography variant="caption" color="text.secondary">{addr.mobile || '—'}</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>{addr.gstNumber || 'N/A'}</Typography>
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Chip 
                    size="small" 
                    icon={addr.isDefaultBilling ? <Star fontSize="small"/> : <StarBorder fontSize="small"/>} 
                    label="Billing" 
                    sx={{ fontWeight: 600, fontSize: '0.7rem', bgcolor: addr.isDefaultBilling ? alpha('#f57c00', 0.1) : 'transparent', color: addr.isDefaultBilling ? '#f57c00' : 'text.secondary', border: addr.isDefaultBilling ? 'none' : '1px solid', borderColor: 'divider' }}
                    onClick={() => handleSetDefaultBilling(addr.addressId)}
                    clickable
                  />
                  <Chip 
                    size="small" 
                    icon={addr.isDefaultShipping ? <Star fontSize="small"/> : <StarBorder fontSize="small"/>} 
                    label="Shipping" 
                    sx={{ fontWeight: 600, fontSize: '0.7rem', bgcolor: addr.isDefaultShipping ? alpha('#2e7d32', 0.1) : 'transparent', color: addr.isDefaultShipping ? '#2e7d32' : 'text.secondary', border: addr.isDefaultShipping ? 'none' : '1px solid', borderColor: 'divider' }}
                    onClick={() => handleSetDefaultShipping(addr.addressId)}
                    clickable
                  />
                </Box>
              </TableCell>
              <TableCell>
                <IconButton size="small" onClick={() => handleOpen(addr)} sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}><Edit fontSize="small" /></IconButton>
                <IconButton size="small" onClick={() => handleDelete(addr.addressId)} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
              </TableCell>
            </TableRow>
          ))}
          {addresses.length === 0 && (
            <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><LocationOn sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No addresses saved yet</Typography></TableCell></TableRow>
          )}
        </TableBody>
      </Table>

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.1)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', color: 'white', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <LocationOn />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>{editId ? 'Edit Customer Address' : 'Add New Address'}</Typography>
            <Typography variant="body2" sx={{ opacity: 0.8 }}>Provide the necessary location and contact details.</Typography>
          </Box>
        </Box>
        
        <DialogContent sx={{ p: 3.5, bgcolor: '#fafafa' }}>
          <Grid container spacing={2.5}>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" select label="Address Type" name="addressType" value={formData.addressType} onChange={handleChange} sx={{ bgcolor: 'white' }}>
                <MenuItem value="Home">Home</MenuItem>
                <MenuItem value="Office">Office</MenuItem>
                <MenuItem value="Billing">Billing</MenuItem>
                <MenuItem value="Shipping">Shipping</MenuItem>
                <MenuItem value="Warehouse">Warehouse</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="Contact Person" name="contactPerson" value={formData.contactPerson} onChange={handleChange} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="Mobile" name="mobile" value={formData.mobile} onChange={handleChange} error={!!errors.mobile} helperText={errors.mobile} sx={{ bgcolor: 'white' }} />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField fullWidth size="small" label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} error={!!errors.email} helperText={errors.email} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth size="small" label="Alternate Mobile" name="alternateMobile" value={formData.alternateMobile} onChange={handleChange} error={!!errors.alternateMobile} helperText={errors.alternateMobile} sx={{ bgcolor: 'white' }} />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField fullWidth size="small" label="Address Line 1 *" name="addressLine1" value={formData.addressLine1} onChange={handleChange} error={!!errors.addressLine1} helperText={errors.addressLine1} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth size="small" label="Address Line 2" name="addressLine2" value={formData.addressLine2} onChange={handleChange} sx={{ bgcolor: 'white' }} />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="Landmark" name="landmark" value={formData.landmark} onChange={handleChange} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="City *" name="city" value={formData.city} onChange={handleChange} error={!!errors.city} helperText={errors.city} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="Pincode *" name="pincode" value={formData.pincode} onChange={handleChange} error={!!errors.pincode} helperText={errors.pincode} sx={{ bgcolor: 'white' }} />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="State *" name="state" value={formData.state} onChange={handleChange} error={!!errors.state} helperText={errors.state} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="Country" name="country" value={formData.country} onChange={handleChange} sx={{ bgcolor: 'white' }} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth size="small" label="GST Number" name="gstNumber" value={formData.gstNumber} onChange={handleChange} error={!!errors.gstNumber} helperText={errors.gstNumber || "15 char GSTIN"} sx={{ bgcolor: 'white' }} inputProps={{ style: { textTransform: 'uppercase' } }} />
            </Grid>
            
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, pt: 1, borderTop: '1px solid', borderColor: 'divider', mt: 1 }}>
                <FormControlLabel control={<Checkbox name="isDefaultBilling" checked={formData.isDefaultBilling} onChange={handleChange} sx={{ color: '#1a237e', '&.Mui-checked': { color: '#1a237e' } }} />} label={<Typography variant="body2" fontWeight={600}>Set as Default Billing</Typography>} />
                <FormControlLabel control={<Checkbox name="isDefaultShipping" checked={formData.isDefaultShipping} onChange={handleChange} sx={{ color: '#2e7d32', '&.Mui-checked': { color: '#2e7d32' } }} />} label={<Typography variant="body2" fontWeight={600}>Set as Default Shipping</Typography>} />
                <FormControlLabel control={<Checkbox name="status" checked={formData.status === 'Active'} onChange={(e) => setFormData(prev => ({...prev, status: e.target.checked ? 'Active' : 'Inactive'}))} sx={{ color: '#0288d1', '&.Mui-checked': { color: '#0288d1' } }} />} label={<Typography variant="body2" fontWeight={600}>Address is Active</Typography>} />
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, py: 2.5, bgcolor: '#f0f4ff', borderTop: '1px solid', borderColor: 'divider' }}>
          <Button onClick={handleClose} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, px: 3, borderColor: '#3949ab', color: '#3949ab' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 4, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            {editId ? 'Update Address' : 'Save Address'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

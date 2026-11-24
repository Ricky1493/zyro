import React, { useState, useEffect } from 'react';
import { Box, Typography, TextField, Button, Paper, Grid, MenuItem, Card, CardContent, Avatar, alpha, CircularProgress } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowBack, Save, Storefront, ContactMail, LocationOn } from '@mui/icons-material';
import api from '../../services/api';
import toast from 'react-hot-toast';

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function WarehouseFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);

  const [formData, setFormData] = useState({
    warehouseCode: '',
    warehouseName: '',
    contactPerson: '',
    mobile: '',
    email: '',
    address: '',
    status: 'Active'
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (isEdit && user?.companyId) {
      setFetching(true);
      api.get(`/companies/${user.companyId}/warehouses`).then(res => {
        const warehouse = res.data.data.items.find(w => w.id === parseInt(id));
        if (warehouse) {
          setFormData({
            warehouseCode: warehouse.warehouseCode || '',
            warehouseName: warehouse.warehouseName || '',
            contactPerson: warehouse.contactPerson || '',
            mobile: warehouse.mobile || '',
            email: warehouse.email || '',
            address: warehouse.address || '',
            status: warehouse.status || 'Active'
          });
        } else {
          toast.error("Warehouse not found");
          navigate('/ca/inventory/warehouses');
        }
      }).catch(err => {
        console.error(err);
        toast.error("Failed to load warehouse data");
      }).finally(() => setFetching(false));
    }
  }, [id, user, navigate, isEdit]);

  const validateField = (name, value) => {
    let error = '';
    if (name === 'warehouseCode' && !value.trim()) error = 'Warehouse Code is required';
    if (name === 'warehouseName' && !value.trim()) error = 'Warehouse Name is required';
    if (name === 'mobile' && value && !/^[0-9]{10}$/.test(value)) error = 'Mobile must be exactly 10 digits';
    if (name === 'email' && value && !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)) error = 'Invalid email format';
    return error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach(key => {
      const err = validateField(key, formData[key]);
      if (err) newErrors[key] = err;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fix the validation errors before saving.');
      return;
    }

    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/companies/${user.companyId}/warehouses/${id}`, formData);
        toast.success("Warehouse updated successfully");
      } else {
        await api.post(`/companies/${user.companyId}/warehouses`, formData);
        toast.success("Warehouse created successfully");
      }
      navigate('/ca/inventory/warehouses');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to save warehouse");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} sx={{ color: '#1a237e' }} />
        <Typography color="text.secondary">Loading facility details…</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/inventory/warehouses')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Facilities
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              {isEdit ? 'Edit Warehouse Facility' : 'Register New Warehouse'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              {isEdit ? 'Update storage location, contact info, and status.' : 'Add a new fulfillment center or storage facility.'}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 } }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={4}>
              
              {/* Identity Section */}
              <Grid item xs={12} md={6}>
                <SectionCard title="Facility Identity" icon={<Storefront fontSize="small" />} accent="#1a237e">
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="Warehouse Code *" name="warehouseCode" value={formData.warehouseCode} onChange={handleChange} error={!!errors.warehouseCode} helperText={errors.warehouseCode} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" select label="Status" name="status" value={formData.status} onChange={handleChange}>
                        <MenuItem value="Active">Active</MenuItem>
                        <MenuItem value="Inactive">Inactive</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Facility Name *" name="warehouseName" value={formData.warehouseName} onChange={handleChange} error={!!errors.warehouseName} helperText={errors.warehouseName} />
                    </Grid>
                  </Grid>
                </SectionCard>
              </Grid>

              {/* Contact Details */}
              <Grid item xs={12} md={6}>
                <SectionCard title="Contact Information" icon={<ContactMail fontSize="small" />} accent="#0288d1">
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Manager / Contact Person" name="contactPerson" value={formData.contactPerson} onChange={handleChange} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="Mobile Number" name="mobile" value={formData.mobile} onChange={handleChange} error={!!errors.mobile} helperText={errors.mobile || "10 digit mobile"} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} error={!!errors.email} helperText={errors.email} />
                    </Grid>
                  </Grid>
                </SectionCard>
              </Grid>

              {/* Address */}
              <Grid item xs={12}>
                <SectionCard title="Physical Address" icon={<LocationOn fontSize="small" />} accent="#2e7d32">
                  <TextField fullWidth multiline rows={3} label="Full Address" name="address" placeholder="Street address, city, state, pincode..." value={formData.address} onChange={handleChange} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
                </SectionCard>
              </Grid>

              {/* Actions */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 1, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Button variant="outlined" size="large" onClick={() => navigate('/ca/inventory/warehouses')} sx={{ borderRadius: 2.5, px: 4, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                  <Button type="submit" variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Save />} disabled={loading} sx={{ borderRadius: 2.5, px: 5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                    {loading ? 'Saving...' : 'Save Warehouse'}
                  </Button>
                </Box>
              </Grid>

            </Grid>
          </form>
        </Paper>
      </Box>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Typography, Paper, Grid, TextField, Button, MenuItem, Tabs, Tab, Card, CardContent, Avatar, alpha, CircularProgress } from '@mui/material';
import { Save, ArrowBack, Person, ContactMail, Storefront, Notes, AttachMoney } from '@mui/icons-material';
import { commerceService } from '../../services/commerceServices';
import { toast } from 'react-hot-toast';
import DealerAddressesTab from '../../components/commerce/DealerAddressesTab';

function CustomTabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} id={`simple-tabpanel-${index}`} aria-labelledby={`simple-tab-${index}`} {...other}>
      {value === index && (<Box sx={{ pt: 3 }}>{children}</Box>)}
    </div>
  );
}

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function DealerFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;
  const currentCompany = companyId ? { id: companyId } : null;
  
  const [formData, setFormData] = useState({
    dealerCode: '', dealerName: '', contactPerson: '', mobile: '',
    alternateMobile: '', email: '', gstNumber: '', panNumber: '',
    paymentTerms: '', status: 'Active', remarks: ''
  });
  
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (isEdit && currentCompany?.id) loadDealer();
  }, [isEdit, companyId]);

  const loadDealer = async () => {
    try {
      setFetching(true);
      const res = await commerceService.getDealerById(currentCompany.id, id);
      const data = res.data.data.dealer;
      setFormData({
        dealerCode: data.dealerCode || '', dealerName: data.dealerName || '',
        contactPerson: data.contactPerson || '', mobile: data.mobile || '',
        alternateMobile: data.alternateMobile || '', email: data.email || '',
        gstNumber: data.gstNumber || '', panNumber: data.panNumber || '',
        paymentTerms: data.paymentTerms || '', status: data.status || 'Active', remarks: data.remarks || ''
      });
    } catch (err) {
      toast.error('Failed to load dealer details');
    } finally {
      setFetching(false);
    }
  };

  const validateField = (name, value) => {
    let error = '';
    if (name === 'dealerName' && !value.trim()) error = 'Dealer name is required';
    if (name === 'mobile') {
      if (!value.trim()) error = 'Mobile number is required';
      else if (!/^[0-9]{10}$/.test(value)) error = 'Mobile must be exactly 10 digits';
    }
    if (name === 'alternateMobile' && value && !/^[0-9]{10}$/.test(value)) error = 'Must be exactly 10 digits';
    if (name === 'email' && value && !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)) error = 'Invalid email format';
    if (name === 'panNumber' && value && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i.test(value)) error = 'Invalid PAN format (e.g., ABCDE1234F)';
    if (name === 'gstNumber' && value && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i.test(value)) error = 'Invalid GST format (e.g., 22ABCDE1234F1Z5)';
    return error;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Allow auto uppercase for PAN and GST
    let val = value;
    if (name === 'panNumber' || name === 'gstNumber') val = val.toUpperCase();

    setFormData(prev => ({ ...prev, [name]: val }));
    const error = validateField(name, val);
    setErrors(prev => ({ ...prev, [name]: error }));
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
      await commerceService.saveDealer(currentCompany.id, formData, isEdit ? id : 0);
      toast.success(isEdit ? 'Dealer updated successfully' : 'Dealer created successfully');
      navigate('/ca/commerce/dealers');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save dealer');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} sx={{ color: '#1a237e' }} />
        <Typography color="text.secondary">Loading dealer profile…</Typography>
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
          onClick={() => navigate('/ca/commerce/dealers')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Network
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              {isEdit ? `Edit Dealer Profile` : 'Register New Dealer'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              {isEdit ? 'Update details, tax identifiers, payment terms, and managing addresses.' : 'Provide the essential contact and tax details to add a new B2B distributor or dealer.'}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          {isEdit && (
            <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.9)' }}>
              <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} sx={{ px: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' } }}>
                <Tab label="General Profile" />
                <Tab label="Address Book" />
              </Tabs>
            </Box>
          )}

          <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: 'white' }}>
            <CustomTabPanel value={tabValue} index={0} sx={{ pt: 0 }}>
              <form onSubmit={handleSubmit}>
                <Grid container spacing={4}>
                  
                  {/* Identity Section */}
                  <Grid item xs={12} md={6}>
                    <SectionCard title="Business Identity" icon={<Storefront fontSize="small" />} accent="#1a237e">
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <TextField fullWidth size="small" label="Dealer / Entity Name *" name="dealerName" value={formData.dealerName} onChange={handleChange} error={!!errors.dealerName} helperText={errors.dealerName} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" label="Dealer Code (Auto-gen if empty)" name="dealerCode" value={formData.dealerCode} onChange={handleChange} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" select label="Status" name="status" value={formData.status} onChange={handleChange}>
                            <MenuItem value="Active">Active</MenuItem>
                            <MenuItem value="Inactive">Inactive</MenuItem>
                          </TextField>
                        </Grid>
                      </Grid>
                    </SectionCard>
                  </Grid>

                  {/* Contact Details */}
                  <Grid item xs={12} md={6}>
                    <SectionCard title="Contact Information" icon={<ContactMail fontSize="small" />} accent="#0288d1">
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <TextField fullWidth size="small" label="Primary Contact Person" name="contactPerson" value={formData.contactPerson} onChange={handleChange} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" label="Mobile Number *" name="mobile" value={formData.mobile} onChange={handleChange} error={!!errors.mobile} helperText={errors.mobile || "10 digit mobile"} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" label="Alternate Mobile" name="alternateMobile" value={formData.alternateMobile} onChange={handleChange} error={!!errors.alternateMobile} helperText={errors.alternateMobile} />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField fullWidth size="small" label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} error={!!errors.email} helperText={errors.email} />
                        </Grid>
                      </Grid>
                    </SectionCard>
                  </Grid>

                  {/* Tax Information */}
                  <Grid item xs={12} md={6}>
                    <SectionCard title="Tax & Compliance" icon={<Notes fontSize="small" />} accent="#f57c00">
                      <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" label="PAN Number" name="panNumber" value={formData.panNumber} onChange={handleChange} error={!!errors.panNumber} helperText={errors.panNumber || "Format: ABCDE1234F"} inputProps={{ style: { textTransform: 'uppercase' } }} />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          <TextField fullWidth size="small" label="GST Number" name="gstNumber" value={formData.gstNumber} onChange={handleChange} error={!!errors.gstNumber} helperText={errors.gstNumber || "15 char GSTIN"} inputProps={{ style: { textTransform: 'uppercase' } }} />
                        </Grid>
                      </Grid>
                    </SectionCard>
                  </Grid>

                  {/* Remarks */}
                  <Grid item xs={12} md={6}>
                    <SectionCard title="Terms & Notes" icon={<AttachMoney fontSize="small" />} accent="#2e7d32">
                      <Grid container spacing={2}>
                        <Grid item xs={12}>
                          <TextField fullWidth size="small" label="Payment Terms" name="paymentTerms" placeholder="e.g., Net 30, COD, 50% Advance" value={formData.paymentTerms} onChange={handleChange} />
                        </Grid>
                        <Grid item xs={12}>
                          <TextField fullWidth multiline rows={2} placeholder="Account notes, delivery instructions, etc." name="remarks" value={formData.remarks} onChange={handleChange} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
                        </Grid>
                      </Grid>
                    </SectionCard>
                  </Grid>

                  {/* Actions */}
                  <Grid item xs={12}>
                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 2, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                      <Button variant="outlined" size="large" onClick={() => navigate('/ca/commerce/dealers')} sx={{ borderRadius: 2.5, px: 4, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                      <Button type="submit" variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Save />} disabled={loading} sx={{ borderRadius: 2.5, px: 5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                        {loading ? 'Saving...' : 'Save Dealer'}
                      </Button>
                    </Box>
                  </Grid>

                </Grid>
              </form>
            </CustomTabPanel>

            {isEdit && (
              <CustomTabPanel value={tabValue} index={1} sx={{ pt: 0 }}>
                <DealerAddressesTab companyId={currentCompany?.id} dealerId={id} />
              </CustomTabPanel>
            )}
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box, Typography, Card, CardContent, Grid, TextField, Button,
  MenuItem, CircularProgress, Alert, Avatar, InputAdornment, Divider,
  Chip, alpha, useTheme, Accordion, AccordionSummary, AccordionDetails,
  Switch, FormControlLabel, IconButton, Stack
} from '@mui/material';
import { styled } from '@mui/material/styles';
import {
  ArrowBack, Save, CloudUpload, Business, AdminPanelSettings,
  ExpandMore, Person, Email, Phone, Badge, Lock, Visibility, VisibilityOff,
} from '@mui/icons-material';
import { companyService, companyAdminUserService } from '../../services/apiServices';
import { getImageUrl } from '../../utils/imageUtils';

const schema = yup.object({
  companyName: yup.string().required('Company name is required').max(200),
  companyCode: yup.string().required('Code is required').max(50),
  contactPerson: yup.string().required('Contact person is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  mobile: yup.string().matches(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number').required('Mobile is required'),
  themeColor: yup.string().matches(/^#[0-9A-Fa-f]{6}$/, 'Must be a valid hex color').default('#27B08B'),
  status: yup.string().oneOf(['active', 'inactive', 'suspended']),
});

const adminSchema = yup.object({
  employeeCode: yup.string().required('Employee code is required').max(50),
  firstName:    yup.string().required('First name is required').max(100),
  lastName:     yup.string().required('Last name is required').max(100),
  mobile:       yup.string().matches(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number').required('Mobile is required'),
  email:        yup.string().email('Invalid email').required('Email is required'),
  password:     yup.string()
    .required('Password is required')
    .min(8, 'Min 8 characters')
    .matches(/[A-Z]/, 'Must have one uppercase letter')
    .matches(/[0-9]/, 'Must have one number'),
  department:   yup.string().optional(),
  designation:  yup.string().optional(),
});

import { ModernTextField, FieldLabel, SectionCard } from '../../components/ModernTextField';

export default function CompanyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const isEdit = !!id;
  const [loading, setLoading]           = useState(false);
  const [fetchLoading, setFetchLoading] = useState(isEdit);
  const [error, setError]               = useState('');
  const [logoFile, setLogoFile]         = useState(null);
  const [logoPreview, setLogoPreview]   = useState('');
  const [setupAdmin, setSetupAdmin]     = useState(false);
  const [showPass, setShowPass]         = useState(false);

  const { register, handleSubmit, reset, watch, control, formState: { errors } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { status: 'active', themeColor: '#27B08B' },
  });

  const adminForm = useForm({
    resolver: yupResolver(adminSchema),
    defaultValues: { employeeCode: 'EMP001', department: 'Administration', designation: 'Company Admin' },
  });

  const themeColor = watch('themeColor');
  const companyName = watch('companyName');

  useEffect(() => {
    if (isEdit) {
      setFetchLoading(true);
      companyService.getById(id)
        .then(({ data }) => {
          const c = data.data;
          reset({
            companyName: c.companyName, companyCode: c.companyCode,
            contactPerson: c.contactPerson, email: c.email, mobile: c.mobile,
            address: c.address, themeColor: c.themeColor || '#27B08B',
            websiteUrl: c.websiteUrl, status: c.status,
          });
          if (c.logoUrl) setLogoPreview(getImageUrl(c.logoUrl));
        })
        .catch(() => setError('Failed to load company data.'))
        .finally(() => setFetchLoading(false));
    }
  }, [id, isEdit, reset]);

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (values) => {
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => { if (v !== undefined && v !== null) fd.append(k, v); });
      fd.append('id', isEdit ? id : '0');
      if (logoFile) fd.append('logo', logoFile);
      const saveRes = await companyService.save(fd);
      const newCompanyId = saveRes?.data?.data;

      // Create first company admin if toggle is on (new company only)
      if (!isEdit && setupAdmin && newCompanyId) {
        const adminValues = adminForm.getValues();
        const adminValid  = await adminForm.trigger();
        if (adminValid) {
          await companyAdminUserService.createFirstAdmin(newCompanyId, adminValues);
        }
        navigate(`/companies/${newCompanyId}`);
      } else if (!isEdit && newCompanyId) {
        navigate(`/companies/${newCompanyId}`);
      } else {
        navigate('/companies');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save company.');
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ width: '100%', maxWidth: '1400px', mx: 'auto', p: { xs: 2, md: 4 }, height: '100%' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3.5 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/companies')}
          sx={{ color: 'text.secondary', minWidth: 0, '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08), color: 'primary.main' } }}
        >
          Back
        </Button>
        <Divider orientation="vertical" flexItem sx={{ my: 0.5 }} />
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, fontSize: '36px', lineHeight: 1.2 }}>
            {isEdit ? 'Edit Company' : 'Add New Company'}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            {isEdit ? 'Update tenant company information' : 'Register a new tenant company on the platform'}
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>

          {/* Left: Logo + Identity Preview */}
          <Box sx={{ width: '260px', flexShrink: 0, display: { xs: 'none', md: 'block' } }}>
            <Card sx={{ position: { sm: 'sticky' }, top: 80, borderRadius: '18px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                {/* Company Avatar */}
                <Box sx={{ position: 'relative', display: 'inline-block', mb: 3 }}>
                  <Avatar
                    src={logoPreview || undefined}
                    sx={{
                      width: 100, height: 100,
                      bgcolor: themeColor || '#27B08B',
                      fontSize: '2.5rem', fontWeight: 800,
                      border: `4px solid ${themeColor || '#27B08B'}`,
                      boxShadow: `0 8px 24px ${alpha(themeColor || '#27B08B', 0.4)}`,
                      mx: 'auto',
                    }}
                  >
                    {companyName?.[0] ?? <Business fontSize="large" />}
                  </Avatar>
                </Box>

                <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1.2, mb: 0.5 }} noWrap>
                  {companyName || 'Company Name'}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1, mb: 2 }}>
                  <Chip
                    label={watch('status') || 'active'}
                    size="small"
                    color={watch('status') === 'active' ? 'success' : watch('status') === 'suspended' ? 'error' : 'warning'}
                    sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}
                  />
                </Box>

                <Divider sx={{ my: 3 }} />
                
                {/* Logo Upload */}
                <Button
                  component="label"
                  variant="outlined"
                  startIcon={<CloudUpload />}
                  fullWidth
                  sx={{ py: 1, borderRadius: 1, fontWeight: 600 }}
                >
                  Upload Logo
                  <input id="logo-upload" type="file" hidden accept="image/*" onChange={handleLogoChange} />
                </Button>
                <Typography variant="caption" sx={{ display: 'block', color: 'text.disabled', mt: 1 }}>
                  PNG, JPG, SVG — max 2MB
                </Typography>

                {/* Color preview */}
                <Divider sx={{ my: 3 }} />
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, bgcolor: alpha(themeColor || '#27B08B', 0.05), borderRadius: 1, border: `1px solid ${alpha(themeColor || '#27B08B', 0.2)}` }}>
                  <Box sx={{
                    width: 36, height: 36, borderRadius: '8px',
                    bgcolor: themeColor || '#27B08B',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                    flexShrink: 0,
                  }} />
                  <Box sx={{ textAlign: 'left' }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, display: 'block' }}>
                      Brand Color
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.primary', fontWeight: 800 }}>
                      {themeColor || '#27B08B'}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>

          {/* Right: Form Fields */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack spacing={0} sx={{ flexGrow: 1 }}>
                
                {/* Company Identity */}
                <SectionCard title="Company Identity" subtitle="Basic identification and branding info">
                  <Grid container spacing={2.5}>
                    <Grid item xs={12} md={6}>
                      <FieldLabel required>Company Name</FieldLabel>
                      <ModernTextField id="co-name" placeholder="e.g. Gabriel India Ltd" fullWidth
                        {...register('companyName')} error={!!errors.companyName} helperText={errors.companyName?.message} />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FieldLabel required>Company Code</FieldLabel>
                      <ModernTextField id="co-code" placeholder="e.g. GAB001" fullWidth
                        {...register('companyCode')} error={!!errors.companyCode} helperText={errors.companyCode?.message} />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FieldLabel>Website URL</FieldLabel>
                      <ModernTextField id="co-website" placeholder="https://www.company.com" fullWidth {...register('websiteUrl')} />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <FieldLabel>Theme Color</FieldLabel>
                      <ModernTextField
                        id="co-color"
                        fullWidth
                        placeholder="#27B08B"
                        {...register('themeColor')}
                        error={!!errors.themeColor}
                        helperText={errors.themeColor?.message}
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start">
                                <Box sx={{ position: 'relative', width: 24, height: 24, borderRadius: '4px', border: '1px solid rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                                  <input
                                    type="color"
                                    value={themeColor || '#27B08B'}
                                    {...register('themeColor')}
                                    style={{ position: 'absolute', top: -10, left: -10, width: 50, height: 50, cursor: 'pointer', border: 'none', padding: 0 }}
                                  />
                                </Box>
                              </InputAdornment>
                            ),
                          }
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <FieldLabel required>Status</FieldLabel>
                      <ModernTextField id="co-status" select fullWidth {...register('status')} defaultValue="active">
                        <MenuItem value="active">Active</MenuItem>
                        <MenuItem value="inactive">Inactive</MenuItem>
                        <MenuItem value="suspended">Suspended</MenuItem>
                      </ModernTextField>
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* Contact Information */}
                <SectionCard title="Contact Information" subtitle="Primary point of contact for this company">
                  <Grid container spacing={2.5}>
                    <Grid item xs={12} md={6}>
                      <FieldLabel required>Contact Person</FieldLabel>
                      <ModernTextField id="co-contact" placeholder="Full name" fullWidth
                        {...register('contactPerson')} error={!!errors.contactPerson} helperText={errors.contactPerson?.message} />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FieldLabel required>Mobile Number</FieldLabel>
                      <ModernTextField id="co-mobile" placeholder="+91 98765 43210" fullWidth
                        {...register('mobile')} error={!!errors.mobile} helperText={errors.mobile?.message} />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FieldLabel required>Email Address</FieldLabel>
                      <ModernTextField id="co-email" type="email" placeholder="contact@company.com" fullWidth
                        {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <FieldLabel>Address</FieldLabel>
                      <ModernTextField id="co-address" placeholder="Office address" fullWidth {...register('address')} />
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* ── First Company Admin (Create only) ──────────────── */}
                {!isEdit && (
                  <SectionCard title="First Company Admin Setup" subtitle="Optional — can also be set up later from Company Detail page">
                    <Accordion
                      expanded={setupAdmin}
                      onChange={(_, exp) => setSetupAdmin(exp)}
                      disableGutters
                      sx={{
                        boxShadow: 'none',
                        border: `1px solid ${setupAdmin ? alpha(theme.palette.primary.main, 0.35) : theme.palette.divider}`,
                        borderRadius: '12px !important',
                        '&:before': { display: 'none' },
                        transition: 'border-color 0.2s',
                      }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMore />}
                        sx={{
                          px: 3, py: 1.5, borderRadius: 1,
                          background: setupAdmin
                            ? `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.07)}, ${alpha(theme.palette.info.main, 0.05)})`
                            : 'transparent',
                        }}
                      >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Box sx={{
                            width: 38, height: 38, borderRadius: '10px',
                            bgcolor: setupAdmin ? alpha(theme.palette.primary.main, 0.12) : alpha(theme.palette.text.secondary, 0.08),
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <AdminPanelSettings sx={{ color: setupAdmin ? 'primary.main' : 'text.secondary', fontSize: 20 }} />
                          </Box>
                          <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                              Create Admin User
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                              {setupAdmin ? 'Fill admin details below' : 'Enable to add first admin'}
                            </Typography>
                          </Box>
                          <FormControlLabel
                            sx={{ ml: 'auto', mr: 1 }}
                            control={
                              <Switch
                                id="setup-admin-toggle"
                                checked={setupAdmin}
                                onChange={(e) => setSetupAdmin(e.target.checked)}
                                color="primary"
                              />
                            }
                            label={<Typography variant="caption" sx={{ fontWeight: 700, color: setupAdmin ? 'primary.main' : 'text.secondary' }}>{setupAdmin ? 'Enabled' : 'Skipped'}</Typography>}
                          />
                        </Box>
                      </AccordionSummary>

                      <AccordionDetails sx={{ px: 3, pb: 3 }}>
                        <Divider sx={{ mb: 2.5 }} />
                        <Stack spacing={3}>
                          {/* ── Personal Information ── */}
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'primary.main' }}>
                              <Person sx={{ color: 'primary.main', fontSize: 18 }} />
                              <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
                                Personal Information
                              </Typography>
                            </Box>
                            <Grid container spacing={2.5}>
                          <Grid item xs={12} sm={6} md={3}>
                            <FieldLabel required>Employee Code</FieldLabel>
                            <ModernTextField id="admin-code" fullWidth placeholder="EMP001"
                              {...adminForm.register('employeeCode')}
                              error={!!adminForm.formState.errors.employeeCode}
                              helperText={adminForm.formState.errors.employeeCode?.message}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Badge sx={{ fontSize: 17, color: 'text.disabled' }} /></InputAdornment> } }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6} md={4}>
                            <FieldLabel required>First Name</FieldLabel>
                            <ModernTextField id="admin-fname" fullWidth placeholder="John"
                              {...adminForm.register('firstName')}
                              error={!!adminForm.formState.errors.firstName}
                              helperText={adminForm.formState.errors.firstName?.message}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 17, color: 'text.disabled' }} /></InputAdornment> } }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6} md={5}>
                            <FieldLabel required>Last Name</FieldLabel>
                            <ModernTextField id="admin-lname" fullWidth placeholder="Doe"
                              {...adminForm.register('lastName')}
                              error={!!adminForm.formState.errors.lastName}
                              helperText={adminForm.formState.errors.lastName?.message}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <FieldLabel required>Mobile</FieldLabel>
                            <ModernTextField id="admin-mobile" fullWidth placeholder="+91 98765 43210"
                              {...adminForm.register('mobile')}
                              error={!!adminForm.formState.errors.mobile}
                              helperText={adminForm.formState.errors.mobile?.message}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Phone sx={{ fontSize: 17, color: 'text.disabled' }} /></InputAdornment> } }}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <FieldLabel required>Email Address</FieldLabel>
                            <ModernTextField id="admin-email" type="email" fullWidth placeholder="admin@company.com"
                              {...adminForm.register('email')}
                              error={!!adminForm.formState.errors.email}
                              helperText={adminForm.formState.errors.email?.message}
                              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 17, color: 'text.disabled' }} /></InputAdornment> } }}
                            />
                          </Grid>
                            </Grid>
                          </Box>

                          {/* ── Work & Login ── */}
                          <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'primary.main' }}>
                              <Work sx={{ color: 'primary.main', fontSize: 18 }} />
                              <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
                                Work &amp; Login
                              </Typography>
                            </Box>
                            <Grid container spacing={2.5}>
                              <Grid item xs={12} sm={4}>
                                <FieldLabel>Department</FieldLabel>
                                <ModernTextField id="admin-dept" fullWidth placeholder="Administration" {...adminForm.register('department')} />
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <FieldLabel>Designation</FieldLabel>
                                <ModernTextField id="admin-desig" fullWidth placeholder="Company Admin" {...adminForm.register('designation')} />
                              </Grid>
                              <Grid item xs={12} sm={4}>
                                <FieldLabel required>Password</FieldLabel>
                                <ModernTextField
                                  id="admin-pass"
                                  type={showPass ? 'text' : 'password'}
                                  fullWidth placeholder="Min 8, 1 uppercase, 1 number"
                                  {...adminForm.register('password')}
                                  error={!!adminForm.formState.errors.password}
                                  helperText={adminForm.formState.errors.password?.message}
                                  slotProps={{
                                    input: {
                                      startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 17, color: 'text.disabled' }} /></InputAdornment>,
                                      endAdornment: (
                                        <InputAdornment position="end">
                                          <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                                            {showPass ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                                          </IconButton>
                                        </InputAdornment>
                                      ),
                                    }
                                  }}
                                />
                              </Grid>
                            </Grid>
                          </Box>
                        </Stack>
                      </AccordionDetails>
                    </Accordion>
                  </SectionCard>
                )}
              </Stack>
              
              {/* Action Buttons */}
              <Box sx={{ p: 3, bgcolor: 'background.paper', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                <Button onClick={() => navigate('/companies')} sx={{ color: 'text.secondary', px: 4, fontWeight: 600 }}>
                  Cancel
                </Button>
                <Button
                  id="co-save"
                  type="submit"
                  variant="contained"
                  startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save />}
                  disabled={loading}
                  sx={{ minWidth: 200, py: 1.25, borderRadius: '4px', fontWeight: 700, fontSize: '1rem', boxShadow: '0 8px 16px rgba(39,176,139,0.2)' }}
                >
                  {loading ? 'Saving...' : isEdit ? 'Update Company' : 'Create Company'}
                </Button>
              </Box>
            </Box>
          </Box>
      </form>
    </Box>
  );
}

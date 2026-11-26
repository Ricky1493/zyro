import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import {
  Box, Typography, Grid, Card, CardContent, Chip, Button,
  Avatar, CircularProgress, Tabs, Tab, Divider,
  Alert, InputAdornment, IconButton, alpha, useTheme,
  Tooltip, Stack,
} from '@mui/material';
import { ModernTextField } from '../../components/ModernTextField';
import {
  ArrowBack, Edit, AdminPanelSettings, CheckCircle,
  Visibility, VisibilityOff, PersonAdd, Person,
  Email, Phone, Badge, Work, Lock, Save,
} from '@mui/icons-material';
import { companyService, moduleService, subscriptionService, companyAdminUserService } from '../../services/apiServices';
import { getImageUrl } from '../../utils/imageUtils';
import CompanyEmailSettingsForm from './CompanyEmailSettingsForm';

/* ─── Validation Schema ─────────────────────────────────────── */
const adminSchema = yup.object({
  employeeCode: yup.string().required('Employee code is required').max(50),
  firstName:    yup.string().required('First name is required').max(100),
  lastName:     yup.string().required('Last name is required').max(100),
  mobile:       yup.string().matches(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number').required('Mobile is required'),
  email:        yup.string().email('Invalid email').required('Email is required'),
  password:     yup.string()
    .required('Password is required')
    .min(8, 'Minimum 8 characters')
    .matches(/[A-Z]/, 'Must contain at least one uppercase letter')
    .matches(/[0-9]/, 'Must contain at least one number'),
  department:   yup.string().optional(),
  designation:  yup.string().optional(),
});

const editAdminSchema = yup.object({
  employeeCode: yup.string().required('Employee code is required').max(50),
  firstName:    yup.string().required('First name is required').max(100),
  lastName:     yup.string().required('Last name is required').max(100),
  mobile:       yup.string().matches(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number').required('Mobile is required'),
  email:        yup.string().email('Invalid email').required('Email is required'),
  password:     yup.string()
    .test('empty-or-valid', 'Invalid password format', function(value) {
      if (!value) return true; // Optional
      if (value.length < 8) return this.createError({ message: 'Minimum 8 characters' });
      if (!/[A-Z]/.test(value)) return this.createError({ message: 'Must contain at least one uppercase letter' });
      if (!/[0-9]/.test(value)) return this.createError({ message: 'Must contain at least one number' });
      return true;
    }),
  department:   yup.string().optional(),
  designation:  yup.string().optional(),
});

/* ─── Reusable components ───────────────────────────────────── */
const DetailRow = ({ label, value }) => (
  <Box sx={{ display: 'flex', py: 1.5, borderBottom: '1px solid rgba(0,0,0,0.06)' }}>
    <Typography variant="body2" sx={{ color: 'text.secondary', width: 160, flexShrink: 0, fontWeight: 500 }}>
      {label}
    </Typography>
    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>{value || '—'}</Typography>
  </Box>
);

const FieldLabel = ({ children, required }) => (
  <Typography variant="caption" sx={{
    fontWeight: 700, color: 'text.secondary', mb: 0.5, display: 'block',
    textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.07em',
  }}>
    {children}
    {required && <Box component="span" sx={{ color: 'error.main', ml: 0.3 }}>*</Box>}
  </Typography>
);

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

/* ─── Admin User Info Card ──────────────────────────────────── */
function AdminUserCard({ user, onSetup, onEdit, theme }) {
  return (
    <Box sx={{
      p: 3, borderRadius: 1, border: `1px solid ${alpha(theme.palette.success.main, 0.25)}`,
      background: `linear-gradient(135deg, ${alpha(theme.palette.success.main, 0.04)}, ${alpha(theme.palette.primary.main, 0.04)})`,
    }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2.5 }}>
        <Avatar sx={{
          width: 56, height: 56, bgcolor: 'success.main',
          fontSize: '1.4rem', fontWeight: 800,
          boxShadow: `0 4px 14px ${alpha(theme.palette.success.main, 0.35)}`,
        }}>
          {user.firstName?.[0]}{user.lastName?.[0]}
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
            {user.firstName} {user.lastName}
          </Typography>
          <Chip
            icon={<AdminPanelSettings sx={{ fontSize: 13 }} />}
            label={user.roleName || 'Company Admin'}
            size="small"
            color="success"
            sx={{ fontWeight: 700, fontSize: '0.68rem', mt: 0.4 }}
          />
        </Box>
        <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Edit sx={{ fontSize: 16 }} />}
            onClick={onEdit}
            sx={{ fontWeight: 700, borderRadius: 1.5, py: 0.2, px: 1.5 }}
          >
            Edit
          </Button>
          <Chip
            icon={<CheckCircle sx={{ fontSize: 13 }} />}
            label={user.isActive ? 'Active' : 'Inactive'}
            size="small"
            color={user.isActive ? 'success' : 'default'}
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Box>
      </Box>

      <Grid container spacing={1.5}>
        {[
          { icon: <Badge sx={{ fontSize: 15 }} />, label: 'Employee Code', value: user.employeeCode },
          { icon: <Email sx={{ fontSize: 15 }} />,  label: 'Email',         value: user.email },
          { icon: <Phone sx={{ fontSize: 15 }} />,  label: 'Mobile',        value: user.mobile },
          { icon: <Work sx={{ fontSize: 15 }} />,   label: 'Department',    value: user.department },
          { icon: <Work sx={{ fontSize: 15 }} />,   label: 'Designation',   value: user.designation },
          { icon: <Person sx={{ fontSize: 15 }} />, label: 'Last Login',    value: user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Never' },
        ].map(({ icon, label, value }) => (
          <Grid key={label} item xs={12} sm={6}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <Box sx={{ color: 'text.disabled', mt: 0.1 }}>{icon}</Box>
              <Box>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontWeight: 600 }}>{label}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>{value || '—'}</Typography>
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Divider sx={{ my: 2.5 }} />
      <Typography variant="caption" sx={{ color: 'text.disabled' }}>
        Created: {new Date(user.createdAt).toLocaleString()}
      </Typography>
    </Box>
  );
}

/* ─── Create Admin Form ─────────────────────────────────────── */
function CreateAdminForm({ companyId, onSuccess }) {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(adminSchema),
    defaultValues: { employeeCode: 'EMP001', department: 'Administration', designation: 'Company Admin' },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    setError('');
    try {
      await companyAdminUserService.createFirstAdmin(companyId, values);
      reset();
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create company admin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Header Banner */}
      <Box sx={{
        p: 2.5, mb: 3, borderRadius: 1,
        background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.08)}, ${alpha(theme.palette.info.main, 0.06)})`,
        border: `1px solid ${alpha(theme.palette.primary.main, 0.15)}`,
        display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <AdminPanelSettings sx={{ color: 'primary.main', fontSize: 32 }} />
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main' }}>
            Create First Company Admin
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            This user will have full admin access to manage the company portal. Default roles and permissions will be auto-seeded.
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: 1 }}>{error}</Alert>}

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
          <ModernTextField
            id="admin-emp-code" fullWidth placeholder="EMP001"
            {...register('employeeCode')}
            error={!!errors.employeeCode}
            helperText={errors.employeeCode?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Badge sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <FieldLabel required>First Name</FieldLabel>
          <ModernTextField
            id="admin-first-name" fullWidth placeholder="John"
            {...register('firstName')}
            error={!!errors.firstName}
            helperText={errors.firstName?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={5}>
          <FieldLabel required>Last Name</FieldLabel>
          <ModernTextField
            id="admin-last-name" fullWidth placeholder="Doe"
            {...register('lastName')}
            error={!!errors.lastName}
            helperText={errors.lastName?.message}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel required>Mobile Number</FieldLabel>
          <ModernTextField
            id="admin-mobile" fullWidth placeholder="+91 98765 43210"
            {...register('mobile')}
            error={!!errors.mobile}
            helperText={errors.mobile?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Phone sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel required>Email Address</FieldLabel>
          <ModernTextField
            id="admin-email" type="email" fullWidth placeholder="admin@company.com"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

          </Grid>
        </Box>

        {/* ── Work Information ── */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'primary.main' }}>
            <Work sx={{ color: 'primary.main', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
              Work Information
            </Typography>
          </Box>
          <Grid container spacing={2.5}>

        <Grid item xs={12} sm={6}>
          <FieldLabel>Department</FieldLabel>
          <ModernTextField id="admin-dept" fullWidth placeholder="Administration" {...register('department')} />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel>Designation</FieldLabel>
          <ModernTextField id="admin-desig" fullWidth placeholder="Company Admin" {...register('designation')} />
        </Grid>

          </Grid>
        </Box>

        {/* ── Login Credentials ── */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'primary.main' }}>
            <Lock sx={{ color: 'primary.main', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
              Login Credentials
            </Typography>
          </Box>
          <Grid container spacing={2.5}>

        <Grid item xs={12} sm={6}>
          <FieldLabel required>Password</FieldLabel>
          <ModernTextField
            id="admin-password"
            type={showPass ? 'text' : 'password'}
            fullWidth
            placeholder="Min 8 chars, 1 uppercase, 1 number"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                      {showPass ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6} sx={{ display: 'flex', alignItems: 'flex-end' }}>
          <Box sx={{
            p: 2, borderRadius: 1, bgcolor: alpha(theme.palette.warning.main, 0.07),
            border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`, width: '100%',
          }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 0.5 }}>
              Password Requirements
            </Typography>
            {['Minimum 8 characters', 'At least one uppercase letter', 'At least one number'].map(r => (
              <Typography key={r} variant="caption" sx={{ display: 'block', color: 'text.disabled' }}>
                • {r}
              </Typography>
            ))}
          </Box>
        </Grid>

          </Grid>
        </Box>

        {/* ── Submit ── */}
        <Box>
          <Divider sx={{ mb: 2.5 }} />
          <Stack direction="row" justifyContent="flex-end">
            <Button
              id="create-admin-btn"
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <PersonAdd />}
              sx={{
                px: 5, py: 1.25, borderRadius: 1, fontWeight: 700, fontSize: '0.95rem',
                boxShadow: `0 8px 20px ${alpha(theme.palette.primary.main, 0.3)}`,
              }}
            >
              {loading ? 'Creating Admin...' : 'Create Company Admin'}
            </Button>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}

/* ─── Edit Admin Form ─────────────────────────────────────── */
function EditAdminForm({ companyId, user, onSuccess, onCancel }) {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: yupResolver(editAdminSchema),
    defaultValues: { 
      employeeCode: user.employeeCode, 
      firstName: user.firstName, 
      lastName: user.lastName, 
      mobile: user.mobile, 
      email: user.email, 
      department: user.department || '', 
      designation: user.designation || '',
      password: ''
    },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    setError('');
    try {
      await companyAdminUserService.updateAdmin(companyId, user.id, values);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update company admin.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Header Banner */}
      <Box sx={{
        p: 2.5, mb: 3, borderRadius: 1,
        background: `linear-gradient(135deg, ${alpha(theme.palette.warning.main, 0.08)}, ${alpha(theme.palette.warning.main, 0.04)})`,
        border: `1px solid ${alpha(theme.palette.warning.main, 0.15)}`,
        display: 'flex', alignItems: 'center', gap: 2,
      }}>
        <AdminPanelSettings sx={{ color: 'warning.main', fontSize: 32 }} />
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'warning.main' }}>
            Edit Company Admin
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Update the existing company admin details. Leave the password blank to keep the current password.
          </Typography>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2.5, borderRadius: 1 }}>{error}</Alert>}

      <Stack spacing={3}>
        {/* ── Personal Information ── */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'warning.main' }}>
            <Person sx={{ color: 'warning.main', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
              Personal Information
            </Typography>
          </Box>
          <Grid container spacing={2.5}>

        <Grid item xs={12} sm={6} md={3}>
          <FieldLabel required>Employee Code</FieldLabel>
          <ModernTextField
            id="edit-admin-emp-code" fullWidth
            {...register('employeeCode')}
            error={!!errors.employeeCode}
            helperText={errors.employeeCode?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Badge sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={4}>
          <FieldLabel required>First Name</FieldLabel>
          <ModernTextField
            id="edit-admin-first-name" fullWidth
            {...register('firstName')}
            error={!!errors.firstName}
            helperText={errors.firstName?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={5}>
          <FieldLabel required>Last Name</FieldLabel>
          <ModernTextField
            id="edit-admin-last-name" fullWidth
            {...register('lastName')}
            error={!!errors.lastName}
            helperText={errors.lastName?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

          </Grid>
        </Box>

        {/* ── Contact & Role ── */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'warning.main' }}>
            <Email sx={{ color: 'warning.main', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
              Contact & Role
            </Typography>
          </Box>
          <Grid container spacing={2.5}>

        <Grid item xs={12} sm={6}>
          <FieldLabel required>Email Address</FieldLabel>
          <ModernTextField
            id="edit-admin-email" fullWidth type="email"
            {...register('email')}
            error={!!errors.email}
            helperText={errors.email?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel required>Mobile Number</FieldLabel>
          <ModernTextField
            id="edit-admin-mobile" fullWidth
            {...register('mobile')}
            error={!!errors.mobile}
            helperText={errors.mobile?.message}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Phone sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel>Department</FieldLabel>
          <ModernTextField
            id="edit-admin-dept" fullWidth
            {...register('department')}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Work sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <FieldLabel>Designation</FieldLabel>
          <ModernTextField
            id="edit-admin-desig" fullWidth
            {...register('designation')}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><Work sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> } }}
          />
        </Grid>

          </Grid>
        </Box>

        {/* ── Security ── */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2, pb: 1.5, borderBottom: '2px solid', borderColor: 'warning.main' }}>
            <Lock sx={{ color: 'warning.main', fontSize: 18 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 800, fontSize: '0.9rem', color: 'text.primary' }}>
              Security
            </Typography>
          </Box>
          <Grid container spacing={2.5}>

        <Grid item xs={12} sm={6}>
          <FieldLabel>New Password (Optional)</FieldLabel>
          <ModernTextField
            id="edit-admin-password" fullWidth
            type={showPass ? 'text' : 'password'}
            placeholder="Leave blank to keep current"
            {...register('password')}
            error={!!errors.password}
            helperText={errors.password?.message}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(!showPass)} edge="end" size="small">
                      {showPass ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }
            }}
          />
        </Grid>

        <Grid item xs={12} sm={6} sx={{ display: 'flex', alignItems: 'flex-end' }}>
          <Box sx={{
            p: 2, borderRadius: 1, bgcolor: alpha(theme.palette.warning.main, 0.07),
            border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`, width: '100%',
          }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 0.5 }}>
              Password Requirements
            </Typography>
            {['Minimum 8 characters', 'At least one uppercase letter', 'At least one number'].map(r => (
              <Typography key={r} variant="caption" sx={{ display: 'block', color: 'text.disabled' }}>
                • {r}
              </Typography>
            ))}
          </Box>
        </Grid>

          </Grid>
        </Box>

        {/* ── Submit ── */}
        <Box>
          <Divider sx={{ mb: 2.5 }} />
          <Stack direction="row" justifyContent="flex-end" spacing={2}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={onCancel}
              disabled={loading}
              sx={{ px: 4, py: 1.25, borderRadius: 1, fontWeight: 700 }}
            >
              Cancel
            </Button>
            <Button
              id="update-admin-btn"
              type="submit"
              variant="contained"
              color="warning"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <Save />}
              sx={{
                px: 5, py: 1.25, borderRadius: 1, fontWeight: 700, fontSize: '0.95rem',
                boxShadow: `0 8px 20px ${alpha(theme.palette.warning.main, 0.3)}`,
              }}
            >
              {loading ? 'Updating...' : 'Save Changes'}
            </Button>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}

/* ─── Main Page ─────────────────────────────────────────────── */
export default function CompanyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();

  const [company, setCompany]           = useState(null);
  const [modules, setModules]           = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [adminUser, setAdminUser]       = useState(null);
  const [adminStatus, setAdminStatus]   = useState(null);
  const [loading, setLoading]           = useState(true);
  const [tab, setTab]                   = useState(0);
  const [isEditingAdmin, setIsEditingAdmin] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.allSettled([
      companyService.getById(id),
      moduleService.get(id),
      subscriptionService.get(id),
      companyAdminUserService.getStatus(id),
      companyAdminUserService.getAdminUser(id),
    ])
      .then(([cRes, mRes, sRes, statusRes, adminRes]) => {
        if (cRes.status === 'fulfilled') setCompany(cRes.value.data.data);
        if (mRes.status === 'fulfilled') setModules(mRes.value.data.data);
        if (sRes.status === 'fulfilled') setSubscription(sRes.value.data.data);
        if (statusRes.status === 'fulfilled') setAdminStatus(statusRes.value.data.data);
        if (adminRes.status === 'fulfilled') setAdminUser(adminRes.value.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, [id]);

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
      <CircularProgress size={40} />
    </Box>
  );

  const statusColor = { active: 'success', inactive: 'warning', suspended: 'error' };
  const hasAdmin    = adminStatus?.hasAdmin;

  return (
    <Box sx={{ width: '100%' }}>
      {/* ── Header ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Tooltip title="Back to Companies">
            <IconButton
              onClick={() => navigate('/companies')}
              sx={{ bgcolor: alpha(theme.palette.primary.main, 0.08), '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.15) } }}
            >
              <ArrowBack />
            </IconButton>
          </Tooltip>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
              {company?.companyName}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'monospace', fontWeight: 600 }}>
                {company?.companyCode}
              </Typography>
              <Chip label={company?.status} size="small" color={statusColor[company?.status]} sx={{ fontWeight: 700 }} />
              {hasAdmin && (
                <Chip
                  icon={<AdminPanelSettings sx={{ fontSize: 13 }} />}
                  label="Admin Setup"
                  size="small"
                  color="success"
                  variant="outlined"
                  sx={{ fontWeight: 700 }}
                />
              )}
            </Box>
          </Box>
        </Box>
        <Button
          variant="outlined"
          startIcon={<Edit />}
          onClick={() => navigate(`/companies/${id}/edit`)}
          sx={{ borderRadius: 1, fontWeight: 700 }}
        >
          Edit Company
        </Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
        {/* ── Left: Profile Card ── */}
        <Box sx={{ width: '240px', flexShrink: 0 }}>
          <Card sx={{ borderRadius: '18px', overflow: 'visible', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
            <CardContent sx={{ p: 3, textAlign: 'center' }}>
              <Avatar
                src={getImageUrl(company?.logoUrl)}
                sx={{
                  width: 88, height: 88, mx: 'auto', mb: 2,
                  bgcolor: company?.themeColor || '#27B08B',
                  fontSize: '3rem', fontWeight: 900,
                  border: `4px solid ${alpha(company?.themeColor || '#27B08B', 0.3)}`,
                  boxShadow: `0 8px 24px ${alpha(company?.themeColor || '#27B08B', 0.3)}`,
                }}
              >
                {company?.companyName?.[0]}
              </Avatar>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>{company?.companyName}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'monospace', mb: 2 }}>
                {company?.companyCode}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
                {modules?.crmEnabled      && <Chip label="CRM"      size="small" color="primary" sx={{ fontWeight: 700 }} />}
                {modules?.commerceEnabled && <Chip label="Commerce" size="small" color="secondary" sx={{ fontWeight: 700 }} />}
              </Box>
            </CardContent>
          </Card>

          {/* Admin Quick Info */}
          {hasAdmin && adminUser && (
            <Card sx={{ mt: 2, borderRadius: '16px', border: `1px solid ${alpha(theme.palette.success.main, 0.2)}`, boxShadow: 'none' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.main', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 1.5 }}>
                  Company Admin
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Avatar sx={{ width: 36, height: 36, bgcolor: 'success.main', fontSize: '0.85rem', fontWeight: 800 }}>
                    {adminUser.firstName?.[0]}{adminUser.lastName?.[0]}
                  </Avatar>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{adminUser.firstName} {adminUser.lastName}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>{adminUser.email}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Subscription Card */}
          {subscription && (
            <Card sx={{ mt: 2, borderRadius: '16px', border: '1px solid rgba(0,0,0,0.04)', boxShadow: 'none' }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', textTransform: 'uppercase', letterSpacing: '0.08em', display: 'block', mb: 1.5 }}>
                  Active Subscription
                </Typography>
                <DetailRow label="Plan"     value={subscription.planName} />
                <DetailRow label="Type"     value={subscription.planType?.toUpperCase()} />
                <DetailRow label="Billing"  value={subscription.billingCycle} />
                <DetailRow label="Expires"  value={new Date(subscription.endDate).toLocaleDateString()} />
                <DetailRow label="Users"    value={`${subscription.userLimit} users`} />
                <DetailRow label="Storage"  value={`${subscription.storageLimitGb} GB`} />
              </CardContent>
            </Card>
          )}
        </Box>

        {/* ── Right: Tabbed Details ── */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Card sx={{ borderRadius: '18px', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              sx={{
                px: 3, borderBottom: `1px solid ${theme.palette.divider}`,
                '& .MuiTab-root': { 
                  fontWeight: 700, 
                  fontSize: '0.9rem', 
                  textTransform: 'none', 
                  minHeight: 52,
                  color: 'text.secondary',
                  transition: '0.2s',
                  '&:hover': { color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.04) },
                  '&.Mui-selected': { color: 'primary.main' }
                },
                '& .MuiTabs-indicator': {
                  height: 3,
                  borderTopLeftRadius: 3,
                  borderTopRightRadius: 3,
                }
              }}
            >
              <Tab label="Company Details" />
              <Tab label="Contact" />
              <Tab
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                    <AdminPanelSettings sx={{ fontSize: 17 }} />
                    Company Admin
                    {hasAdmin
                      ? <Chip label="✓" size="small" color="success" sx={{ height: 18, fontSize: '0.6rem', fontWeight: 800 }} />
                      : <Chip label="Setup" size="small" color="warning" sx={{ height: 18, fontSize: '0.6rem', fontWeight: 800 }} />
                    }
                  </Box>
                }
              />
              <Tab label="Email Settings" />
            </Tabs>

            <CardContent sx={{ p: 3 }}>
              {/* Tab 0 — Company Details */}
              <TabPanel value={tab} index={0}>
                <DetailRow label="Company Name" value={company?.companyName} />
                <DetailRow label="Company Code" value={company?.companyCode} />
                <DetailRow label="Status"       value={company?.status} />
                <DetailRow label="Theme Color"  value={company?.themeColor} />
                <DetailRow label="Website"      value={company?.websiteUrl} />
                <DetailRow label="Created"      value={new Date(company?.createdAt).toLocaleString()} />
                <DetailRow label="Last Updated" value={new Date(company?.updatedAt).toLocaleString()} />
              </TabPanel>

              {/* Tab 1 — Contact */}
              <TabPanel value={tab} index={1}>
                <DetailRow label="Contact Person" value={company?.contactPerson} />
                <DetailRow label="Email"          value={company?.email} />
                <DetailRow label="Mobile"         value={company?.mobile} />
                <DetailRow label="Address"        value={company?.address} />
              </TabPanel>

              {/* Tab 2 — Company Admin */}
              <TabPanel value={tab} index={2}>
                {hasAdmin && adminUser ? (
                  isEditingAdmin ? (
                    <EditAdminForm 
                      companyId={id} 
                      user={adminUser} 
                      onSuccess={() => { setIsEditingAdmin(false); loadData(); }} 
                      onCancel={() => setIsEditingAdmin(false)} 
                    />
                  ) : (
                    <AdminUserCard user={adminUser} theme={theme} onEdit={() => setIsEditingAdmin(true)} />
                  )
                ) : (
                  <CreateAdminForm companyId={id} onSuccess={loadData} />
                )}
              </TabPanel>
              {/* Tab 3 — Email Settings */}
              <TabPanel value={tab} index={3}>
                <CompanyEmailSettingsForm companyId={id} />
              </TabPanel>
            </CardContent>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}

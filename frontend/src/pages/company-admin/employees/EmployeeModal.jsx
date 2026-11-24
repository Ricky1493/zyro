import React, { useState, useEffect } from 'react';
import {
  Drawer, Box, Typography, IconButton, Button, TextField, Grid,
  FormControlLabel, Switch, MenuItem, CircularProgress,
  FormControl, InputLabel, Select, OutlinedInput, Divider, useTheme, alpha
} from '@mui/material';
import { Close, PersonAdd, SaveAlt, Security } from '@mui/icons-material';
import { useSelector, useDispatch } from 'react-redux';
import { caEmployeeService, caRoleService } from '../../../services/companyAdminServices';
import { fetchEmployees } from '../../../redux/slices/employeeSlice';
import toast from 'react-hot-toast';

const INITIAL_STATE = {
  id: 0,
  employeeCode: '',
  firstName: '',
  lastName: '',
  mobile: '',
  email: '',
  password: '',
  department: '',
  designation: '',
  reportingManagerId: '',
  roleId: '',
  isActive: true,
};

function SectionHeader({ title, description }) {
  return (
    <Box sx={{ mb: 2, mt: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>{title}</Typography>
      {description && <Typography variant="caption" color="text.secondary">{description}</Typography>}
      <Divider sx={{ mt: 1 }} />
    </Box>
  );
}

export default function EmployeeModal({ open, onClose, editData }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState([]);
  const [managers, setManagers] = useState([]);

  useEffect(() => {
    if (open && user?.companyId) {
      Promise.all([
        caRoleService.getAll(user.companyId),
        caEmployeeService.getManagers(user.companyId)
      ]).then(([roleRes, mgrRes]) => {
        setRoles(roleRes.data?.data || []);
        setManagers(mgrRes.data?.data || []);
      }).catch(console.error);
    }
  }, [open, user]);

  useEffect(() => {
    if (editData) {
      setFormData({
        ...INITIAL_STATE,
        ...editData,
        reportingManagerId: editData.reportingManagerId || '',
        roleId: editData.roleId || '',
      });
    } else {
      setFormData(INITIAL_STATE);
    }
  }, [editData, open]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const payload = {
      ...formData,
      reportingManagerId: formData.reportingManagerId === '' ? null : Number(formData.reportingManagerId),
      roleId: Number(formData.roleId)
    };

    try {
      await caEmployeeService.save(user.companyId, payload);
      dispatch(fetchEmployees({ companyId: user.companyId, params: {} }));
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee');
    } finally {
      setLoading(false);
    }
  };

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 2, transition: 'all 0.2s ease',
      backgroundColor: theme.palette.mode === 'dark' ? alpha('#fff', 0.05) : '#fff',
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { width: { xs: '100%', sm: 550, md: 650 }, display: 'flex', flexDirection: 'column' }
      }}
    >
      <Box sx={{
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
        px: 3, py: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        color: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 1
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{
            width: 44, height: 44, borderRadius: 2.5, bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.25)'
          }}>
            <PersonAdd sx={{ fontSize: 22, color: '#fff' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {formData.id === 0 ? 'Add New Employee' : 'Edit Employee'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
              {formData.id === 0 ? 'Create a new profile for a team member' : `Employee Code: ${formData.employeeCode}`}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff' }}><Close /></IconButton>
      </Box>

      <Box component="form" onSubmit={handleSubmit} id="employee-drawer-content" sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, md: 3 }, bgcolor: alpha(theme.palette.background.default, 0.5), display: 'flex', flexDirection: 'column' }}>
        
        <SectionHeader title="Basic Details" description="Personal information and contact details" />
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <TextField label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} fullWidth required size="small" sx={fieldSx} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} fullWidth required size="small" sx={fieldSx} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Employee Code" name="employeeCode" value={formData.employeeCode} onChange={handleChange} fullWidth required size="small" sx={fieldSx} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Mobile Number" name="mobile" value={formData.mobile} onChange={handleChange} fullWidth required size="small" sx={fieldSx} inputProps={{ maxLength: 10 }} />
          </Grid>
          <Grid item xs={12}>
            <TextField label="Email Address" type="email" name="email" value={formData.email} onChange={handleChange} fullWidth required size="small" sx={fieldSx} />
          </Grid>
        </Grid>

        <SectionHeader title="Organization" description="Role, department, and reporting structure" />
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <TextField label="Department" name="department" value={formData.department} onChange={handleChange} fullWidth size="small" sx={fieldSx} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField label="Designation" name="designation" value={formData.designation} onChange={handleChange} fullWidth size="small" sx={fieldSx} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required size="small" sx={fieldSx}>
              <InputLabel shrink>Role *</InputLabel>
              <Select name="roleId" value={formData.roleId} onChange={handleChange} label="Role *" notched displayEmpty>
                <MenuItem value="" disabled><em>Select a role</em></MenuItem>
                {roles.map(r => <MenuItem key={r.id} value={r.id}>{r.roleName}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>Reporting Manager</InputLabel>
              <Select name="reportingManagerId" value={formData.reportingManagerId} onChange={handleChange} label="Reporting Manager" notched displayEmpty>
                <MenuItem value=""><em>None (No Manager)</em></MenuItem>
                {managers.map(m => <MenuItem key={m.id} value={m.id}>{m.fullName}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        {formData.id === 0 && (
          <>
            <SectionHeader title="Security" description="Initial login credentials" />
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField label="Initial Password" type="password" name="password" value={formData.password} onChange={handleChange} fullWidth required size="small" sx={fieldSx} />
              </Grid>
            </Grid>
          </>
        )}

        <Box sx={{ mt: 4, mb: 2, p: 2, borderRadius: 2, border: `1px dashed ${theme.palette.divider}`, bgcolor: 'background.paper', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Account Status</Typography>
            <Typography variant="caption" color="text.secondary">Inactive accounts cannot log into the system.</Typography>
          </Box>
          <FormControlLabel control={<Switch name="isActive" checked={formData.isActive} onChange={handleChange} color="success" />} label={formData.isActive ? 'Active' : 'Inactive'} labelPlacement="start" />
        </Box>

      </Box>

      <Box sx={{ px: 3, py: 2.5, display: 'flex', gap: 1.5, borderTop: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', justifyContent: 'flex-end' }}>
        <Button onClick={onClose} disabled={loading} sx={{ borderRadius: 999, px: 3, color: 'text.secondary' }}>Cancel</Button>
        <Button
          type="submit"
          onClick={handleSubmit} // For drawer context
          disabled={loading}
          variant="contained"
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SaveAlt />}
          sx={{ borderRadius: 999, px: 4, background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`, boxShadow: `0 4px 14px ${alpha(theme.palette.primary.main, 0.4)}` }}
        >
          {loading ? 'Saving...' : 'Save Employee'}
        </Button>
      </Box>
    </Drawer>
  );
}

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, Typography, Button, TextField, FormControlLabel, Switch,
  MenuItem, CircularProgress, FormControl, InputLabel, Select, Divider, Chip,
  alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Save, Person, BusinessCenter, Security, Lock, OpenInNew
} from '@mui/icons-material';
import { caEmployeeService, caRoleService, caPermissionService } from '../../../services/companyAdminServices';
import { ALL_MENU_ITEMS, isAdminRole } from '../../../config/menuRegistry';
import { fetchEmployees } from '../../../redux/slices/employeeSlice';
import PageHeader from '../../../components/common/PageHeader';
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

export default function EmployeeFormPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId || 1;

  const accentColor = theme.palette.primary.main;
  const accentGrad = theme.basalt?.gradActive || `linear-gradient(135deg, ${accentColor} 0%, ${theme.palette.primary.dark} 100%)`;

  const [formData, setFormData] = useState(INITIAL_STATE);
  const [roles, setRoles] = useState([]);
  const [managers, setManagers] = useState([]);
  const [roleMenus, setRoleMenus] = useState([]);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!companyId) return;
    const loadMetaAndEmployee = async () => {
      try {
        const [roleRes, mgrRes] = await Promise.all([
          caRoleService.getAll(companyId),
          caEmployeeService.getManagers(companyId)
        ]);
        setRoles(roleRes.data?.data || []);
        setManagers(mgrRes.data?.data || []);

        if (isEdit && id) {
          setInitialLoading(true);
          const empRes = await caEmployeeService.getById(companyId, id);
          const emp = empRes.data?.data || empRes.data;
          if (emp) {
            setFormData({
              ...INITIAL_STATE,
              ...emp,
              reportingManagerId: emp.reportingManagerId || '',
              roleId: emp.roleId || '',
            });
          } else {
            toast.error('Employee not found');
            navigate('/ca/employees');
          }
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load employee details');
      } finally {
        setInitialLoading(false);
      }
    };
    loadMetaAndEmployee();
  }, [companyId, id, isEdit]);

  useEffect(() => {
    if (!companyId || !formData.roleId) {
      setRoleMenus([]);
      return;
    }
    caPermissionService.getMenus(companyId, formData.roleId)
      .then(res => setRoleMenus(res.data?.data || []))
      .catch(() => setRoleMenus([]));
  }, [companyId, formData.roleId]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.employeeCode.trim() || !formData.email.trim()) {
      toast.error('Please fill all required fields');
      return;
    }
    if (!formData.roleId) {
      toast.error('Please select a role');
      return;
    }
    if (!isEdit && !formData.password) {
      toast.error('Initial password is required');
      return;
    }

    setSaving(true);
    const payload = {
      ...formData,
      id: isEdit ? Number(id) : 0,
      reportingManagerId: formData.reportingManagerId === '' ? null : Number(formData.reportingManagerId),
      roleId: Number(formData.roleId)
    };

    try {
      await caEmployeeService.save(companyId, payload);
      toast.success(isEdit ? 'Employee updated successfully' : 'Employee created successfully');
      dispatch(fetchEmployees({ companyId, params: {} }));
      navigate('/ca/employees');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <Box sx={{ p: 6, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Loading employee profile...
        </Typography>
      </Box>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ p: { xs: 2, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      <PageHeader
        title={isEdit ? `Edit Employee: ${formData.firstName} ${formData.lastName}` : 'Add New Employee'}
        description={isEdit ? `Update profile, role, and reporting line for ${formData.employeeCode}` : 'Create a new colleague profile, assign department, role, and initial login credentials'}
        actions={
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/employees')}
              sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 600 }}
            >
              Back to Employees
            </Button>
            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={saving}
              startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
              sx={{ borderRadius: 999, background: accentGrad, fontWeight: 700, px: 3 }}
            >
              {saving ? 'Saving...' : isEdit ? 'Update Employee' : 'Save Employee'}
            </Button>
          </Box>
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 3, alignItems: 'start' }}>
        {/* Left Column: Basic Details & Organization */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2.5, pb: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: alpha(accentColor, 0.1), color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Person fontSize="small" />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Basic Details & Contact</Typography>
                <Typography variant="caption" color="text.secondary">Personal identity, employee code, and work contact info</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.25 }}>
              <TextField label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} fullWidth required size="small" />
              <TextField label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} fullWidth required size="small" />
              <TextField label="Employee Code" name="employeeCode" value={formData.employeeCode} onChange={handleChange} fullWidth required size="small" />
              <TextField label="Mobile Number" name="mobile" value={formData.mobile} onChange={handleChange} fullWidth required size="small" inputProps={{ maxLength: 10 }} />
              <TextField label="Work Email Address" type="email" name="email" value={formData.email} onChange={handleChange} fullWidth required size="small" sx={{ gridColumn: { sm: '1 / -1' } }} />
            </Box>
          </Card>

          <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2.5, pb: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: alpha(theme.palette.info.main, 0.1), color: 'info.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BusinessCenter fontSize="small" />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Organization & Reporting</Typography>
                <Typography variant="caption" color="text.secondary">Department, job title, and reporting manager</Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.25 }}>
              <TextField label="Department" name="department" value={formData.department} onChange={handleChange} fullWidth size="small" placeholder="e.g. Sales, Operations, Finance" />
              <TextField label="Designation / Job Title" name="designation" value={formData.designation} onChange={handleChange} fullWidth size="small" placeholder="e.g. Field Sales Executive" />
              <FormControl fullWidth size="small" sx={{ gridColumn: { sm: '1 / -1' } }}>
                <InputLabel shrink>Reporting Manager</InputLabel>
                <Select name="reportingManagerId" value={formData.reportingManagerId} onChange={handleChange} label="Reporting Manager" notched displayEmpty>
                  <MenuItem value=""><em>None (No Manager)</em></MenuItem>
                  {managers.filter(m => !isEdit || m.id !== Number(id)).map(m => (
                    <MenuItem key={m.id} value={m.id}>{m.fullName}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Card>
        </Box>

        {/* Right Column: Role, Credentials & Status */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2.5, pb: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
              <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: alpha(theme.palette.secondary.main, 0.12), color: 'secondary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Security fontSize="small" />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Role & Access</Typography>
                <Typography variant="caption" color="text.secondary">Determines portal permissions</Typography>
              </Box>
            </Box>

            <FormControl fullWidth required size="small">
              <InputLabel shrink>Role *</InputLabel>
              <Select name="roleId" value={formData.roleId} onChange={handleChange} label="Role *" notched displayEmpty>
                <MenuItem value="" disabled><em>Select a role</em></MenuItem>
                {roles.map(r => <MenuItem key={r.id} value={r.id}>{r.roleName}</MenuItem>)}
              </Select>
            </FormControl>

            {formData.roleId && (() => {
              const selRole = roles.find(r => String(r.id) === String(formData.roleId));
              const admin = isAdminRole(selRole?.roleName);
              return (
                <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px dashed ${theme.palette.divider}` }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      MENUS ENABLED FOR THIS ROLE
                    </Typography>
                    <Button
                      size="small"
                      endIcon={<OpenInNew sx={{ fontSize: 13 }} />}
                      onClick={() => navigate(`/ca/roles/menus?roleId=${formData.roleId}`)}
                      sx={{ p: 0, textTransform: 'none', fontSize: '0.72rem', fontWeight: 700 }}
                    >
                      Configure
                    </Button>
                  </Box>
                  {admin ? (
                    <Chip size="small" color="success" label="Full Access (Company Admin)" sx={{ fontWeight: 700 }} />
                  ) : roleMenus.length === 0 ? (
                    <Typography variant="caption" color="warning.main" fontWeight={600}>
                      No menus assigned to this role yet. Click Configure to grant menus.
                    </Typography>
                  ) : (
                    <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                      {roleMenus.map(mp => {
                        const meta = ALL_MENU_ITEMS.find(m => m.path === mp);
                        return (
                          <Chip
                            key={mp}
                            size="small"
                            variant="outlined"
                            color="primary"
                            label={meta?.label || mp}
                            sx={{ fontSize: '0.7rem', height: 22 }}
                          />
                        );
                      })}
                    </Box>
                  )}
                </Box>
              );
            })()}
          </Card>

          {!isEdit && (
            <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2.5, pb: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: alpha(theme.palette.warning.main, 0.12), color: 'warning.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Lock fontSize="small" />
                </Box>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>Security Credentials</Typography>
                  <Typography variant="caption" color="text.secondary">Initial login password</Typography>
                </Box>
              </Box>

              <TextField
                label="Initial Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                fullWidth
                required
                size="small"
              />
            </Card>
          )}

          <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>Account Status</Typography>
                <Typography variant="caption" color="text.secondary">Inactive accounts cannot sign in</Typography>
              </Box>
              <FormControlLabel
                control={<Switch name="isActive" checked={formData.isActive} onChange={handleChange} color="success" />}
                label={formData.isActive ? 'Active' : 'Inactive'}
                labelPlacement="start"
              />
            </Box>

            <Divider sx={{ my: 2 }} />
            <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end' }}>
              <Button variant="outlined" onClick={() => navigate('/ca/employees')} disabled={saving} sx={{ borderRadius: 999 }}>
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={saving} sx={{ borderRadius: 999, background: accentGrad, px: 3 }}>
                {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
              </Button>
            </Box>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}

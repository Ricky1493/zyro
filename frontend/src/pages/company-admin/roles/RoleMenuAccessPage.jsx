import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, Card, Typography, Button, Chip, Checkbox, FormControlLabel,
  CircularProgress, Divider, List, ListItemButton, ListItemText,
  Alert, alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Save, Security, CheckCircle, LockOpen, VerifiedUser
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { caRoleService, caPermissionService } from '../../../services/companyAdminServices';
import { MENU_SECTIONS, isAdminRole } from '../../../config/menuRegistry';

export default function RoleMenuAccessPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRoleId = searchParams.get('roleId');

  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId || 1;
  const accentColor = theme.palette.primary.main;
  const accentGrad = theme.basalt?.gradActive || `linear-gradient(135deg, ${accentColor} 0%, ${theme.palette.primary.dark} 100%)`;

  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [selectedMenus, setSelectedMenus] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [loadingMenus, setLoadingMenus] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadRoles = async () => {
      setLoadingRoles(true);
      try {
        const res = await caRoleService.getAll(companyId);
        const list = res.data?.data || res.data || [];
        setRoles(list);
        if (list.length > 0) {
          const target = initialRoleId
            ? list.find(r => String(r.id) === String(initialRoleId))
            : (list.find(r => !isAdminRole(r.roleName)) || list[0]);
          setSelectedRole(target || list[0]);
        }
      } catch (err) {
        toast.error('Failed to load roles');
      } finally {
        setLoadingRoles(false);
      }
    };
    loadRoles();
  }, [companyId, initialRoleId]);

  useEffect(() => {
    if (!selectedRole) return;
    const loadMenus = async () => {
      setLoadingMenus(true);
      try {
        const res = await caPermissionService.getMenus(companyId, selectedRole.id);
        setSelectedMenus(res.data?.data || []);
      } catch {
        setSelectedMenus([]);
      } finally {
        setLoadingMenus(false);
      }
    };
    loadMenus();
  }, [companyId, selectedRole?.id]);

  const roleIsAdmin = isAdminRole(selectedRole?.roleName);

  const toggleMenu = (path) => {
    if (roleIsAdmin) return;
    setSelectedMenus(prev =>
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  };

  const toggleSection = (section) => {
    if (roleIsAdmin) return;
    const paths = section.items.map(i => i.path);
    const allSelected = paths.every(p => selectedMenus.includes(p));
    if (allSelected) {
      setSelectedMenus(prev => prev.filter(p => !paths.includes(p)));
    } else {
      setSelectedMenus(prev => Array.from(new Set([...prev, ...paths])));
    }
  };

  const handleSave = async () => {
    if (!selectedRole || roleIsAdmin) return;
    setSaving(true);
    try {
      await caPermissionService.saveMenus(companyId, selectedRole.id, selectedMenus);
      toast.success(`Menu permissions saved for ${selectedRole.roleName}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save menu permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      <PageHeader
        title="Role-Wise Menu Access"
        description="Assign which sidebar menus each employee role can see and access upon login. Company Admin always has full access."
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
            {selectedRole && !roleIsAdmin && (
              <Button
                variant="contained"
                size="small"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
                onClick={handleSave}
                sx={{ borderRadius: 999, background: accentGrad, fontWeight: 700, px: 3 }}
              >
                {saving ? 'Saving...' : 'Save Role Menus'}
              </Button>
            )}
          </Box>
        }
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '280px 1fr' }, gap: 3, alignItems: 'start' }}>
        {/* Roles Sidebar List */}
        <Card sx={{ borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: alpha(accentColor, 0.03) }}>
            <Typography variant="subtitle2" fontWeight={800}>Select Role</Typography>
          </Box>
          {loadingRoles ? (
            <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={24} /></Box>
          ) : (
            <List disablePadding>
              {roles.map(r => {
                const active = selectedRole?.id === r.id;
                const admin = isAdminRole(r.roleName);
                return (
                  <ListItemButton
                    key={r.id}
                    selected={active}
                    onClick={() => setSelectedRole(r)}
                    sx={{
                      py: 1.25, px: 2,
                      borderBottom: `1px solid ${theme.palette.divider}`,
                      '&.Mui-selected': { bgcolor: alpha(accentColor, 0.08), borderLeft: `3px solid ${accentColor}` }
                    }}
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                          <Typography variant="body2" fontWeight={active ? 800 : 600}>{r.roleName}</Typography>
                          {admin ? (
                            <Chip size="small" label="Full Access" color="success" sx={{ height: 18, fontSize: '0.64rem', fontWeight: 700 }} />
                          ) : (
                            <Chip size="small" label={`${r.userCount || 0} users`} variant="outlined" sx={{ height: 18, fontSize: '0.64rem' }} />
                          )}
                        </Box>
                      }
                    />
                  </ListItemButton>
                );
              })}
            </List>
          )}
        </Card>

        {/* Menu Matrix */}
        <Box>
          {selectedRole && roleIsAdmin ? (
            <Alert severity="success" icon={<VerifiedUser />} sx={{ borderRadius: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={800}>
                {selectedRole.roleName} has Full Access
              </Typography>
              <Typography variant="body2">
                Company Admin and Super Admin roles always have unrestricted access to every menu and module. Select another role on the left to configure restricted menu access.
              </Typography>
            </Alert>
          ) : (
            <Card sx={{ p: 3, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={800}>
                    Menus for: {selectedRole?.roleName || '—'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Checked menus will appear in the sidebar when employees with this role log in.
                  </Typography>
                </Box>
                <Chip
                  icon={<CheckCircle fontSize="small" />}
                  label={`${selectedMenus.length} menus enabled`}
                  color="primary"
                  variant="outlined"
                  sx={{ fontWeight: 700 }}
                />
              </Box>

              <Divider sx={{ mb: 2.5 }} />

              {loadingMenus ? (
                <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress /></Box>
              ) : (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', xl: 'repeat(3, 1fr)' }, gap: 2 }}>
                  {MENU_SECTIONS.map(sec => {
                    const paths = sec.items.map(i => i.path);
                    const checkedCount = paths.filter(p => selectedMenus.includes(p)).length;
                    const allChecked = checkedCount === paths.length;
                    const someChecked = checkedCount > 0 && !allChecked;

                    return (
                      <Card
                        key={sec.key}
                        variant="outlined"
                        sx={{
                          p: 2, borderRadius: 1.5,
                          borderColor: checkedCount > 0 ? alpha(accentColor, 0.4) : theme.palette.divider,
                          bgcolor: checkedCount > 0 ? alpha(accentColor, 0.02) : 'background.paper'
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, pb: 0.75, borderBottom: `1px solid ${theme.palette.divider}` }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                size="small"
                                checked={allChecked}
                                indeterminate={someChecked}
                                onChange={() => toggleSection(sec)}
                              />
                            }
                            label={<Typography variant="subtitle2" fontWeight={800}>{sec.title}</Typography>}
                          />
                          <Typography variant="caption" color="text.secondary" fontWeight={700}>
                            {checkedCount}/{paths.length}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
                          {sec.items.map(item => (
                            <FormControlLabel
                              key={item.path}
                              control={
                                <Checkbox
                                  size="small"
                                  checked={selectedMenus.includes(item.path)}
                                  onChange={() => toggleMenu(item.path)}
                                />
                              }
                              label={<Typography variant="body2" fontWeight={500}>{item.label}</Typography>}
                              sx={{ ml: 0.5 }}
                            />
                          ))}
                        </Box>
                      </Card>
                    );
                  })}
                </Box>
              )}
            </Card>
          )}
        </Box>
      </Box>
    </Box>
  );
}

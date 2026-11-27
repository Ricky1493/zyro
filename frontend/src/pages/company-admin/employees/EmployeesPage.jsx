import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Button, IconButton, Chip, TextField, InputAdornment, Pagination,
  CircularProgress, Tooltip, Switch, alpha, useTheme, Menu, MenuItem, ListItemIcon, ListItemText,
  Divider, Dialog, DialogContent, DialogActions, Drawer, Avatar, AvatarGroup, Popover,
  ToggleButton, ToggleButtonGroup
} from '@mui/material';
import {
  Add, Search, Edit, LockReset, MoreVert, Visibility, Person, Email, Phone,
  FileUpload, Delete, Download, WbSunny, PersonOff, Groups, Security,
  ChevronRight, Tune, ViewList, GridView, Close, KeyboardArrowUp, KeyboardArrowDown,
  OpenInNew, PersonSearch, Badge as BadgeIcon, BusinessCenter
} from '@mui/icons-material';
import { fetchEmployees } from '../../../redux/slices/employeeSlice';
import { caEmployeeService } from '../../../services/companyAdminServices';
import PageHeader from '../../../components/common/PageHeader';
import toast from 'react-hot-toast';

export default function EmployeesPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { items, totalCount, loading } = useSelector(s => s.employees);

  const accentColor = theme.palette.primary.main;
  const accentGrad = theme.basalt?.gradActive || `linear-gradient(135deg, ${accentColor} 0%, ${theme.palette.primary.dark} 100%)`;

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 50;

  // Basalt directory states
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [selectedTeam, setSelectedTeam] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Active' | 'Inactive'
  const [roleFilter, setRoleFilter] = useState('All');
  const [filterAnchor, setFilterAnchor] = useState(null);

  // Quick-view drawer
  const [quickViewEmp, setQuickViewEmp] = useState(null);

  // Modals & Menus
  const [anchorEl, setAnchorEl] = useState(null);
  const [actionEmp, setActionEmp] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const loadData = () => {
    if (user?.companyId) {
      dispatch(fetchEmployees({
        companyId: user.companyId,
        params: { search: searchTerm, page: currentPage, pageSize }
      }));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 350);
    return () => clearTimeout(timer);
  }, [dispatch, user, searchTerm, currentPage]);

  const handleStatusToggle = async (id, currentStatus) => {
    try {
      await caEmployeeService.setStatus(user.companyId, id, !currentStatus);
      toast.success(`Employee marked ${!currentStatus ? 'Active' : 'Inactive'}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleResetPassword = async (id) => {
    setAnchorEl(null);
    const newPassword = window.prompt('Enter new password for this employee:');
    if (!newPassword) return;
    try {
      await caEmployeeService.resetPassword(user.companyId, id, { newPassword });
      toast.success('Password reset successfully!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    }
  };

  const confirmDelete = async () => {
    if (!actionEmp) return;
    try {
      await caEmployeeService.delete(user.companyId, actionEmp.id);
      toast.success('Employee deleted successfully');
      loadData();
      setDeleteDialogOpen(false);
      setActionEmp(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete employee. They may have related data.');
    }
  };

  const getInitials = (name = '') => name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'EM';

  // Derived Basalt metrics & filters
  const teams = useMemo(() => {
    const map = new Map();
    items.forEach(emp => {
      const dept = (emp.department || '').trim() || 'Unassigned';
      map.set(dept, (map.get(dept) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [items]);

  const distinctRoles = useMemo(() => {
    const set = new Set();
    items.forEach(emp => {
      if (emp.roleName) set.add(emp.roleName);
    });
    return Array.from(set);
  }, [items]);

  const activeList = useMemo(() => items.filter(e => e.isActive), [items]);
  const inactiveList = useMemo(() => items.filter(e => !e.isActive), [items]);

  const filteredItems = useMemo(() => {
    return items.filter(emp => {
      const dept = (emp.department || '').trim() || 'Unassigned';
      if (selectedTeam !== 'All' && dept !== selectedTeam) return false;
      if (statusFilter === 'Active' && !emp.isActive) return false;
      if (statusFilter === 'Inactive' && emp.isActive) return false;
      if (roleFilter !== 'All' && emp.roleName !== roleFilter) return false;
      return true;
    });
  }, [items, selectedTeam, statusFilter, roleFilter]);

  const activeFilterCount = (statusFilter !== 'All' ? 1 : 0) + (roleFilter !== 'All' ? 1 : 0);

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedTeam('All');
    setStatusFilter('All');
    setRoleFilter('All');
  };

  const handleExportCsv = () => {
    const rows = [
      ['Code', 'Full Name', 'Email', 'Mobile', 'Department', 'Designation', 'Role', 'Status'],
      ...filteredItems.map(e => [
        e.employeeCode || '',
        e.fullName || '',
        e.email || '',
        e.mobile || '',
        e.department || '',
        e.designation || '',
        e.roleName || '',
        e.isActive ? 'Active' : 'Inactive'
      ])
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `employees-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredItems.length} employees`);
  };

  // Quick-view prev/next navigation
  const quickViewIndex = quickViewEmp ? filteredItems.findIndex(e => e.id === quickViewEmp.id) : -1;
  const stepQuickView = (dir) => {
    if (quickViewIndex < 0 || filteredItems.length === 0) return;
    const nextIdx = (quickViewIndex + dir + filteredItems.length) % filteredItems.length;
    setQuickViewEmp(filteredItems[nextIdx]);
  };

  const snapshotCards = [
    {
      key: 'active',
      title: 'Working / Active',
      count: activeList.length,
      faces: activeList.slice(0, 5),
      subtitle: `${activeList.length} of ${items.length} active in directory`,
      color: theme.palette.success.main,
      Icon: WbSunny,
      selected: statusFilter === 'Active',
      onClick: () => setStatusFilter(prev => (prev === 'Active' ? 'All' : 'Active'))
    },
    {
      key: 'inactive',
      title: 'Inactive / Away',
      count: inactiveList.length,
      faces: inactiveList.slice(0, 5),
      subtitle: inactiveList.length > 0 ? 'Deactivated or on hold' : 'Everyone is active',
      color: theme.palette.warning.main,
      Icon: PersonOff,
      selected: statusFilter === 'Inactive',
      onClick: () => setStatusFilter(prev => (prev === 'Inactive' ? 'All' : 'Inactive'))
    },
    {
      key: 'teams',
      title: 'Departments',
      count: teams.length,
      faces: items.slice(0, 5),
      subtitle: teams.slice(0, 3).map(t => t.name).join(', ') || 'No departments',
      color: theme.palette.info.main,
      Icon: Groups,
      selected: selectedTeam !== 'All',
      onClick: () => setSelectedTeam('All')
    },
    {
      key: 'roles',
      title: 'Assigned Roles',
      count: distinctRoles.length,
      faces: items.filter(e => e.roleName).slice(0, 5),
      subtitle: distinctRoles.slice(0, 3).join(', ') || 'No roles assigned',
      color: accentColor,
      Icon: Security,
      selected: roleFilter !== 'All',
      onClick: () => setRoleFilter('All')
    }
  ];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      <PageHeader
        title="Employees"
        description="Find a colleague, see who is active now, and manage roles & departments."
        actions={
          <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Security />}
              onClick={() => navigate('/ca/roles/menus')}
              sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 600 }}
            >
              Role Menu Access
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Download />}
              onClick={handleExportCsv}
              sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 600 }}
            >
              Export
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FileUpload />}
              onClick={() => navigate('/ca/employees/import')}
              sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 600 }}
            >
              Import Excel
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<Add />}
              onClick={() => navigate('/ca/employees/new')}
              sx={{ borderRadius: 999, background: accentGrad, fontWeight: 700, px: 2.25 }}
            >
              Add employee
            </Button>
          </Box>
        }
      />

      {/* Basalt "Right Now" 4 Snapshot Cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
        {snapshotCards.map(card => {
          const { Icon } = card;
          return (
            <Card
              key={card.key}
              sx={{
                borderRadius: 1.5,
                border: `1.5px solid ${card.selected ? card.color : alpha(card.color, 0.22)}`,
                bgcolor: card.selected ? alpha(card.color, 0.08) : alpha(card.color, 0.03),
                boxShadow: 'none',
                transition: 'all 0.18s ease',
                '&:hover': { borderColor: card.color, bgcolor: alpha(card.color, 0.06) }
              }}
            >
              <CardContent sx={{ p: 2.25, '&:last-child': { pb: 2.25 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
                  <Box
                    onClick={card.onClick}
                    sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
                  >
                    <Box sx={{
                      width: 32, height: 32, borderRadius: '8px',
                      bgcolor: alpha(card.color, 0.14), color: card.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <Icon sx={{ fontSize: 18 }} />
                    </Box>
                    <Typography variant="subtitle2" fontWeight={700} sx={{ display: 'flex', alignItems: 'center' }}>
                      {card.title}
                      <ChevronRight sx={{ fontSize: 16, ml: 0.25, color: 'text.secondary' }} />
                    </Typography>
                  </Box>
                  <Typography variant="h5" fontWeight={800} sx={{ color: card.color }}>
                    {card.count}
                  </Typography>
                </Box>

                <Box sx={{ minHeight: 32, display: 'flex', alignItems: 'center', mb: 1 }}>
                  {card.faces.length > 0 ? (
                    <AvatarGroup max={5} sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer', border: `2px solid ${theme.palette.background.paper}` } }}>
                      {card.faces.map(f => (
                        <Tooltip key={f.id} title={f.fullName}>
                          <Avatar
                            onClick={(e) => { e.stopPropagation(); setQuickViewEmp(f); }}
                            sx={{ bgcolor: alpha(card.color, 0.85), color: '#fff' }}
                          >
                            {getInitials(f.fullName)}
                          </Avatar>
                        </Tooltip>
                      ))}
                    </AvatarGroup>
                  ) : (
                    <Typography variant="caption" color="text.disabled">No colleagues in this group</Typography>
                  )}
                </Box>

                <Typography variant="caption" color="text.secondary" noWrap display="block">
                  {card.subtitle}
                </Typography>
              </CardContent>
            </Card>
          );
        })}
      </Box>

      {/* Basalt Directory Card */}
      <Card sx={{ borderRadius: 1.5, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', border: `1px solid ${theme.palette.divider}` }}>
        {/* Team / Department Chips Strip */}
        <Box sx={{ px: 2.5, pt: 2, pb: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap', borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Chip
            label={`All teams (${items.length})`}
            size="small"
            clickable
            onClick={() => setSelectedTeam('All')}
            color={selectedTeam === 'All' ? 'primary' : 'default'}
            variant={selectedTeam === 'All' ? 'filled' : 'outlined'}
            sx={{ fontWeight: 700, borderRadius: 999 }}
          />
          {teams.map(t => (
            <Chip
              key={t.name}
              label={`${t.name} (${t.count})`}
              size="small"
              clickable
              onClick={() => setSelectedTeam(prev => (prev === t.name ? 'All' : t.name))}
              color={selectedTeam === t.name ? 'primary' : 'default'}
              variant={selectedTeam === t.name ? 'filled' : 'outlined'}
              sx={{ fontWeight: 600, borderRadius: 999 }}
            />
          ))}
        </Box>

        {/* Toolbar */}
        <Box sx={{ p: 2, display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap', borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: alpha(accentColor, 0.02) }}>
          <TextField
            placeholder="Search name, email, or code..."
            size="small"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ width: { xs: '100%', sm: 320 }, '& .MuiOutlinedInput-root': { borderRadius: 999, bgcolor: 'background.paper' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
          />

          <Button
            variant="outlined"
            size="small"
            startIcon={<Tune />}
            onClick={(e) => setFilterAnchor(e.currentTarget)}
            sx={{ borderRadius: 999, textTransform: 'none', fontWeight: 600 }}
          >
            Filters
            {activeFilterCount > 0 && (
              <Chip
                label={activeFilterCount}
                size="small"
                color="primary"
                sx={{ ml: 0.75, height: 18, fontSize: '0.68rem', fontWeight: 800 }}
              />
            )}
          </Button>

          <Popover
            open={Boolean(filterAnchor)}
            anchorEl={filterAnchor}
            onClose={() => setFilterAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            PaperProps={{ sx: { p: 2.25, width: 290, borderRadius: 1.5, mt: 0.75 } }}
          >
            <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
              Status
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 2 }}>
              {['All', 'Active', 'Inactive'].map(st => (
                <Chip
                  key={st}
                  label={st}
                  size="small"
                  clickable
                  color={statusFilter === st ? 'primary' : 'default'}
                  variant={statusFilter === st ? 'filled' : 'outlined'}
                  onClick={() => setStatusFilter(st)}
                  sx={{ fontWeight: 700 }}
                />
              ))}
            </Box>

            <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
              Role
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 2 }}>
              <Chip
                label="All Roles"
                size="small"
                clickable
                color={roleFilter === 'All' ? 'primary' : 'default'}
                variant={roleFilter === 'All' ? 'filled' : 'outlined'}
                onClick={() => setRoleFilter('All')}
                sx={{ fontWeight: 700 }}
              />
              {distinctRoles.map(r => (
                <Chip
                  key={r}
                  label={r}
                  size="small"
                  clickable
                  color={roleFilter === r ? 'primary' : 'default'}
                  variant={roleFilter === r ? 'filled' : 'outlined'}
                  onClick={() => setRoleFilter(r)}
                  sx={{ fontWeight: 600 }}
                />
              ))}
            </Box>

            <Divider sx={{ mb: 1.5 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Button size="small" onClick={clearAllFilters} sx={{ textTransform: 'none' }}>Clear filters</Button>
              <Button size="small" variant="contained" onClick={() => setFilterAnchor(null)} sx={{ borderRadius: 999, textTransform: 'none' }}>
                Show people
              </Button>
            </Box>
          </Popover>

          <ToggleButtonGroup
            size="small"
            exclusive
            value={viewMode}
            onChange={(_, v) => v && setViewMode(v)}
            sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 600, px: 1.5 } }}
          >
            <ToggleButton value="table"><ViewList sx={{ fontSize: 17, mr: 0.5 }} />Table</ToggleButton>
            <ToggleButton value="grid"><GridView sx={{ fontSize: 17, mr: 0.5 }} />Grid</ToggleButton>
          </ToggleButtonGroup>

          {/* Applied Filter Chips */}
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center' }}>
            {selectedTeam !== 'All' && (
              <Chip size="small" label={`Team: ${selectedTeam}`} onDelete={() => setSelectedTeam('All')} />
            )}
            {statusFilter !== 'All' && (
              <Chip size="small" label={`Status: ${statusFilter}`} onDelete={() => setStatusFilter('All')} />
            )}
            {roleFilter !== 'All' && (
              <Chip size="small" label={`Role: ${roleFilter}`} onDelete={() => setRoleFilter('All')} />
            )}
          </Box>

          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="caption" fontWeight={700} color="text.secondary">
            {filteredItems.length} {filteredItems.length === 1 ? 'person' : 'people'}
          </Typography>
        </Box>

        {/* Directory Body */}
        {loading && items.length === 0 ? (
          <Box sx={{ py: 8, textAlign: 'center' }}><CircularProgress /></Box>
        ) : filteredItems.length === 0 ? (
          <Box sx={{ py: 7, px: 2, textAlign: 'center' }}>
            <Box sx={{
              width: 56, height: 56, borderRadius: '14px', mx: 'auto', mb: 1.5,
              bgcolor: alpha(accentColor, 0.08), color: 'primary.main',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <PersonSearch sx={{ fontSize: 28 }} />
            </Box>
            <Typography variant="subtitle1" fontWeight={700}>Nobody matches</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Try another spelling, or clear the filters.
            </Typography>
            <Button size="small" variant="outlined" onClick={clearAllFilters} sx={{ borderRadius: 999, textTransform: 'none' }}>
              Clear filters
            </Button>
          </Box>
        ) : viewMode === 'table' ? (
          <TableContainer>
            <Table sx={{ minWidth: 900 }}>
              <TableHead>
                <TableRow sx={{ background: alpha(theme.palette.background.default, 0.6) }}>
                  {['Employee', 'Contact Info', 'Role & Dept', 'Status', 'Actions'].map(h => (
                    <TableCell key={h} align={h === 'Actions' ? 'right' : 'left'} sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.75rem', py: 1.75, letterSpacing: 0.5 }}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredItems.map((emp) => (
                  <TableRow
                    key={emp.id}
                    hover
                    onClick={() => setQuickViewEmp(emp)}
                    sx={{ cursor: 'pointer', '& td': { borderBottom: `1px solid ${theme.palette.divider}`, py: 1.5 } }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          sx={{
                            width: 38, height: 38, borderRadius: '8px', flexShrink: 0,
                            background: accentGrad, fontSize: '0.8rem', fontWeight: 800
                          }}
                        >
                          {getInitials(emp.fullName)}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{emp.fullName}</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace', bgcolor: alpha(accentColor, 0.08), px: 0.75, py: 0.2, borderRadius: 1, mt: 0.35, display: 'inline-block' }}>
                            {emp.employeeCode}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
                        <Email sx={{ fontSize: 14, color: 'text.disabled' }} />
                        <Typography variant="body2">{emp.email}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Phone sx={{ fontSize: 14, color: 'text.disabled' }} />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{emp.mobile || '—'}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={emp.roleName || 'Unassigned'} size="small" sx={{ mb: 0.5, fontWeight: 600, bgcolor: alpha(accentColor, 0.1), color: 'primary.main', border: `1px solid ${alpha(accentColor, 0.2)}` }} />
                      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 0.35 }}>
                        {emp.department || 'No Dept'} • {emp.designation || 'No Title'}
                      </Typography>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Switch checked={emp.isActive} onChange={() => handleStatusToggle(emp.id, emp.isActive)} color="success" size="small" />
                        <Typography variant="caption" sx={{ fontWeight: 700, color: emp.isActive ? 'success.main' : 'text.disabled' }}>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                        <Tooltip title="Quick View">
                          <IconButton
                            size="small"
                            onClick={() => setQuickViewEmp(emp)}
                            sx={{ color: 'primary.main', bgcolor: alpha(accentColor, 0.08), '&:hover': { bgcolor: alpha(accentColor, 0.16) }, borderRadius: 1.5 }}
                          >
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <IconButton size="small" onClick={(e) => { setAnchorEl(e.currentTarget); setActionEmp(emp); }}>
                          <MoreVert />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          /* Basalt Grid View */
          <Box sx={{ p: 2.5, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', xl: 'repeat(4, 1fr)' }, gap: 2 }}>
            {filteredItems.map(emp => (
              <Card
                key={emp.id}
                onClick={() => setQuickViewEmp(emp)}
                sx={{
                  p: 2.25, borderRadius: 1.5, cursor: 'pointer',
                  border: `1px solid ${theme.palette.divider}`,
                  boxShadow: 'none',
                  transition: 'all 0.18s ease',
                  '&:hover': { borderColor: accentColor, boxShadow: `0 6px 20px ${alpha(accentColor, 0.1)}` }
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                    <Avatar sx={{ width: 42, height: 42, borderRadius: '10px', background: accentGrad, fontWeight: 800 }}>
                      {getInitials(emp.fullName)}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} noWrap>{emp.fullName}</Typography>
                      <Typography variant="caption" color="text.secondary" noWrap display="block">
                        {emp.designation || emp.roleName || 'Team Member'}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    size="small"
                    label={emp.isActive ? 'Active' : 'Inactive'}
                    color={emp.isActive ? 'success' : 'default'}
                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                  />
                </Box>

                <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
                  <Chip size="small" label={emp.department || 'Unassigned'} variant="outlined" sx={{ fontSize: '0.7rem', height: 22 }} />
                  {emp.roleName && <Chip size="small" label={emp.roleName} color="primary" variant="outlined" sx={{ fontSize: '0.7rem', height: 22 }} />}
                </Box>

                <Divider sx={{ mb: 1.25 }} />
                <Typography variant="caption" color="text.secondary" display="block" noWrap>
                  <Email sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />{emp.email}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  <Phone sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />{emp.mobile || '—'}
                </Typography>
              </Card>
            ))}
          </Box>
        )}

        {/* Pagination */}
        {totalCount > pageSize && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2" color="text.secondary">Total {totalCount} employees</Typography>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={currentPage}
              onChange={(_, v) => setCurrentPage(v)}
              color="primary"
              shape="rounded"
            />
          </Box>
        )}
      </Card>

      {/* Basalt Quick-View Record Drawer */}
      <Drawer
        anchor="right"
        open={Boolean(quickViewEmp)}
        onClose={() => setQuickViewEmp(null)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 0 } }}
      >
        {quickViewEmp && (
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Box sx={{ background: accentGrad, p: 2.5, color: '#fff' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontWeight: 700, mr: 0.5 }}>
                    {quickViewIndex >= 0 ? `${quickViewIndex + 1} of ${filteredItems.length}` : ''}
                  </Typography>
                  <IconButton size="small" onClick={() => stepQuickView(-1)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.15)' }}>
                    <KeyboardArrowUp fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => stepQuickView(1)} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,0.15)' }}>
                    <KeyboardArrowDown fontSize="small" />
                  </IconButton>
                </Box>
                <IconButton size="small" onClick={() => setQuickViewEmp(null)} sx={{ color: '#fff' }}>
                  <Close />
                </IconButton>
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ width: 56, height: 56, borderRadius: '14px', bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', fontSize: '1.15rem', fontWeight: 800 }}>
                  {getInitials(quickViewEmp.fullName)}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h6" fontWeight={800} noWrap>{quickViewEmp.fullName}</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block' }}>
                    {quickViewEmp.designation || quickViewEmp.roleName || 'Employee'} • {quickViewEmp.department || 'Unassigned'}
                  </Typography>
                  <Button
                    size="small"
                    variant="contained"
                    endIcon={<OpenInNew sx={{ fontSize: 14 }} />}
                    onClick={() => navigate(`/ca/employees/${quickViewEmp.id}`)}
                    sx={{ mt: 1, borderRadius: 999, bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', textTransform: 'none', fontWeight: 700, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.32)' } }}
                  >
                    Open full page
                  </Button>
                </Box>
              </Box>
            </Box>

            <Box sx={{ p: 3, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
              {[
                { label: 'Employee Code', value: quickViewEmp.employeeCode || '—', Icon: BadgeIcon },
                { label: 'Work Email', value: quickViewEmp.email || '—', Icon: Email },
                { label: 'Mobile', value: quickViewEmp.mobile || '—', Icon: Phone },
                { label: 'Department', value: quickViewEmp.department || 'Unassigned', Icon: BusinessCenter },
                { label: 'Role', value: quickViewEmp.roleName || 'Unassigned', Icon: Security },
                { label: 'Status', value: quickViewEmp.isActive ? 'Active' : 'Inactive', Icon: Person }
              ].map(row => {
                const { Icon } = row;
                return (
                  <Box key={row.label} sx={{ p: 1.5, borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: alpha(accentColor, 0.08), color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon sx={{ fontSize: 18 }} />
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>{row.label}</Typography>
                      <Typography variant="body2" fontWeight={700}>{row.value}</Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            <Box sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}`, display: 'flex', gap: 1, justifyContent: 'space-between' }}>
              <Button
                variant="outlined"
                startIcon={<Email />}
                component="a"
                href={quickViewEmp.email ? `mailto:${quickViewEmp.email}` : undefined}
                sx={{ borderRadius: 999, textTransform: 'none' }}
              >
                Email
              </Button>
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={() => navigate(`/ca/employees/${quickViewEmp.id}/edit`)}
                sx={{ borderRadius: 999, textTransform: 'none' }}
              >
                Edit Employee
              </Button>
            </Box>
          </Box>
        )}
      </Drawer>

      {/* Row Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => { setAnchorEl(null); setActionEmp(null); }}
        PaperProps={{ sx: { minWidth: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', borderRadius: 1, mt: 1 } }}
      >
        <MenuItem onClick={() => { navigate(`/ca/employees/${actionEmp?.id}`); setAnchorEl(null); }}>
          <ListItemIcon><OpenInNew fontSize="small" /></ListItemIcon>
          <ListItemText>Open Full Profile</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { navigate(`/ca/employees/${actionEmp?.id}/edit`); setAnchorEl(null); }}>
          <ListItemIcon><Edit fontSize="small" /></ListItemIcon>
          <ListItemText>Edit Employee</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleResetPassword(actionEmp?.id)}>
          <ListItemIcon><LockReset fontSize="small" /></ListItemIcon>
          <ListItemText>Reset Password</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { setDeleteDialogOpen(true); setAnchorEl(null); }} sx={{ color: 'error.main' }}>
          <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={{ p: 2, background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Delete Employee?</Typography>
        </Box>
        <DialogContent dividers>
          <Typography variant="body1">Are you sure you want to delete <strong>{actionEmp?.firstName} {actionEmp?.lastName}</strong>? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: 'background.default' }}>
          <Button onClick={() => setDeleteDialogOpen(false)} color="inherit">Cancel</Button>
          <Button onClick={confirmDelete} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

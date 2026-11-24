import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Button, IconButton, Chip, TextField, InputAdornment, Pagination,
  CircularProgress, Tooltip, Switch, alpha, useTheme, Menu, MenuItem, ListItemIcon, ListItemText, Divider,
  Dialog, DialogContent, DialogActions
} from '@mui/material';
import { Add, Search, Edit, LockReset, FilterList, MoreVert, Visibility, History, Person, Email, Phone, FileUpload, Delete } from '@mui/icons-material';
import { fetchEmployees } from '../../../redux/slices/employeeSlice';
import { caEmployeeService } from '../../../services/companyAdminServices';
import EmployeeModal from './EmployeeModal';
import PageHeader from '../../../components/common/PageHeader';
import toast from 'react-hot-toast';

export default function EmployeesPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { items, totalCount, loading } = useSelector(s => s.employees);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);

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
    }, 500);
    return () => clearTimeout(timer);
  }, [dispatch, user, searchTerm, currentPage]);

  const handleStatusToggle = async (id, currentStatus) => {
    try {
      await caEmployeeService.setStatus(user.companyId, id, !currentStatus);
      loadData();
    } catch (err) {
      console.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleResetPassword = async (id) => {
    setAnchorEl(null);
    const newPassword = window.prompt("Enter new password for this employee:");
    if (!newPassword) return;
    try {
      await caEmployeeService.resetPassword(user.companyId, id, { newPassword });
      toast.success("Password reset successfully!");
    } catch (err) {
      console.error(err);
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

  const getInitials = (name = '') => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, margin: '0 auto' }}>
      <PageHeader 
        title="Employees" 
        description="Manage your team members, departments, and roles."
        actions={
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Button
              variant="outlined"
              startIcon={<FileUpload />}
              onClick={() => navigate('/ca/employees/import')}
              sx={{ borderRadius: 999, textTransform: 'none' }}
            >
              Import Excel
            </Button>
            <Button 
              variant="contained" 
              startIcon={<Add />} 
              onClick={() => { setEditData(null); setModalOpen(true); }}
              sx={{ borderRadius: 999, background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})` }}
            >
              Add Employee
            </Button>
          </Box>
        }
      />

      <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.04)', border: `1px solid ${theme.palette.divider}` }}>
        {/* Toolbar */}
        <Box sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center', borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.primary.main, 0.02) }}>
          <TextField
            placeholder="Search name, email, or code..."
            size="small"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ width: { xs: '100%', sm: 350 }, '& .MuiOutlinedInput-root': { borderRadius: 999, bgcolor: 'background.paper' } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
          />
          <Box sx={{ flexGrow: 1 }} />
        </Box>

        {/* Table */}
        <TableContainer>
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow sx={{ background: alpha(theme.palette.background.default, 0.6) }}>
                {['Employee', 'Contact Info', 'Role & Dept', 'Status', 'Actions'].map(h => (
                  <TableCell key={h} align={h === 'Actions' ? 'right' : 'left'} sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.75rem', py: 2, letterSpacing: 0.5 }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 8 }}><CircularProgress /></TableCell></TableRow>
              ) : items.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Person sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography variant="body1" color="text.secondary">No employees found.</Typography>
                </TableCell></TableRow>
              ) : (
                items.map((emp) => (
                  <TableRow key={emp.id} hover sx={{ '& td': { borderBottom: `1px solid ${theme.palette.divider}`, py: 1.5 } }}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ 
                          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                          background: `linear-gradient(135deg, ${theme.palette.secondary.light}, ${theme.palette.secondary.main})`,
                          display: 'flex', alignItems: 'center', justifyContent: 'center' 
                        }}>
                          <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: '#fff' }}>{getInitials(emp.fullName)}</Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{emp.fullName}</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: 'monospace', bgcolor: alpha(theme.palette.primary.main, 0.1), px: 0.75, py: 0.25, borderRadius: 1, mt: 0.5, display: 'inline-block' }}>
                            {emp.employeeCode}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Email sx={{ fontSize: 14, color: 'text.disabled' }} />
                        <Typography variant="body2">{emp.email}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Phone sx={{ fontSize: 14, color: 'text.disabled' }} />
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{emp.mobile}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Chip label={emp.roleName || 'Unassigned'} size="small" sx={{ mb: 0.5, fontWeight: 600, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}` }} />
                      <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', mt: 0.5 }}>
                        {emp.department || 'No Dept'} • {emp.designation || 'No Title'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Switch checked={emp.isActive} onChange={() => handleStatusToggle(emp.id, emp.isActive)} color="success" size="small" />
                        <Typography variant="caption" sx={{ fontWeight: 600, color: emp.isActive ? 'success.main' : 'text.disabled' }}>
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 0.5 }}>
                        <Tooltip title="View Profile">
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/ca/employees/${emp.id}`)}
                            sx={{ color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.08), '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.16) }, borderRadius: 1.5 }}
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
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {/* Pagination */}
        {totalCount > pageSize && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${theme.palette.divider}` }}>
            <Typography variant="body2" color="text.secondary">Total {totalCount} employees</Typography>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={currentPage}
              onChange={(e, v) => setCurrentPage(v)}
              color="primary"
              shape="rounded"
            />
          </Box>
        )}
      </Card>

      {/* Row Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => { setAnchorEl(null); setActionEmp(null); }}
        PaperProps={{ sx: { minWidth: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.12)', borderRadius: 3, mt: 1 } }}
      >
        <MenuItem onClick={() => { setEditData(actionEmp); setModalOpen(true); setAnchorEl(null); }}>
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
      
      <EmployeeModal 
        open={modalOpen} 
        onClose={() => { setModalOpen(false); loadData(); }} 
        editData={editData} 
      />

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

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCustomers } from '../../redux/slices/commerceCustomerSlice';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Chip, InputAdornment, TextField,
  TablePagination, Dialog, DialogContent, DialogActions, CircularProgress,
  Stack, Avatar, Fade, alpha
} from '@mui/material';
import { Add, Search, Visibility, Edit, Block, CheckCircle, UploadFile, Download, Delete, PeopleAlt, Domain, VerifiedUser } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { commerceService } from '../../services/commerceServices';
import { toast } from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 3, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function CustomerListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;
  const currentCompany = companyId ? { id: companyId } : null;
  const { customers, totalCount, loading } = useSelector(state => state.commerceCustomer);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [uploading, setUploading] = useState(false);

  // Dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (currentCompany?.id) {
      dispatch(fetchCustomers({
        companyId: currentCompany.id,
        params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage }
      }));
    }
  }, [dispatch, companyId, search, statusFilter, page, rowsPerPage]);

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleToggleStatus = async (customer) => {
    try {
      const newStatus = customer.status === 'Active' ? 'Inactive' : 'Active';
      await commerceService.updateCustomerStatus(currentCompany.id, customer.id, newStatus);
      toast.success(`Customer marked as ${newStatus}`);
      dispatch(fetchCustomers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const promptDelete = (customer) => {
    setCustomerToDelete(customer);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!customerToDelete) return;
    setIsDeleting(true);
    try {
      await commerceService.deleteCustomer(currentCompany.id, customerToDelete.id);
      toast.success('Customer deleted successfully');
      setDeleteDialogOpen(false);
      dispatch(fetchCustomers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete customer');
    } finally {
      setIsDeleting(false);
    }
  };

  const parseCSV = (text) => {
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    if (lines.length === 0) return [];
    const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
    return lines.slice(1).map(line => {
      const values = [];
      let current = ''; let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') { inQuotes = !inQuotes; }
        else if (char === ',' && !inQuotes) { values.push(current); current = ''; }
        else { current += char; }
      }
      values.push(current);
      const obj = {};
      headers.forEach((header, index) => {
        const key = header.charAt(0).toLowerCase() + header.slice(1);
        obj[key] = values[index] ? values[index].trim().replace(/^["']|["']$/g, '') : null;
      });
      return obj;
    });
  };

  const handleBulkUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      const parsedData = parseCSV(e.target.result);
      if (parsedData.length === 0) { toast.error('No valid data found in CSV file.'); return; }
      try {
        setUploading(true);
        const res = await commerceService.bulkUploadCustomers(currentCompany.id, parsedData);
        toast.success(res.data.message || 'Bulk upload successful');
        if (res.data.data?.errors?.length > 0) toast.error(`Some rows failed: ${res.data.data.errors.join(', ')}`, { duration: 5000 });
        dispatch(fetchCustomers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Bulk upload failed');
      } finally {
        setUploading(false);
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const activeCount = customers.filter(c => c.status === 'Active').length;
  const inactiveCount = customers.filter(c => c.status === 'Inactive').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Network Customers</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Manage your B2B customers, profiles, and statuses</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="outlined" component="a" href="/samples/customers_sample.csv" download startIcon={<Download />} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>Sample</Button>
          <Button variant="outlined" component="label" startIcon={uploading ? <CircularProgress size={16} /> : <UploadFile />} disabled={uploading} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
            {uploading ? 'Uploading...' : 'Bulk Upload'}
            <input type="file" hidden accept=".csv" onChange={handleBulkUpload} />
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/commerce/customers/new')} sx={{ borderRadius: 2.5, px: 3, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Add Customer
          </Button>
        </Box>
      </Box>

      {/* ── Stats ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<PeopleAlt />} label="Total Listed" value={totalCount || 0} color="#3949ab" />
        <StatCard icon={<VerifiedUser />} label="Active Accounts" value={activeCount || 0} color="#2e7d32" />
        <StatCard icon={<Block />} label="Inactive Accounts" value={inactiveCount || 0} color="#c62828" />
      </Box>

      {/* ── Filter Bar ── */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <TextField size="small" placeholder="Search by name, code, phone, email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>, sx: { borderRadius: 2 } }}
          sx={{ flexGrow: 1, minWidth: 300 }}
        />
      </Paper>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Code', 'Customer Name', 'Contact Person', 'Mobile', 'Email', 'Source', 'Status', 'Actions'].map((h, i) => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && customers.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading customers…</Typography></TableCell></TableRow>
              ) : customers.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}><Domain sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No customers found</Typography></TableCell></TableRow>
              ) : (
                customers.map((c, idx) => (
                  <TableRow key={c.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{c.customerCode}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{c.customerName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{c.contactPerson || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{c.mobile}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>{c.email || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{c.source || 'Manual'}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={c.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: c.status === 'Active' ? alpha('#2e7d32', 0.1) : alpha('#c62828', 0.1), color: c.status === 'Active' ? '#2e7d32' : '#c62828' }} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" justifyContent="center" spacing={0.5}>
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/customers/${c.id}`)} sx={{ color: '#3949ab', '&:hover': { bgcolor: alpha('#3949ab', 0.08) } }}><Visibility fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/customers/${c.id}/edit`)} sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}><Edit fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => handleToggleStatus(c)} sx={{ color: c.status === 'Active' ? '#f57c00' : '#2e7d32', '&:hover': { bgcolor: alpha(c.status === 'Active' ? '#f57c00' : '#2e7d32', 0.08) } }}>
                          {c.status === 'Active' ? <Block fontSize="small" /> : <CheckCircle fontSize="small" />}
                        </IconButton>
                        <IconButton size="small" onClick={() => promptDelete(c)} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha('#f0f4ff', 0.3) }}>
          <TablePagination component="div" count={totalCount || 0} page={page} onPageChange={handleChangePage} rowsPerPage={rowsPerPage} onRowsPerPageChange={handleChangeRowsPerPage} rowsPerPageOptions={[10, 20, 50, 100]} />
        </Box>
      </Paper>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} maxWidth="sm" fullWidth TransitionComponent={Fade} PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>❌ Delete Customer</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>This action is permanent and cannot be undone.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1, fontSize: '1.05rem' }}>
            Are you sure you want to permanently delete customer <strong style={{ color: '#1a1a2e' }}>{customerToDelete?.customerName}</strong>?
          </Typography>
          <Typography variant="body2" color="error.main">
            Warning: All associated ledgers, orders, and addresses will be permanently unlinked or deleted depending on foreign key constraints.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting} startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', boxShadow: 'none' }}>
            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

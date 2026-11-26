import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDealers } from '../../redux/slices/commerceDealerSlice';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Chip, InputAdornment, TextField,
  TablePagination, Dialog, DialogContent, DialogActions, CircularProgress,
  Stack, Avatar, Fade, alpha
} from '@mui/material';
import { Add, Search, Visibility, Edit, Block, CheckCircle, UploadFile, Download, Delete, Storefront, LocalShipping, PeopleAlt } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { commerceService } from '../../services/commerceServices';
import { toast } from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 1, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function DealerListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;
  const currentCompany = companyId ? { id: companyId } : null;
  const { dealers, totalCount, loading } = useSelector(state => state.commerceDealer);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [uploading, setUploading] = useState(false);

  // Dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dealerToDelete, setDealerToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (currentCompany?.id) {
      dispatch(fetchDealers({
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

  const handleToggleStatus = async (dealer) => {
    try {
      const newStatus = dealer.status === 'Active' ? 'Inactive' : 'Active';
      await commerceService.updateDealerStatus(currentCompany.id, dealer.id, newStatus);
      toast.success(`Dealer marked as ${newStatus}`);
      dispatch(fetchDealers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const promptDelete = (dealer) => {
    setDealerToDelete(dealer);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!dealerToDelete) return;
    setIsDeleting(true);
    try {
      await commerceService.deleteDealer(currentCompany.id, dealerToDelete.id);
      toast.success('Dealer deleted successfully');
      setDeleteDialogOpen(false);
      dispatch(fetchDealers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete dealer');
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
        const res = await commerceService.bulkUploadDealers(currentCompany.id, parsedData);
        toast.success(res.data.message || 'Bulk upload successful');
        if (res.data.data?.errors?.length > 0) toast.error(`Some rows failed: ${res.data.data.errors.join(', ')}`, { duration: 5000 });
        dispatch(fetchDealers({ companyId: currentCompany.id, params: { search, status: statusFilter, page: page + 1, pageSize: rowsPerPage } }));
      } catch (err) {
        toast.error(err.response?.data?.message || 'Bulk upload failed');
      } finally {
        setUploading(false);
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const activeCount = dealers.filter(d => d.status === 'Active').length;
  const inactiveCount = dealers.filter(d => d.status === 'Inactive').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Network Dealers</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Manage wholesale distributors, regional dealers, and profiles</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button variant="outlined" component="a" href="/samples/dealers_sample.csv" download startIcon={<Download />} sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 600 }}>Sample</Button>
          <Button variant="outlined" component="label" startIcon={uploading ? <CircularProgress size={16} /> : <UploadFile />} disabled={uploading} sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 600 }}>
            {uploading ? 'Uploading...' : 'Bulk Upload'}
            <input type="file" hidden accept=".csv" onChange={handleBulkUpload} />
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/commerce/dealers/new')} sx={{ borderRadius: 1.5, px: 3, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Add Dealer
          </Button>
        </Box>
      </Box>

      {/* ── Stats ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<Storefront />} label="Total Listed" value={totalCount || 0} color="#3949ab" />
        <StatCard icon={<LocalShipping />} label="Active Partners" value={activeCount || 0} color="#2e7d32" />
        <StatCard icon={<Block />} label="Inactive Accounts" value={inactiveCount || 0} color="#c62828" />
      </Box>

      {/* ── Filter Bar ── */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 1, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <TextField size="small" placeholder="Search by name, code, phone, email..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>, sx: { borderRadius: 1 } }}
          sx={{ flexGrow: 1, minWidth: 300 }}
        />
      </Paper>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Code', 'Dealer Name', 'Contact Person', 'Mobile', 'Email', 'Source', 'Status', 'Actions'].map((h, i) => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && dealers.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading dealers…</Typography></TableCell></TableRow>
              ) : dealers.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}><Storefront sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No dealers found</Typography></TableCell></TableRow>
              ) : (
                dealers.map((d, idx) => (
                  <TableRow key={d.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{d.dealerCode}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{d.dealerName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{d.contactPerson || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{d.mobile}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>{d.email || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{d.source || 'Manual'}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={d.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: d.status === 'Active' ? alpha('#2e7d32', 0.1) : alpha('#c62828', 0.1), color: d.status === 'Active' ? '#2e7d32' : '#c62828' }} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" justifyContent="center" spacing={0.5}>
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/dealers/${d.id}`)} sx={{ color: '#3949ab', '&:hover': { bgcolor: alpha('#3949ab', 0.08) } }}><Visibility fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => navigate(`/ca/commerce/dealers/${d.id}/edit`)} sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}><Edit fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => handleToggleStatus(d)} sx={{ color: d.status === 'Active' ? '#f57c00' : '#2e7d32', '&:hover': { bgcolor: alpha(d.status === 'Active' ? '#f57c00' : '#2e7d32', 0.08) } }}>
                          {d.status === 'Active' ? <Block fontSize="small" /> : <CheckCircle fontSize="small" />}
                        </IconButton>
                        <IconButton size="small" onClick={() => promptDelete(d)} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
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
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>❌ Delete Dealer</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>This action is permanent and cannot be undone.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1, fontSize: '1.05rem' }}>
            Are you sure you want to permanently delete dealer <strong style={{ color: '#1a1a2e' }}>{dealerToDelete?.dealerName}</strong>?
          </Typography>
          <Typography variant="body2" color="error.main">
            Warning: All associated ledgers, orders, pricings, and addresses will be permanently unlinked or deleted depending on foreign key constraints.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting} startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null} sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', boxShadow: 'none' }}>
            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

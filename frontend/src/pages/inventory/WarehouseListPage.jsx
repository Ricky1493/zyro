import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Chip, Dialog, DialogContent, DialogActions, Avatar, Stack, alpha, Fade, CircularProgress } from '@mui/material';
import { Edit, Add, Delete, Storefront, LocalShipping, Block } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 3, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function WarehouseListPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector(state => state.caAuth);
  const navigate = useNavigate();

  // Dialog State
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (user?.companyId) {
      setLoading(true);
      api.get(`/companies/${user.companyId}/warehouses`)
        .then(res => setWarehouses(res.data.data.items))
        .catch(err => {
          console.error(err);
          toast.error("Failed to fetch warehouses");
        })
        .finally(() => setLoading(false));
    }
  }, [user]);

  const promptDelete = (warehouse) => {
    setWarehouseToDelete(warehouse);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!warehouseToDelete) return;
    setIsDeleting(true);
    try {
      await api.put(`/companies/${user.companyId}/warehouses/${warehouseToDelete.id}`, { 
        ...warehouseToDelete, 
        contactPerson: warehouseToDelete.contactPerson || '',
        mobile: warehouseToDelete.mobile || '',
        email: warehouseToDelete.email || '',
        address: warehouseToDelete.address || '',
        status: 'Inactive' 
      });
      toast.success('Warehouse marked as Inactive');
      setWarehouses(prev => prev.map(w => w.id === warehouseToDelete.id ? { ...w, status: 'Inactive' } : w));
      setDeleteDialogOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete warehouse');
    } finally {
      setIsDeleting(false);
    }
  };

  const activeCount = warehouses.filter(w => w.status === 'Active').length;
  const inactiveCount = warehouses.filter(w => w.status === 'Inactive').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Warehouses</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Manage your storage locations and fulfillment centers.</Typography>
        </Box>
        <Box>
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/inventory/warehouses/new')} sx={{ borderRadius: 2.5, px: 3, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Add Warehouse
          </Button>
        </Box>
      </Box>

      {/* ── Stats ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<Storefront />} label="Total Facilities" value={warehouses.length} color="#3949ab" />
        <StatCard icon={<LocalShipping />} label="Active" value={activeCount} color="#2e7d32" />
        <StatCard icon={<Block />} label="Inactive" value={inactiveCount} color="#c62828" />
      </Box>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Code', 'Warehouse Name', 'Contact Details', 'Status', 'Actions'].map((h, i) => (
                  <TableCell key={h} align={h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading warehouses…</Typography></TableCell></TableRow>
              ) : warehouses.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 8 }}><Storefront sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No warehouses found</Typography></TableCell></TableRow>
              ) : (
                warehouses.map((w, idx) => (
                  <TableRow key={w.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{w.warehouseCode}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{w.warehouseName}</Typography></TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{w.contactPerson || '—'}</Typography>
                      <Typography variant="caption" color="text.secondary">{w.mobile || '—'}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={w.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: w.status === 'Active' ? alpha('#2e7d32', 0.1) : alpha('#c62828', 0.1), color: w.status === 'Active' ? '#2e7d32' : '#c62828' }} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" justifyContent="center" spacing={0.5}>
                        <IconButton size="small" onClick={() => navigate(`/ca/inventory/warehouses/${w.id}/edit`)} sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}><Edit fontSize="small" /></IconButton>
                        <IconButton size="small" onClick={() => promptDelete(w)} disabled={w.status === 'Inactive'} sx={{ color: w.status === 'Inactive' ? 'text.disabled' : '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)} maxWidth="sm" fullWidth TransitionComponent={Fade} PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>⚠️ Deactivate Warehouse</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>This will mark the warehouse as Inactive.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1, fontSize: '1.05rem' }}>
            Are you sure you want to deactivate <strong style={{ color: '#1a1a2e' }}>{warehouseToDelete?.warehouseName}</strong>?
          </Typography>
          <Typography variant="body2" color="error.main">
            Warning: Inventory operations related to this warehouse will be restricted once deactivated.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting} startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', boxShadow: 'none' }}>
            {isDeleting ? 'Deactivating...' : 'Confirm Deactivate'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

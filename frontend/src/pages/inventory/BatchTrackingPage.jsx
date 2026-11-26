import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, TextField, Button, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Autocomplete, Card, CardContent, Avatar, alpha, CircularProgress } from '@mui/material';
import { Layers, Save, Inventory } from '@mui/icons-material';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { inventoryService } from '../../services/inventoryServices';

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden', boxShadow: 'none' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function BatchTrackingPage() {
  const { user } = useSelector(state => state.caAuth);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [formData, setFormData] = useState({
    warehouseId: '',
    productId: '',
    batchNumber: '',
    mfgDate: '',
    expDate: '',
    quantity: '',
  });

  const loadBatches = () => {
    if (!user?.companyId) return;
    setFetching(true);
    inventoryService.getBatches(user.companyId)
      .then(res => setBatches(res.data.data || []))
      .catch(err => console.error(err))
      .finally(() => setFetching(false));
  };

  useEffect(() => {
    if (!user?.companyId) return;
    api.get(`/companies/${user.companyId}/warehouses`).then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')));
    api.get(`/catalog/${user.companyId}/products`).then(res => setProducts(res.data.data.items || []));
    loadBatches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveBatch = async () => {
    if (!formData.productId || !formData.batchNumber || !formData.quantity) {
      toast.error('Product, batch number, and quantity are required');
      return;
    }

    setLoading(true);
    try {
      await inventoryService.saveBatch(user.companyId, {
        ...formData,
        warehouseId: formData.warehouseId ? Number(formData.warehouseId) : 0,
        productId: Number(formData.productId),
        quantity: Number(formData.quantity),
        mfgDate: formData.mfgDate || null,
        expDate: formData.expDate || null,
      });
      toast.success('Batch saved successfully');
      setFormData({ warehouseId: '', productId: '', batchNumber: '', mfgDate: '', expDate: '', quantity: '' });
      loadBatches();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save batch');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Batch Tracking</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Manage inventory batches, manufacturing dates, and expiries.</Typography>
        </Box>
      </Box>

      {/* ── Form Section ── */}
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 }, mb: 4 }}>
        <SectionCard title="Register New Batch" icon={<Layers fontSize="small" />} accent="#1a237e">
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField select fullWidth size="small" label="Warehouse Facility" value={formData.warehouseId} onChange={e => setFormData({ ...formData, warehouseId: e.target.value })}>
                {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <Autocomplete options={products} getOptionLabel={(option) => `${option.productName} (${option.sku})`} onChange={(e, value) => setFormData({ ...formData, productId: value ? value.id : '' })} renderInput={(params) => <TextField {...params} label="Target Product *" size="small" />} />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField fullWidth size="small" label="Batch Number *" value={formData.batchNumber} onChange={e => setFormData({ ...formData, batchNumber: e.target.value })} />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField fullWidth size="small" label="Quantity *" type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} />
            </Grid>
            
            <Grid item xs={12} md={3}>
              <TextField fullWidth size="small" type="date" label="Manufacturing Date" InputLabelProps={{ shrink: true }} value={formData.mfgDate} onChange={e => setFormData({ ...formData, mfgDate: e.target.value })} />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField fullWidth size="small" type="date" label="Expiry Date" InputLabelProps={{ shrink: true }} value={formData.expDate} onChange={e => setFormData({ ...formData, expDate: e.target.value })} />
            </Grid>
            <Grid item xs={12} md={6}>
              <Box display="flex" justifyContent="flex-end">
                <Button variant="contained" onClick={saveBatch} disabled={loading} startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ borderRadius: 1.5, px: 4, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                  {loading ? 'Saving...' : 'Register Batch'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </SectionCard>
      </Paper>

      {/* ── Data Table ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1a1a2e' }}>Active Batches</Typography>
      </Box>
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%)' }}>
                {['Batch Number', 'Product', 'Warehouse', 'Mfg Date', 'Expiry Date', 'Available Qty'].map((h, i) => (
                  <TableCell key={h} align={h.includes('Qty') ? 'right' : 'left'}
                    sx={{ color: '#1a1a2e', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8 }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {fetching ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading batches…</Typography></TableCell></TableRow>
              ) : batches.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center" sx={{ py: 8 }}><Inventory sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No batches found</Typography></TableCell></TableRow>
              ) : (
                batches.map((item, idx) => (
                  <TableRow key={item.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{item.batchNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{item.productName}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{item.warehouseName || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2">{item.mfgDate ? new Date(item.mfgDate).toLocaleDateString() : '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2" sx={{ color: item.expDate && new Date(item.expDate) < new Date() ? 'error.main' : 'inherit' }}>{item.expDate ? new Date(item.expDate).toLocaleDateString() : '—'}</Typography></TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a2e', bgcolor: alpha('#3949ab', 0.08), display: 'inline-block', px: 1.5, py: 0.5, borderRadius: 1 }}>{item.availableQty}</Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, TextField, Button, MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Autocomplete, Chip, Card, CardContent, Avatar, alpha, CircularProgress } from '@mui/material';
import { QrCodeScanner, Save, ConfirmationNumber } from '@mui/icons-material';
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

const statusColor = {
  Available: { bg: alpha('#2e7d32', 0.1), color: '#2e7d32' },
  Reserved: { bg: alpha('#f57c00', 0.1), color: '#e65100' },
  Dispatched: { bg: alpha('#1976d2', 0.1), color: '#1565c0' },
  Returned: { bg: alpha('#d32f2f', 0.1), color: '#c62828' }
};

export default function SerialNumbersPage() {
  const { user } = useSelector(state => state.caAuth);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [serials, setSerials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  const [formData, setFormData] = useState({ warehouseId: '', productId: '', serialNumber: '', status: 'Available' });

  const loadSerials = () => {
    if (!user?.companyId) return;
    setFetching(true);
    inventoryService.getSerialNumbers(user.companyId)
      .then(res => setSerials(res.data.data || []))
      .catch(err => console.error(err))
      .finally(() => setFetching(false));
  };

  useEffect(() => {
    if (!user?.companyId) return;
    api.get(`/companies/${user.companyId}/warehouses`).then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')));
    api.get(`/catalog/${user.companyId}/products`).then(res => setProducts(res.data.data.items || []));
    loadSerials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const saveSerial = async () => {
    if (!formData.warehouseId || !formData.productId || !formData.serialNumber) {
      toast.error('Warehouse, product, and serial number are required');
      return;
    }

    setLoading(true);
    try {
      await inventoryService.saveSerialNumber(user.companyId, {
        ...formData,
        warehouseId: Number(formData.warehouseId),
        productId: Number(formData.productId),
      });
      toast.success('Serial number saved successfully');
      setFormData({ warehouseId: '', productId: '', serialNumber: '', status: 'Available' });
      loadSerials();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save serial number');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Serial Number Tracking</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Track individual item lifecycles via unique serial numbers.</Typography>
        </Box>
      </Box>

      {/* ── Form Section ── */}
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 }, mb: 4 }}>
        <SectionCard title="Register Serial Number" icon={<QrCodeScanner fontSize="small" />} accent="#1a237e">
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} md={3}>
              <TextField select fullWidth size="small" label="Warehouse Facility" value={formData.warehouseId} onChange={e => setFormData({ ...formData, warehouseId: e.target.value })}>
                {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <Autocomplete options={products} getOptionLabel={(option) => `${option.productName} (${option.sku})`} onChange={(e, value) => setFormData({ ...formData, productId: value ? value.id : '' })} renderInput={(params) => <TextField {...params} label="Target Product *" size="small" />} />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField fullWidth size="small" label="Serial Number (IMEI / SN) *" value={formData.serialNumber} onChange={e => setFormData({ ...formData, serialNumber: e.target.value })} />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField select fullWidth size="small" label="Status" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                {['Available', 'Reserved', 'Dispatched', 'Returned'].map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} md={1}>
              <Box display="flex" justifyContent="flex-end">
                <Button fullWidth variant="contained" onClick={saveSerial} disabled={loading} startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save />} sx={{ height: 40, borderRadius: 1, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                  {loading ? '' : 'Save'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </SectionCard>
      </Paper>

      {/* ── Data Table ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1a1a2e' }}>Registered Serials</Typography>
      </Box>
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%)' }}>
                {['Serial Number', 'Product', 'Warehouse', 'Batch', 'Status'].map((h, i) => (
                  <TableCell key={h} align={h === 'Status' ? 'center' : 'left'}
                    sx={{ color: '#1a1a2e', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8 }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {fetching ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading serial numbers…</Typography></TableCell></TableRow>
              ) : serials.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 8 }}><ConfirmationNumber sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No serial numbers found</Typography></TableCell></TableRow>
              ) : (
                serials.map((item, idx) => {
                  const style = statusColor[item.status] || { bg: '#f5f5f5', color: '#424242' };
                  return (
                    <TableRow key={item.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a2e' }}>{item.serialNumber}</Typography></TableCell>
                      <TableCell><Typography variant="body2" fontWeight={600}>{item.productName}</Typography></TableCell>
                      <TableCell><Typography variant="body2">{item.warehouseName}</Typography></TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{item.batchNumber || '—'}</Typography></TableCell>
                      <TableCell align="center">
                        <Chip label={item.status} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: style.bg, color: style.color, borderRadius: 1.5 }} />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}

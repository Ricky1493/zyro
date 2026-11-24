import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, TextField, Button, Grid, MenuItem, Autocomplete, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton, Dialog, DialogContent, DialogActions, Fade, CircularProgress, alpha, Card, CardContent, Avatar } from '@mui/material';
import { Delete, UploadFile, Inventory, Storage, Description } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden', boxShadow: 'none' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function OpeningStockPage() {
  const { user } = useSelector(state => state.caAuth);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Dialog State
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    warehouseId: '',
    productId: '',
    variantId: null,
    quantity: '',
    rate: '',
    remarks: ''
  });

  const fetchHistory = () => {
    if (!user?.companyId) return;
    setFetching(true);
    api.get(`/companies/${user.companyId}/inventory/opening-stock/history`)
      .then(res => setHistory(res.data.data.items || []))
      .catch(err => console.error("Opening stock history err", err))
      .finally(() => setFetching(false));
  };

  useEffect(() => {
    if (user?.companyId) {
      api.get(`/companies/${user.companyId}/warehouses`)
        .then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')))
        .catch(err => console.error("Warehouses err", err));

      api.get(`/catalog/${user.companyId}/products`)
        .then(res => setProducts(res.data.data.items || []))
        .catch(err => console.error("Products err", err));

      fetchHistory();
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.warehouseId || !formData.productId || !formData.quantity || !formData.rate) {
      toast.error('Please fill required fields');
      return;
    }

    setLoading(true);
    try {
      await api.post(`/companies/${user.companyId}/inventory/opening-stock`, formData);
      toast.success('Opening stock saved successfully');
      setFormData({
        warehouseId: '',
        productId: '',
        variantId: null,
        quantity: '',
        rate: '',
        remarks: ''
      });
      fetchHistory();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save opening stock');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const rows = text.split(/\r?\n/).map(row => row.trim()).filter(Boolean);
      const [headerLine, ...dataRows] = rows;
      const headers = headerLine.split(',').map(h => h.trim());

      for (const row of dataRows) {
        const values = row.split(',').map(v => v.trim());
        const record = headers.reduce((acc, header, index) => ({ ...acc, [header]: values[index] }), {});
        await api.post(`/companies/${user.companyId}/inventory/opening-stock`, {
          warehouseId: Number(record.warehouseId),
          productId: Number(record.productId),
          variantId: record.variantId ? Number(record.variantId) : null,
          quantity: Number(record.quantity),
          rate: Number(record.rate),
          remarks: record.remarks || 'Imported opening stock',
        });
      }

      toast.success('Opening stock import completed');
      fetchHistory();
      event.target.value = '';
    } catch (err) {
      console.error(err);
      toast.error('Failed to import opening stock CSV');
    }
  };

  const promptDelete = (item) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/companies/${user.companyId}/inventory/opening-stock/${itemToDelete.id}`);
      toast.success("Opening stock deleted successfully");
      fetchHistory();
      setDeleteDialogOpen(false);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to delete opening stock");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Opening Stock</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Initialize and manage base inventory levels.</Typography>
        </Box>
        <Box>
          <Button variant="outlined" component="label" startIcon={<UploadFile />} sx={{ borderRadius: 2.5, px: 3, textTransform: 'none', fontWeight: 600, borderColor: '#3949ab', color: '#3949ab' }}>
            Import CSV
            <input hidden type="file" accept=".csv" onChange={handleImport} />
          </Button>
        </Box>
      </Box>

      {/* ── Form Section ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 }, mb: 4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={6}>
              <SectionCard title="Inventory Basics" icon={<Inventory fontSize="small" />} accent="#1a237e">
                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth size="small" label="Warehouse Facility *" name="warehouseId"
                      select value={formData.warehouseId} onChange={handleChange} required
                    >
                      {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName} ({w.warehouseCode})</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <Autocomplete
                      options={products}
                      getOptionLabel={(option) => `${option.productName} (${option.sku})`}
                      onChange={(e, newValue) => setFormData({ ...formData, productId: newValue ? newValue.id : '' })}
                      renderInput={(params) => <TextField {...params} label="Product *" required size="small" />}
                    />
                  </Grid>
                </Grid>
              </SectionCard>
            </Grid>
            <Grid item xs={12} md={6}>
              <SectionCard title="Valuation & Quantities" icon={<Storage fontSize="small" />} accent="#0288d1">
                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField 
                      fullWidth size="small" label="Opening Quantity *" name="quantity"
                      type="number" required value={formData.quantity} onChange={handleChange}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField 
                      fullWidth size="small" label="Opening Rate (Cost) *" name="rate"
                      type="number" required value={formData.rate} onChange={handleChange}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField 
                      fullWidth size="small" label="Remarks" name="remarks"
                      multiline rows={2} value={formData.remarks} onChange={handleChange}
                    />
                  </Grid>
                </Grid>
              </SectionCard>
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 1 }}>
                <Button type="submit" variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Description />} disabled={loading} sx={{ borderRadius: 2.5, px: 5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                  {loading ? 'Processing...' : 'Save Opening Stock'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Paper>

      {/* ── History Table ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, color: '#1a1a2e' }}>Transaction History</Typography>
      </Box>
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eaf6 100%)' }}>
                {['Date', 'Warehouse', 'Product', 'Quantity', 'Rate', 'Remarks', 'Actions'].map((h, i) => (
                  <TableCell key={h} align={h === 'Actions' ? 'center' : h === 'Quantity' || h === 'Rate' ? 'right' : 'left'}
                    sx={{ color: '#1a1a2e', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8 }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {fetching ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading history…</Typography></TableCell></TableRow>
              ) : history.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 8 }}><Storage sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No history found</Typography></TableCell></TableRow>
              ) : (
                history.map((item, idx) => (
                  <TableRow key={item.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 500 }}>{new Date(item.transactionDate).toLocaleDateString()}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{item.warehouseName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{item.productName}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2" sx={{ fontWeight: 600 }}>{item.inQty}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2">{item.rate}</Typography></TableCell>
                    <TableCell><Typography variant="caption" color="text.secondary">{item.remarks}</Typography></TableCell>
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => promptDelete(item)} sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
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
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>⚠️ Delete Opening Stock</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>This action is critical and will reverse inventory balances.</Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography color="text.secondary" sx={{ mb: 1, fontSize: '1.05rem' }}>
            Are you sure you want to delete this opening stock entry for <strong style={{ color: '#1a1a2e' }}>{itemToDelete?.productName}</strong>?
          </Typography>
          <Typography variant="body2" color="error.main">
            Warning: The quantity ({itemToDelete?.inQty}) will be removed from {itemToDelete?.warehouseName}.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting} variant="outlined" sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>Cancel</Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting} startIcon={isDeleting ? <CircularProgress size={16} color="inherit" /> : null} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)', boxShadow: 'none' }}>
            {isDeleting ? 'Reversing...' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

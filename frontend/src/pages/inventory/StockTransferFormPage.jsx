import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, TextField, Button, Grid, MenuItem, Autocomplete, TableContainer, Table, TableHead, TableRow, TableCell, TableBody, IconButton, CircularProgress, Card, CardContent, Avatar, alpha } from '@mui/material';
import { Add, Delete, SwapHoriz, ArrowBack, LocalShipping, Inventory2 } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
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

export default function StockTransferFormPage() {
  const { user } = useSelector(state => state.caAuth);
  const navigate = useNavigate();

  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fromWarehouseId: '',
    toWarehouseId: '',
    remarks: ''
  });

  const [items, setItems] = useState([
    { productId: '', variantId: null, quantity: '' }
  ]);

  useEffect(() => {
    if (user?.companyId) {
      api.get(`/companies/${user.companyId}/warehouses`)
        .then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')))
        .catch(err => console.error("Warehouses err", err));
    }
  }, [user]);

  useEffect(() => {
    if (user?.companyId && formData.fromWarehouseId) {
      api.get(`/companies/${user.companyId}/warehouses/${formData.fromWarehouseId}/stock`)
        .then(res => {
          const items = res.data.data.items || [];
          setProducts(items);
        })
        .catch(err => console.error("Warehouse stock err", err));
    } else {
      setProducts([]);
    }
  }, [formData.fromWarehouseId, user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (name === 'fromWarehouseId') {
      setItems([{ productId: '', variantId: null, quantity: '' }]);
    }
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addItem = () => setItems([...items, { productId: '', variantId: null, quantity: '' }]);
  const removeItem = (index) => setItems(items.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fromWarehouseId || !formData.toWarehouseId) {
      toast.error('Please select both warehouses');
      return;
    }
    if (formData.fromWarehouseId === formData.toWarehouseId) {
      toast.error('From and To warehouses cannot be the same');
      return;
    }
    
    const validItems = items.filter(i => i.productId && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one valid product to transfer');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        items: validItems
      };
      await api.post(`/companies/${user.companyId}/inventory/transfer`, payload);
      toast.success('Stock transfer created successfully');
      navigate('/ca/inventory/transfers');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save transfer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/inventory/transfers')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Transfers
        </Button>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
            Initiate Stock Transfer
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
            Move inventory items between designated active warehouses.
          </Typography>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 } }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={4}>
              
              {/* Transfer Details */}
              <Grid item xs={12}>
                <SectionCard title="Transfer Routing" icon={<LocalShipping fontSize="small" />} accent="#1a237e">
                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6}>
                      <TextField 
                        fullWidth size="small" label="Source Warehouse (From)" name="fromWarehouseId"
                        select value={formData.fromWarehouseId} onChange={handleChange} required
                      >
                        {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField 
                        fullWidth size="small" label="Destination Warehouse (To)" name="toWarehouseId"
                        select value={formData.toWarehouseId} onChange={handleChange} required
                      >
                        {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12}>
                      <TextField 
                        fullWidth size="small" label="Transfer Remarks" name="remarks"
                        multiline rows={2} value={formData.remarks} onChange={handleChange}
                      />
                    </Grid>
                  </Grid>
                </SectionCard>
              </Grid>

              {/* Products to Transfer */}
              <Grid item xs={12}>
                <SectionCard title="Products to Transfer" icon={<Inventory2 fontSize="small" />} accent="#0288d1">
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="body2" color="text.secondary">Specify the items and quantities to move.</Typography>
                    <Button startIcon={<Add />} onClick={addItem} variant="outlined" size="small" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>Add Product Line</Button>
                  </Box>
                  <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden' }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: alpha('#0288d1', 0.04) }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                          <TableCell width="200" sx={{ fontWeight: 700 }}>Quantity to Transfer</TableCell>
                          <TableCell width="80" align="center" sx={{ fontWeight: 700 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {items.map((item, index) => (
                          <TableRow key={index} sx={{ '&:last-child td': { border: 0 } }}>
                            <TableCell>
                              <Autocomplete
                                options={products}
                                getOptionLabel={(option) => `${option.productName} (${option.sku}) - ${option.availableQty} available`}
                                onChange={(e, newValue) => {
                                  handleItemChange(index, 'productId', newValue ? newValue.productId : '');
                                  handleItemChange(index, 'variantId', newValue ? newValue.variantId : null);
                                }}
                                disabled={!formData.fromWarehouseId}
                                renderInput={(params) => <TextField {...params} required size="small" placeholder={formData.fromWarehouseId ? "Search products in source warehouse..." : "Select source warehouse first"} />}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField 
                                fullWidth type="number" required size="small"
                                value={item.quantity}
                                onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                disabled={!formData.fromWarehouseId}
                                inputProps={{ max: products.find(p => p.productId === item.productId)?.availableQty, min: 1 }}
                              />
                            </TableCell>
                            <TableCell align="center">
                              <IconButton color="error" onClick={() => removeItem(index)} disabled={items.length === 1} sx={{ bgcolor: alpha('#c62828', 0.04) }}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </SectionCard>
              </Grid>

              {/* Actions */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 1, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Button variant="outlined" size="large" onClick={() => navigate('/ca/inventory/transfers')} sx={{ borderRadius: 2.5, px: 4, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                  <Button type="submit" variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SwapHoriz />} disabled={loading} sx={{ borderRadius: 2.5, px: 5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                    {loading ? 'Processing...' : 'Confirm Transfer'}
                  </Button>
                </Box>
              </Grid>

            </Grid>
          </form>
        </Paper>
      </Box>
    </Box>
  );
}

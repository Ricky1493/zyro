import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, TextField, Button, Grid, MenuItem, Autocomplete, Card, CardContent, Avatar, alpha, CircularProgress } from '@mui/material';
import { ArrowBack, Build, Inventory2, Save } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden', boxShadow: 'none' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function StockAdjustmentPage() {
  const { user } = useSelector(state => state.caAuth);
  const navigate = useNavigate();

  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    warehouseId: '',
    productId: '',
    variantId: null,
    physicalQty: '',
    reason: 'Damage',
    remarks: ''
  });

  useEffect(() => {
    if (user?.companyId) {
      api.get(`/companies/${user.companyId}/warehouses`)
        .then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')))
        .catch(err => console.error("Warehouses err", err));

      api.get(`/catalog/${user.companyId}/products`)
        .then(res => setProducts(res.data.data.items || []))
        .catch(err => console.error("Products err", err));
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.warehouseId || !formData.productId || formData.physicalQty === '') {
      toast.error('Please fill required fields');
      return;
    }

    setLoading(true);
    try {
      await api.post(`/companies/${user.companyId}/inventory/adjustment`, formData);
      toast.success('Stock adjustment saved successfully');
      navigate('/ca/inventory/adjustments');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save adjustment');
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
          onClick={() => navigate('/ca/inventory/adjustments')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Adjustments
        </Button>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
            Record Stock Adjustment
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
            Update actual inventory levels based on physical stock count.
          </Typography>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', bgcolor: 'white', p: { xs: 2, md: 4 }, maxWidth: 800 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={4}>
              
              <Grid item xs={12}>
                <SectionCard title="Adjustment Details" icon={<Build fontSize="small" />} accent="#1a237e">
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <TextField 
                        fullWidth size="small" label="Warehouse Facility *" name="warehouseId"
                        select value={formData.warehouseId} onChange={handleChange} required
                      >
                        {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField 
                        fullWidth size="small" label="Adjustment Reason *" name="reason"
                        select value={formData.reason} onChange={handleChange} required
                      >
                        <MenuItem value="Damage">Damage</MenuItem>
                        <MenuItem value="Lost">Lost</MenuItem>
                        <MenuItem value="Audit Difference">Audit Difference</MenuItem>
                        <MenuItem value="Expired">Expired</MenuItem>
                      </TextField>
                    </Grid>
                  </Grid>
                </SectionCard>
              </Grid>

              <Grid item xs={12}>
                <SectionCard title="Product & Quantities" icon={<Inventory2 fontSize="small" />} accent="#0288d1">
                  <Grid container spacing={3}>
                    <Grid item xs={12}>
                      <Autocomplete
                        options={products}
                        getOptionLabel={(option) => `${option.productName} (${option.sku})`}
                        onChange={(e, newValue) => setFormData({ ...formData, productId: newValue ? newValue.id : '' })}
                        renderInput={(params) => <TextField {...params} label="Target Product *" required size="small" />}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField 
                        fullWidth size="small" label="Actual Physical Quantity *" name="physicalQty"
                        type="number" required value={formData.physicalQty} onChange={handleChange}
                        helperText="Enter the exact counted quantity"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField 
                        fullWidth size="small" label="Remarks / Notes" name="remarks"
                        multiline rows={3} value={formData.remarks} onChange={handleChange}
                      />
                    </Grid>
                  </Grid>
                </SectionCard>
              </Grid>

              {/* Actions */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end', mt: 1, pt: 3, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Button variant="outlined" size="large" onClick={() => navigate('/ca/inventory/adjustments')} sx={{ borderRadius: 1.5, px: 4, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                  <Button type="submit" variant="contained" size="large" startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Save />} disabled={loading} sx={{ borderRadius: 1.5, px: 5, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                    {loading ? 'Processing...' : 'Save Adjustment'}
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

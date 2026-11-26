import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Autocomplete, Box, Button, CircularProgress, Grid, MenuItem, Paper, Tab,
  Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography,
  alpha, Avatar
} from '@mui/material';
import { Save, ArrowBack, LocalOffer, History, Storefront } from '@mui/icons-material';
import { fetchDealers } from '../../redux/slices/commerceDealerSlice';
import { fetchDealerPricing, fetchDealerPricingHistory, saveDealerPricing } from '../../redux/slices/commercePricingSlice';
import { fetchAllHierarchyNodes, fetchProducts } from '../../redux/slices/catalogSlice';

const money = value => value == null ? '-' : `₹${Number(value).toLocaleString('en-IN')}`;

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

export default function DealerPricingScreen() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const companyId = useSelector(state => state.caAuth.user?.companyId);
  const { dealers = [], loading: dealersLoading } = useSelector(state => state.commerceDealer);
  const { products = [], allNodes = [] } = useSelector(state => state.catalog);
  const { pricingList, pricingHistory, loading } = useSelector(state => state.commercePricing);

  const [selectedDealer, setSelectedDealer] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [form, setForm] = useState({
    pricingType: 'Global',
    productId: '',
    categoryId: '',
    discountPercentage: '',
    fixedPrice: '',
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    if (!companyId) return;
    dispatch(fetchDealers({ companyId, params: { page: 1, pageSize: 1000 } }));
    dispatch(fetchProducts({ companyId, params: { page: 1, pageSize: 1000 } }));
    dispatch(fetchAllHierarchyNodes(companyId));
  }, [dispatch, companyId]);

  const refresh = useCallback(dealerId => {
    dispatch(fetchDealerPricing({ companyId, dealerId }));
    dispatch(fetchDealerPricingHistory({ companyId, dealerId }));
  }, [dispatch, companyId]);

  useEffect(() => {
    if (companyId && selectedDealer) refresh(selectedDealer.id);
  }, [companyId, selectedDealer, refresh]);

  const handleTypeChange = pricingType => {
    setForm(prev => ({ ...prev, pricingType, productId: '', categoryId: '' }));
  };

  const handleSave = async () => {
    if (!selectedDealer) return;
    await dispatch(saveDealerPricing({
      companyId,
      dealerId: selectedDealer.id,
      data: {
        pricingType: form.pricingType,
        productId: form.pricingType === 'Product' ? Number(form.productId) : null,
        categoryId: form.pricingType === 'Category' ? Number(form.categoryId) : null,
        discountPercentage: form.discountPercentage === '' ? null : Number(form.discountPercentage),
        fixedPrice: form.fixedPrice === '' ? null : Number(form.fixedPrice),
        startDate: form.startDate || null,
        endDate: form.endDate || null
      }
    })).unwrap();
    refresh(selectedDealer.id);
  };

  const targetName = item => item.pricingType === 'Product'
    ? item.productName
    : item.pricingType === 'Category'
      ? item.categoryName
      : 'All products';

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
          onClick={() => navigate('/ca/commerce/dealers')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Network
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              Dealer Custom Pricing
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Configure product overrides, category discounts, and global pricing rules for distributors.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Content Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        
        {/* Dealer Selector */}
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1, boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Storefront sx={{ color: '#3949ab' }} />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}>Select Dealer</Typography>
              <Typography variant="caption" color="text.secondary">Rules Priority: Product Override &gt; Category Override &gt; Global Discount &gt; Standard MRP</Typography>
            </Box>
          </Box>
          <Autocomplete
            options={dealers}
            getOptionLabel={option => `${option.dealerName} (${option.dealerCode || option.mobile})`}
            value={selectedDealer}
            onChange={(_, value) => setSelectedDealer(value)}
            renderInput={params => <TextField {...params} size="small" placeholder="Search by dealer name or code..." />}
            loading={dealersLoading}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
          />
        </Paper>

        {selectedDealer && (
          <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.9)' }}>
              <Tabs value={tabValue} onChange={(_, value) => setTabValue(value)} sx={{ px: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' } }}>
                <Tab icon={<LocalOffer fontSize="small" sx={{ mr: 1, mb: 0 }} />} iconPosition="start" label="Configure Pricing" />
                <Tab icon={<History fontSize="small" sx={{ mr: 1, mb: 0 }} />} iconPosition="start" label="Pricing History" />
              </Tabs>
            </Box>

            <Box sx={{ p: 3, bgcolor: 'white' }}>
              <TabPanel value={tabValue} index={0}>
                {/* Add Rule Form */}
                <Paper sx={{ p: 3, mb: 4, borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: alpha('#1a237e', 0.02) }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#1a237e' }}>Add New Pricing Rule</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={3}>
                      <TextField fullWidth size="small" select label="Pricing Type" value={form.pricingType} onChange={e => handleTypeChange(e.target.value)}>
                        {['Global', 'Category', 'Product'].map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                      </TextField>
                    </Grid>
                    {form.pricingType === 'Product' && (
                      <Grid item xs={12} md={3}>
                        <TextField fullWidth size="small" select label="Product" value={form.productId} onChange={e => setForm({ ...form, productId: e.target.value })}>
                          {products.map(product => <MenuItem key={product.id} value={product.id}>{product.productName}</MenuItem>)}
                        </TextField>
                      </Grid>
                    )}
                    {form.pricingType === 'Category' && (
                      <Grid item xs={12} md={3}>
                        <TextField fullWidth size="small" select label="Category / Hierarchy Node" value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })}>
                          {allNodes.filter(node => node.isActive).map(node => (
                            <MenuItem key={node.id} value={node.id}>{node.levelName}: {node.nodeName}</MenuItem>
                          ))}
                        </TextField>
                      </Grid>
                    )}
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="number" label="Discount %" value={form.discountPercentage} onChange={e => setForm({ ...form, discountPercentage: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="number" label="Fixed Price (₹)" value={form.fixedPrice} onChange={e => setForm({ ...form, fixedPrice: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="date" label="Start Date" InputLabelProps={{ shrink: true }} value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="date" label="End Date" InputLabelProps={{ shrink: true }} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}>
                      <Button fullWidth sx={{ height: '100%', borderRadius: 1, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)' }} variant="contained" startIcon={<Save />} onClick={handleSave}>Save Rule</Button>
                    </Grid>
                  </Grid>
                </Paper>

                {/* Rules Table */}
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>Active & Scheduled Rules</Typography>
                <Paper sx={{ border: '1px solid', borderColor: 'divider', overflow: 'hidden', borderRadius: 1 }}>
                  {loading ? (
                    <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={32} /></Box>
                  ) : (
                    <Table size="small">
                      <TableHead sx={{ bgcolor: alpha('#1a237e', 0.04) }}>
                        <TableRow>
                          {['Priority', 'Rule Type', 'Target', 'Discount', 'Fixed Price', 'Valid From', 'Valid To'].map((h, i) => (
                            <TableCell key={h} align={i === 3 || i === 4 ? 'right' : 'left'} sx={{ fontWeight: 700, py: 1.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {pricingList.map(item => (
                          <TableRow key={item.id} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{item.pricingType === 'Product' ? '1 (High)' : item.pricingType === 'Category' ? '2 (Med)' : '3 (Low)'}</TableCell>
                            <TableCell>{item.pricingType}</TableCell>
                            <TableCell sx={{ fontWeight: 500, color: '#1a237e' }}>{targetName(item)}</TableCell>
                            <TableCell align="right" sx={{ color: 'error.main', fontWeight: 600 }}>{item.discountPercentage == null ? '-' : `${item.discountPercentage}%`}</TableCell>
                            <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>{money(item.fixedPrice)}</TableCell>
                            <TableCell>{item.startDate ? new Date(item.startDate).toLocaleDateString() : 'Always'}</TableCell>
                            <TableCell>{item.endDate ? new Date(item.endDate).toLocaleDateString() : 'Forever'}</TableCell>
                          </TableRow>
                        ))}
                        {!pricingList.length && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>No pricing rules configured for this dealer.</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  )}
                </Paper>
              </TabPanel>

              <TabPanel value={tabValue} index={1}>
                <Paper sx={{ border: '1px solid', borderColor: 'divider', overflow: 'hidden', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: alpha('#1a237e', 0.04) }}>
                      <TableRow>
                        {['Log Date', 'Action', 'Rule Type', 'Target', 'Discount', 'Fixed Price'].map((h, i) => (
                          <TableCell key={h} align={i > 3 ? 'right' : 'left'} sx={{ fontWeight: 700, py: 1.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pricingHistory.map(item => (
                        <TableRow key={item.id} hover>
                          <TableCell sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>{new Date(item.createdAt).toLocaleString()}</TableCell>
                          <TableCell sx={{ fontWeight: 600, color: item.actionType === 'Create' ? 'success.main' : 'warning.main' }}>{item.actionType}</TableCell>
                          <TableCell>{item.pricingType}</TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{targetName(item)}</TableCell>
                          <TableCell align="right">{item.discountPercentage == null ? '-' : `${item.discountPercentage}%`}</TableCell>
                          <TableCell align="right">{money(item.fixedPrice)}</TableCell>
                        </TableRow>
                      ))}
                      {!pricingHistory.length && <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>No audit history found.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </Paper>
              </TabPanel>
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}

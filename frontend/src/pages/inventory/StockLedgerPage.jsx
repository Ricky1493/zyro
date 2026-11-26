import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Button, MenuItem, Autocomplete, Avatar, alpha, CircularProgress, Chip } from '@mui/material';
import { LibraryBooks, FilterAlt } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 1, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function StockLedgerPage() {
  const [ledger, setLedger] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useSelector(state => state.caAuth);

  const [filters, setFilters] = useState({
    warehouseId: '',
    productId: '',
    fromDate: '',
    toDate: ''
  });

  const fetchLedger = () => {
    if (!user?.companyId) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.warehouseId) params.append('warehouseId', filters.warehouseId);
    if (filters.productId) params.append('productId', filters.productId);
    if (filters.fromDate) params.append('fromDate', filters.fromDate);
    if (filters.toDate) params.append('toDate', filters.toDate);

    api.get(`/companies/${user.companyId}/inventory/ledger?${params.toString()}`)
      .then(res => setLedger(res.data.data.items || []))
      .catch(err => {
        console.error(err);
        toast.error('Failed to load stock ledger');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user?.companyId) {
      fetchLedger();
      api.get(`/companies/${user.companyId}/warehouses`)
        .then(res => setWarehouses((res.data.data.items || []).filter(w => w.status !== 'Inactive')));
      api.get(`/catalog/${user.companyId}/products`)
        .then(res => setProducts(res.data.data.items || []));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'Reservation': return { bg: '#fff3e0', color: '#e65100' };
      case 'Reservation Release': return { bg: '#e8f5e9', color: '#2e7d32' };
      case 'Dispatch': return { bg: '#ffebee', color: '#c62828' };
      case 'Opening Stock': return { bg: '#e3f2fd', color: '#1565c0' };
      case 'Stock Transfer': return { bg: '#f3e5f5', color: '#7b1fa2' };
      case 'Stock Adjustment': return { bg: '#e0f2f1', color: '#00695c' };
      default: return { bg: '#f5f5f5', color: '#424242' };
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Stock Ledger</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Track detailed historical inventory movements.</Typography>
        </Box>
      </Box>

      {/* ── Filter Bar ── */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 1, border: '1px solid', borderColor: 'divider', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', bgcolor: 'white', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField 
          label="Warehouse Facility" 
          name="warehouseId" select 
          value={filters.warehouseId} onChange={handleFilterChange} 
          size="small" sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
        >
          <MenuItem value="">All Warehouses</MenuItem>
          {warehouses.map(w => <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>)}
        </TextField>
        
        <Autocomplete
          options={products}
          getOptionLabel={(option) => `${option.productName} (${option.sku})`}
          onChange={(e, newValue) => setFilters({ ...filters, productId: newValue ? newValue.id : '' })}
          sx={{ minWidth: 250, '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
          size="small"
          renderInput={(params) => <TextField {...params} label="Product Filter" />}
        />

        <TextField 
          size="small" type="date" name="fromDate" label="From Date" 
          InputLabelProps={{ shrink: true }} value={filters.fromDate} onChange={handleFilterChange}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
        />
        <TextField 
          size="small" type="date" name="toDate" label="To Date" 
          InputLabelProps={{ shrink: true }} value={filters.toDate} onChange={handleFilterChange}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
        />
        <Button variant="contained" onClick={fetchLedger} startIcon={<FilterAlt />} sx={{ borderRadius: 1, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none', px: 3, height: 40 }}>
          Apply Filters
        </Button>
      </Paper>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Date', 'Type', 'Ref #', 'Warehouse', 'Product', 'In Qty', 'Out Qty', 'Net Balance'].map((h, i) => (
                  <TableCell key={h} align={h.includes('Qty') || h.includes('Balance') ? 'right' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading ledger entries…</Typography></TableCell></TableRow>
              ) : ledger.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}><LibraryBooks sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No ledger entries found</Typography></TableCell></TableRow>
              ) : (
                ledger.map((l, idx) => {
                  const style = getTransactionColor(l.transactionType);
                  return (
                    <TableRow key={l.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 500 }}>{new Date(l.transactionDate).toLocaleDateString()}</Typography></TableCell>
                      <TableCell>
                        <Chip label={l.transactionType} size="small" sx={{ fontWeight: 700, fontSize: '0.7rem', bgcolor: style.bg, color: style.color, borderRadius: 1.5 }} />
                      </TableCell>
                      <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{l.referenceNumber}</Typography></TableCell>
                      <TableCell><Typography variant="body2" fontWeight={600}>{l.warehouseName}</Typography></TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{l.productName}</Typography>
                        <Typography variant="caption" color="text.secondary">{l.sku}</Typography>
                      </TableCell>
                      <TableCell align="right"><Typography variant="body2" sx={{ fontWeight: 600, color: l.inQty > 0 ? 'success.main' : 'text.disabled' }}>{l.inQty > 0 ? `+${l.inQty}` : '—'}</Typography></TableCell>
                      <TableCell align="right"><Typography variant="body2" sx={{ fontWeight: 600, color: l.outQty > 0 ? 'error.main' : 'text.disabled' }}>{l.outQty > 0 ? `-${l.outQty}` : '—'}</Typography></TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#1a1a2e', bgcolor: alpha('#3949ab', 0.08), display: 'inline-block', px: 1.5, py: 0.5, borderRadius: 1 }}>{l.balanceQty}</Typography>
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

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Stack, Chip, TextField, InputAdornment,
  IconButton, Dialog, DialogTitle, DialogContent, Grid, MenuItem,
  Select, FormControl, InputLabel, CircularProgress, Tooltip, FormControlLabel,
  Switch
} from '@mui/material';
import {
  Refresh, Inventory2, Search, History, Close, Warning, CheckCircle,
  AccountBalanceWallet, Category
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';

export default function BillingStockPage() {
  const { user } = useSelector(s => s.caAuth || {});
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  const [stockItems, setStockItems] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(0);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  // Movement Ledger Drawer / Modal
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementLoading, setMovementLoading] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);
  const [movements, setMovements] = useState([]);

  useEffect(() => {
    loadWarehouses();
    loadStock();
  }, [companyId, selectedWarehouseId, lowStockOnly]);

  const loadWarehouses = async () => {
    try {
      const res = await billingService.getWarehouses(companyId);
      setWarehouses(res.data?.data?.items || res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadStock = async () => {
    try {
      setLoading(true);
      const res = await billingService.getStockSummary(companyId, {
        warehouseId: selectedWarehouseId,
        lowStockOnly
      });
      setStockItems(res.data?.data || []);
    } catch (err) {
      toast.error('Failed to load stock levels');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenMovements = async (item) => {
    setActiveProduct(item);
    setMovementModalOpen(true);
    try {
      setMovementLoading(true);
      const res = await billingService.getStockMovements(companyId, {
        productId: item.productId,
        warehouseId: selectedWarehouseId
      });
      setMovements(res.data?.data || []);
    } catch (err) {
      toast.error('Failed to load stock movements');
    } finally {
      setMovementLoading(false);
    }
  };

  // Filtered rows
  const filteredStock = stockItems.filter(s => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (s.productName && s.productName.toLowerCase().includes(q)) ||
      (s.sku && s.sku.toLowerCase().includes(q)) ||
      (s.barcode && s.barcode.toLowerCase().includes(q))
    );
  });

  // KPI Calculations
  const totalSkuCount = stockItems.length;
  const totalUnits = stockItems.reduce((sum, i) => sum + (parseFloat(i.availableQty) || 0), 0);
  const totalValuation = stockItems.reduce((sum, i) => sum + (parseFloat(i.valuationAmount) || 0), 0);
  const lowStockCount = stockItems.filter(i => i.isLowStock).length;

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="Stock & Inventory Balances"
        subtitle="Real-time multi-warehouse inventory levels directly integrated with POS sales and purchase bills"
        extraActions={
          <Button variant="outlined" startIcon={<Refresh />} onClick={loadStock}>
            Refresh Stock
          </Button>
        }
      />

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              TOTAL CATALOG SKUS
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
              {totalSkuCount}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              TOTAL UNITS IN STOCK
            </Typography>
            <Typography variant="h5" fontWeight={800} color="primary.main" sx={{ mt: 0.5 }}>
              {totalUnits.toLocaleString('en-IN')}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              INVENTORY VALUATION
            </Typography>
            <Typography variant="h5" fontWeight={800} color="success.main" sx={{ mt: 0.5 }}>
              ₹{totalValuation.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              LOW STOCK ALERTS (≤ 5)
            </Typography>
            <Typography variant="h5" fontWeight={800} color={lowStockCount > 0 ? 'error.main' : 'text.primary'} sx={{ mt: 0.5 }}>
              {lowStockCount}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filter Bar */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by product name, SKU, or barcode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search color="action" />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Warehouse</InputLabel>
              <Select
                value={selectedWarehouseId}
                label="Warehouse"
                onChange={(e) => setSelectedWarehouseId(e.target.value)}
              >
                <MenuItem value={0}>All Warehouses (Consolidated)</MenuItem>
                {warehouses.map(w => (
                  <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={lowStockOnly}
                  onChange={(e) => setLowStockOnly(e.target.checked)}
                  color="warning"
                />
              }
              label="Low Stock Alerts Only"
            />
          </Grid>
        </Grid>
      </Card>

      {/* Stock Table */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell>SKU / Barcode</TableCell>
                <TableCell>Item Name</TableCell>
                <TableCell>Warehouse</TableCell>
                <TableCell align="right">Available Stock</TableCell>
                <TableCell>Unit</TableCell>
                <TableCell align="right">Purchase Rate (₹)</TableCell>
                <TableCell align="right">Selling Price (₹)</TableCell>
                <TableCell align="right">Valuation (₹)</TableCell>
                <TableCell align="center">History</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : filteredStock.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                    <Inventory2 sx={{ fontSize: 48, color: '#cbd5e1', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No inventory balances found
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredStock.map((item, idx) => (
                  <TableRow key={idx} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {item.sku || '-'}
                      </Typography>
                      {item.barcode && (
                        <Typography variant="caption" color="text.secondary">
                          {item.barcode}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>
                        {item.productName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        HSN: {item.hsnCode || '-'} • GST: {item.gstRate || 18}%
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={item.warehouseName || 'All'} size="small" sx={{ height: 22 }} />
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={item.availableQty}
                        size="small"
                        color={item.availableQty <= 5 ? 'error' : 'success'}
                        sx={{ fontWeight: 800, height: 22 }}
                      />
                    </TableCell>
                    <TableCell>{item.unit || 'PCS'}</TableCell>
                    <TableCell align="right">₹{item.purchasePrice?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ₹{item.sellingPrice?.toFixed(2) || '0.00'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>
                      ₹{item.valuationAmount?.toLocaleString('en-IN', { maximumFractionDigits: 2 }) || '0.00'}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View Stock Movement Audit Trail">
                        <IconButton size="small" color="secondary" onClick={() => handleOpenMovements(item)}>
                          <History fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* ── STOCK MOVEMENT AUDIT TRAIL MODAL ─────────────────────────────── */}
      <Dialog
        open={movementModalOpen}
        onClose={() => setMovementModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #e2e8f0' }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Stock Movement Audit Ledger
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Product: {activeProduct?.productName} [SKU: {activeProduct?.sku || '-'}]
            </Typography>
          </Box>
          <IconButton onClick={() => setMovementModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {movementLoading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress size={30} />
            </Box>
          ) : movements.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 6 }}>
              No recorded stock movements for this item yet.
            </Typography>
          ) : (
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Reference #</TableCell>
                    <TableCell align="right">In Qty (+)</TableCell>
                    <TableCell align="right">Out Qty (-)</TableCell>
                    <TableCell align="right">Balance</TableCell>
                    <TableCell>Remarks</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {movements.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>{new Date(m.transactionDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip
                          label={m.transactionType}
                          size="small"
                          color={m.inQty > 0 ? 'success' : 'primary'}
                          sx={{ height: 22, fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{m.referenceNumber || '-'}</TableCell>
                      <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>
                        {m.inQty > 0 ? `+${m.inQty}` : '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'error.main', fontWeight: 700 }}>
                        {m.outQty > 0 ? `-${m.outQty}` : '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        {m.balanceQty}
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {m.remarks || '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

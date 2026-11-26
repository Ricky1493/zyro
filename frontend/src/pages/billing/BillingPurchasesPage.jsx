import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Stack, Chip, TextField, InputAdornment,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Grid,
  Autocomplete, MenuItem, Select, FormControl, InputLabel, Divider,
  CircularProgress, Tooltip, Pagination
} from '@mui/material';
import {
  Add, Inventory, Search, Visibility, Refresh, Delete,
  Close, CheckCircle, MonetizationOn, ShoppingBag, Print
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';
import { useActiveCompany } from '../../hooks/useActiveCompany';

export default function BillingPurchasesPage() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth || {});
  const activeCompany = useActiveCompany();
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  // List state
  const [bills, setBills] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');

  // Lookups
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);

  // Create Bill Modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierBillNo, setSupplierBillNo] = useState('');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(0);
  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [lineItems, setLineItems] = useState([]);

  // View & Print modals
  const [viewBill, setViewBill] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const handleViewBill = async (billId) => {
    try {
      const res = await billingService.getPurchaseBillById(companyId, billId);
      setViewBill(res.data?.data);
      setViewModalOpen(true);
    } catch (err) {
      toast.error('Failed to load purchase bill details');
    }
  };

  const handlePrintBill = async (billId) => {
    try {
      const res = await billingService.getPurchaseBillById(companyId, billId);
      setViewBill(res.data?.data);
      setPrintModalOpen(true);
    } catch (err) {
      toast.error('Failed to load purchase bill for printing');
    }
  };

  useEffect(() => {
    loadBills();
    loadLookups();
  }, [companyId, page, paymentStatusFilter]);

  const loadBills = async () => {
    try {
      setLoading(true);
      const res = await billingService.getPurchaseBills(companyId, {
        search: searchTerm,
        paymentStatus: paymentStatusFilter,
        page,
        pageSize
      });
      const data = res.data?.data || {};
      setBills(data.items || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load purchase bills');
    } finally {
      setLoading(false);
    }
  };

  const loadLookups = async () => {
    try {
      const [supRes, whRes, prodRes] = await Promise.all([
        billingService.getSuppliers(companyId, { page: 1, pageSize: 100 }),
        billingService.getWarehouses(companyId),
        billingService.getProducts(companyId, { page: 1, pageSize: 200 })
      ]);
      setSuppliers(supRes.data?.data?.items || []);
      const whList = whRes.data?.data?.items || whRes.data?.data || [];
      setWarehouses(whList);
      if (whList.length > 0) setSelectedWarehouseId(whList[0].id);
      setProducts(prodRes.data?.data?.items || prodRes.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setSelectedSupplier(null);
    setSupplierBillNo('');
    setBillDate(new Date().toISOString().split('T')[0]);
    setDueDate(new Date().toISOString().split('T')[0]);
    setPaymentMethod('Cash');
    setPaidAmount(0);
    setRemarks('');
    setLineItems([
      {
        productId: 0,
        itemName: '',
        hsnCode: '',
        quantity: 1,
        unit: 'PCS',
        purchaseRate: 0,
        gstRate: 18
      }
    ]);
    setCreateModalOpen(true);
  };

  // Line item updates
  const handleItemSelect = (index, product) => {
    if (!product) return;
    const rate = parseFloat(product.purchasePrice || product.price || 0);
    const gst = parseFloat(product.gstRate || 18);

    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId: product.id,
        itemName: product.productName,
        hsnCode: product.hsnSacCode || '9983',
        unit: product.baseUnit || 'PCS',
        purchaseRate: rate,
        gstRate: gst
      };
      return updated;
    });
  };

  const updateLineItem = (index, field, value) => {
    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addLineItem = () => {
    setLineItems(prev => [
      ...prev,
      {
        productId: 0,
        itemName: '',
        hsnCode: '',
        quantity: 1,
        unit: 'PCS',
        purchaseRate: 0,
        gstRate: 18
      }
    ]);
  };

  const removeLineItem = (index) => {
    if (lineItems.length === 1) return;
    setLineItems(prev => prev.filter((_, i) => i !== index));
  };

  // Calculations
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;

  const calculatedItems = lineItems.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const rate = parseFloat(item.purchaseRate) || 0;
    const gstRate = parseFloat(item.gstRate) || 0;

    const lineTaxable = qty * rate;
    const cgst = (lineTaxable * (gstRate / 2)) / 100;
    const sgst = (lineTaxable * (gstRate / 2)) / 100;
    const lineTotal = lineTaxable + cgst + sgst;

    totalTaxable += lineTaxable;
    totalCgst += cgst;
    totalSgst += sgst;

    return {
      ...item,
      taxableValue: lineTaxable,
      cgstRate: gstRate / 2,
      cgstAmount: cgst,
      sgstRate: gstRate / 2,
      sgstAmount: sgst,
      igstRate: 0,
      igstAmount: 0,
      totalAmount: lineTotal
    };
  });

  const rawTotal = totalTaxable + totalCgst + totalSgst;
  const grandTotal = Math.round(rawTotal);
  const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

  // Submit Purchase Bill
  const handleSavePurchaseBill = async () => {
    if (!selectedSupplier) {
      toast.error('Select a vendor / supplier');
      return;
    }
    const validItems = calculatedItems.filter(i => i.productId > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one inward product with quantity');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        warehouseId: selectedWarehouseId,
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.supplierName,
        supplierBillNo: supplierBillNo || 'PB-REF',
        billDate,
        dueDate,
        totalTaxableAmount: Math.round(totalTaxable * 100) / 100,
        totalCgst: Math.round(totalCgst * 100) / 100,
        totalSgst: Math.round(totalSgst * 100) / 100,
        totalIgst: 0,
        roundOff,
        grandTotal,
        paidAmount: parseFloat(paidAmount) || 0,
        paymentMethod,
        remarks,
        items: validItems
      };

      const res = await billingService.createPurchaseBill(companyId, payload);
      toast.success(`Purchase Bill recorded! #${res.data?.data?.billNo || ''} (Stock updated)`);
      setCreateModalOpen(false);
      loadBills();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record purchase bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="Purchases & Vendor Bills"
        subtitle="Inward purchase bills, landed costs, input tax credit (ITC) and inventory stock sync"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadBills}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/billing/purchases/new')}
              sx={{ fontWeight: 700 }}
            >
              Record Purchase Bill
            </Button>
          </Stack>
        }
      />

      {/* Filter Bar */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Bill #, Supplier name or ref..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadBills(); }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search color="action" />
                  </InputAdornment>
                )
              }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Payment Status</InputLabel>
              <Select
                value={paymentStatusFilter}
                label="Payment Status"
                onChange={(e) => setPaymentStatusFilter(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
                <MenuItem value="Partial">Partial</MenuItem>
                <MenuItem value="Unpaid">Unpaid</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Button fullWidth variant="outlined" onClick={loadBills}>
              Apply Filters
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Purchase Bills Table */}
      <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell>Bill #</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Supplier / Vendor</TableCell>
                <TableCell>Supplier Ref #</TableCell>
                <TableCell>Warehouse</TableCell>
                <TableCell align="right">Taxable (₹)</TableCell>
                <TableCell align="right">GST (₹)</TableCell>
                <TableCell align="right">Total (₹)</TableCell>
                <TableCell align="center">Payment</TableCell>
                <TableCell align="center">Stock Sync</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : bills.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                    <ShoppingBag sx={{ fontSize: 48, color: '#cbd5e1', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No purchase bills recorded yet
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Click 'Record Purchase Bill' above to inward goods and update inventory stock.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                bills.map((b) => (
                  <TableRow key={b.id} hover>
                    <TableCell>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color="primary"
                        sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                        onClick={() => handleViewBill(b.id)}
                      >
                        {b.billNo}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(b.billDate).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {b.supplierName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {b.supplierBillNo || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={b.warehouseName || 'Default WH'} size="small" sx={{ height: 22 }} />
                    </TableCell>
                    <TableCell align="right">₹{b.totalTaxableAmount?.toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right">
                      ₹{((b.totalCgst || 0) + (b.totalSgst || 0) + (b.totalIgst || 0))?.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={800} color="success.main">
                        ₹{b.grandTotal?.toLocaleString('en-IN')}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={b.paymentStatus}
                        size="small"
                        color={
                          b.paymentStatus === 'Paid' ? 'success' :
                            b.paymentStatus === 'Partial' ? 'warning' : 'error'
                        }
                        sx={{ fontWeight: 700, height: 22 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Stock automatically incremented in warehouse">
                        <Chip
                          icon={<CheckCircle sx={{ fontSize: '14px !important' }} />}
                          label="Synced"
                          size="small"
                          color="success"
                          variant="outlined"
                          sx={{ height: 22, fontWeight: 700 }}
                        />
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="View Bill Details & Items">
                          <IconButton size="small" color="info" onClick={() => handleViewBill(b.id)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Print Purchase Bill">
                          <IconButton size="small" color="primary" onClick={() => handlePrintBill(b.id)}>
                            <Print fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {totalCount > pageSize && (
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #e2e8f0' }}>
            <Pagination
              count={Math.ceil(totalCount / pageSize)}
              page={page}
              onChange={(_, p) => setPage(p)}
              color="primary"
            />
          </Box>
        )}
      </Card>

      {/* ── RECORD PURCHASE BILL MODAL ────────────────────────────────────── */}
      <Dialog
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Record Inward Purchase Bill</span>
          <IconButton onClick={() => setCreateModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Grid container spacing={2.5}>
            {/* Header: Supplier & Bill details */}
            <Grid item xs={12} md={4}>
              <Autocomplete
                size="small"
                options={suppliers}
                value={selectedSupplier}
                getOptionLabel={(s) => `${s.supplierName} (${s.gstin || s.mobile || 'Vendor'})`}
                onChange={(_, val) => setSelectedSupplier(val)}
                renderInput={(params) => <TextField {...params} label="Select Supplier / Vendor *" />}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Supplier Bill / Invoice Ref #"
                placeholder="e.g. SUP-INV-904"
                value={supplierBillNo}
                onChange={(e) => setSupplierBillNo(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={2.5}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Bill Date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} md={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Destination Warehouse</InputLabel>
                <Select
                  value={selectedWarehouseId}
                  label="Destination Warehouse"
                  onChange={(e) => setSelectedWarehouseId(e.target.value)}
                >
                  {warehouses.map(w => (
                    <MenuItem key={w.id} value={w.id}>
                      {w.warehouseName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Inward Items Table */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                INWARD GOODS & INVENTORY IMPACT (Auto-updates warehouse stock)
              </Typography>

              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                    <TableRow>
                      <TableCell width="38%">Product / Item *</TableCell>
                      <TableCell width="12%">HSN</TableCell>
                      <TableCell width="12%">Inward Qty</TableCell>
                      <TableCell width="15%">Purchase Rate (₹)</TableCell>
                      <TableCell width="10%">GST %</TableCell>
                      <TableCell align="right" width="15%">Total (₹)</TableCell>
                      <TableCell width="4%"></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {lineItems.map((item, idx) => {
                      const calculated = calculatedItems[idx] || {};
                      return (
                        <TableRow key={idx}>
                          <TableCell>
                            <Autocomplete
                              size="small"
                              options={products}
                              getOptionLabel={(p) => `${p.productName} [SKU: ${p.sku || '-'}]`}
                              value={products.find(p => p.id === item.productId) || null}
                              onChange={(_, val) => handleItemSelect(idx, val)}
                              renderInput={(params) => <TextField {...params} placeholder="Select catalog item..." />}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              value={item.hsnCode}
                              onChange={(e) => updateLineItem(idx, 'hsnCode', e.target.value)}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={item.quantity}
                              onChange={(e) => updateLineItem(idx, 'quantity', parseFloat(e.target.value) || 0)}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={item.purchaseRate}
                              onChange={(e) => updateLineItem(idx, 'purchaseRate', parseFloat(e.target.value) || 0)}
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              value={item.gstRate}
                              onChange={(e) => updateLineItem(idx, 'gstRate', parseFloat(e.target.value))}
                            >
                              <MenuItem value={0}>0%</MenuItem>
                              <MenuItem value={5}>5%</MenuItem>
                              <MenuItem value={12}>12%</MenuItem>
                              <MenuItem value={18}>18%</MenuItem>
                              <MenuItem value={28}>28%</MenuItem>
                            </Select>
                          </TableCell>
                          <TableCell align="right">
                            <Typography variant="body2" fontWeight={700}>
                              ₹{(calculated.totalAmount || 0).toFixed(2)}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <IconButton size="small" color="error" onClick={() => removeLineItem(idx)}>
                              <Delete fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>

              <Button startIcon={<Add />} onClick={addLineItem} sx={{ mt: 1 }}>
                Add Inward Item
              </Button>
            </Grid>

            {/* Bottom: Payment & Totals */}
            <Grid item xs={12} md={6}>
              <Stack spacing={2}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Payment Method</InputLabel>
                      <Select
                        value={paymentMethod}
                        label="Payment Method"
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <MenuItem value="Cash">Cash</MenuItem>
                        <MenuItem value="Bank Transfer">Bank Transfer / NEFT</MenuItem>
                        <MenuItem value="Cheque">Cheque</MenuItem>
                        <MenuItem value="Due">Vendor Credit (Due)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Paid Amount (₹)"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                    />
                  </Grid>
                </Grid>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                  label="Remarks / Transport Details"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </Stack>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
                <Stack spacing={1}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Taxable Amount:</Typography>
                    <Typography variant="body2" fontWeight={600}>₹{totalTaxable.toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Input CGST:</Typography>
                    <Typography variant="body2" fontWeight={600}>₹{totalCgst.toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Input SGST:</Typography>
                    <Typography variant="body2" fontWeight={600}>₹{totalSgst.toFixed(2)}</Typography>
                  </Box>
                  {roundOff !== 0 && (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Round Off:</Typography>
                      <Typography variant="body2" fontWeight={600}>{roundOff > 0 ? `+₹${roundOff}` : `-₹${Math.abs(roundOff)}`}</Typography>
                    </Box>
                  )}
                  <Divider />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
                    <Typography variant="h5" fontWeight={800} color="success.main">
                      ₹{grandTotal.toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                </Stack>
              </Card>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setCreateModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={handleSavePurchaseBill}
            disabled={submitting}
            sx={{ fontWeight: 700, px: 3 }}
          >
            {submitting ? <CircularProgress size={22} color="inherit" /> : 'Save & Update Inventory'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── PURCHASE BILL DETAILS MODAL ─────────────────────────────────────── */}
      <Dialog
        open={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Inventory color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={800}>
                Purchase Bill Details • {viewBill?.billNo}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {activeCompany.companyName || user?.companyName || 'Company'} • Vendor Inward Date: {viewBill?.billDate ? new Date(viewBill.billDate).toLocaleDateString() : '-'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Print />}
              onClick={() => { setViewModalOpen(false); setPrintModalOpen(true); }}
            >
              Print Bill
            </Button>
            <IconButton onClick={() => setViewModalOpen(false)} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          {viewBill && (
            <Stack spacing={2.5}>
              {/* Summary Cards */}
              <Grid container spacing={2}>
                {/* Vendor Card */}
                <Grid size={{ xs: 12, md: 5 }}>
                  <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', height: '100%' }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      SUPPLIER / VENDOR DETAILS
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 0.5 }}>
                      {viewBill.supplierName}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Vendor Invoice Ref: <strong>{viewBill.supplierBillNo || 'N/A'}</strong>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Mobile: {viewBill.supplierMobile || '-'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Address: {viewBill.billingAddress || viewBill.address || '-'}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      {viewBill.supplierGstin ? (
                        <Chip label={`GSTIN: ${viewBill.supplierGstin}`} size="small" color="primary" sx={{ fontWeight: 700 }} />
                      ) : (
                        <Chip label="Unregistered Supplier" size="small" sx={{ bgcolor: '#fef3c7', color: '#92400e', fontWeight: 700 }} />
                      )}
                    </Box>
                  </Card>
                </Grid>

                {/* Warehouse & Fulfillment */}
                <Grid size={{ xs: 12, md: 3.5 }}>
                  <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', height: '100%' }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      INWARD LOCATION & PAYMENT
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      <strong>Billed To:</strong> {activeCompany.companyName || user?.companyName || 'Company'}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Destination Warehouse:</strong> {viewBill.warehouseName || 'Central Warehouse'}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Payment Method:</strong> {viewBill.paymentMethod || 'Bank Transfer'}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Payment Status:</strong>{' '}
                      <Chip
                        label={viewBill.paymentStatus || 'Paid'}
                        size="small"
                        color={viewBill.paymentStatus === 'Paid' ? 'success' : 'warning'}
                        sx={{ height: 20, fontSize: '0.72rem', fontWeight: 700 }}
                      />
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <Chip
                        icon={<CheckCircle sx={{ fontSize: '14px !important' }} />}
                        label="Stock Synced in Inventory"
                        size="small"
                        color="success"
                        variant="outlined"
                        sx={{ fontWeight: 700 }}
                      />
                    </Box>
                  </Card>
                </Grid>

                {/* Total KPI */}
                <Grid size={{ xs: 12, md: 3.5 }}>
                  <Card sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 1, border: '1px solid #bbf7d0', height: '100%' }}>
                    <Typography variant="caption" fontWeight={700} color="success.dark">
                      TOTAL INWARD BILL
                    </Typography>
                    <Typography variant="h5" fontWeight={900} color="success.dark" sx={{ my: 0.5 }}>
                      ₹{viewBill.grandTotal?.toLocaleString('en-IN')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Paid: ₹{(viewBill.paidAmount || 0)?.toLocaleString('en-IN')}
                    </Typography>
                    <Typography variant="caption" color={viewBill.balanceAmount > 0 ? 'error.main' : 'text.secondary'} display="block" fontWeight={600}>
                      Payable Due: ₹{(viewBill.balanceAmount || 0)?.toLocaleString('en-IN')}
                    </Typography>
                  </Card>
                </Grid>
              </Grid>

              {/* Line Items Table */}
              <Box>
                <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>
                  Inwarded Goods & Line Items
                </Typography>
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #cbd5e1', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 800 } }}>
                      <TableRow>
                        <TableCell>#</TableCell>
                        <TableCell>Item Description</TableCell>
                        <TableCell>HSN</TableCell>
                        <TableCell align="right">Qty Inwarded</TableCell>
                        <TableCell align="right">Purchase Rate (₹)</TableCell>
                        <TableCell align="right">Taxable (₹)</TableCell>
                        <TableCell align="center">GST %</TableCell>
                        <TableCell align="right">Total (₹)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(viewBill.items || []).map((it, idx) => (
                        <TableRow key={idx} hover>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{it.itemName}</Typography>
                          </TableCell>
                          <TableCell>{it.hsnCode || '-'}</TableCell>
                          <TableCell align="right">{it.quantity} {it.unit}</TableCell>
                          <TableCell align="right">₹{it.purchaseRate?.toFixed(2)}</TableCell>
                          <TableCell align="right">₹{it.taxableValue?.toFixed(2)}</TableCell>
                          <TableCell align="center">{it.gstRate}%</TableCell>
                          <TableCell align="right" fontWeight={700}>₹{it.totalAmount?.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              {/* Summary Bottom */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 7 }}>
                  {viewBill.remarks && (
                    <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        REMARKS / INWARD NOTES
                      </Typography>
                      <Typography variant="body2">{viewBill.remarks}</Typography>
                    </Box>
                  )}
                </Grid>
                <Grid size={{ xs: 12, md: 5 }}>
                  <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
                    <Stack spacing={1}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Total Taxable Value:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{viewBill.totalTaxableAmount?.toFixed(2)}</Typography>
                      </Box>
                      {viewBill.totalCgst > 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Input CGST:</Typography>
                          <Typography variant="body2" fontWeight={600}>₹{viewBill.totalCgst?.toFixed(2)}</Typography>
                        </Box>
                      )}
                      {viewBill.totalSgst > 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Input SGST:</Typography>
                          <Typography variant="body2" fontWeight={600}>₹{viewBill.totalSgst?.toFixed(2)}</Typography>
                        </Box>
                      )}
                      {viewBill.totalIgst > 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Input IGST:</Typography>
                          <Typography variant="body2" fontWeight={600}>₹{viewBill.totalIgst?.toFixed(2)}</Typography>
                        </Box>
                      )}
                      {viewBill.roundOff !== 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Round Off:</Typography>
                          <Typography variant="body2">₹{viewBill.roundOff}</Typography>
                        </Box>
                      )}
                      <Divider />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="subtitle1" fontWeight={800}>Grand Total:</Typography>
                        <Typography variant="subtitle1" fontWeight={900} color="success.main">
                          ₹{viewBill.grandTotal?.toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Stack>
                  </Card>
                </Grid>
              </Grid>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setViewModalOpen(false)}>Close</Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Print />}
            onClick={() => { setViewModalOpen(false); setPrintModalOpen(true); }}
          >
            Open Printable Bill
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── PRINTABLE PURCHASE BILL MODAL ──────────────────────────────────── */}
      <Dialog
        open={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" fontWeight={800}>Purchase Inward Bill Preview</Typography>
          <IconButton onClick={() => setPrintModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {viewBill && (
            <Box
              id="printable-purchase-bill"
              sx={{
                p: 4,
                bgcolor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 1,
                fontFamily: '"Inter", sans-serif'
              }}
            >
              {/* Header */}
              <Grid container spacing={2} sx={{ borderBottom: '2px solid #0f172a', pb: 2, mb: 3 }}>
                <Grid size={{ xs: 6 }}>
                  <Typography variant="h5" fontWeight={900} color="primary">
                    {activeCompany.companyName || user?.companyName || 'COMPANY'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {activeCompany.address || 'Inward Store'} • Warehouse: {viewBill.warehouseName || 'Central WH'}
                  </Typography>
                  {activeCompany.gstin ? (
                    <Typography variant="body2" fontWeight={600}>
                      GSTIN: {activeCompany.gstin} {activeCompany.mobile ? `• Ph: ${activeCompany.mobile}` : ''}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      {activeCompany.email ? `Email: ${activeCompany.email}` : ''} {activeCompany.mobile ? `• Ph: ${activeCompany.mobile}` : ''}
                    </Typography>
                  )}
                </Grid>
                <Grid size={{ xs: 6 }} sx={{ textAlign: 'right' }}>
                  <Typography variant="h5" fontWeight={900} color="text.secondary">
                    PURCHASE INWARD VOUCHER
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="primary">
                    Internal Bill #: {viewBill.billNo}
                  </Typography>
                  <Typography variant="body2">
                    Vendor Ref #: <strong>{viewBill.supplierBillNo || 'N/A'}</strong>
                  </Typography>
                  <Typography variant="body2">
                    Date: {new Date(viewBill.billDate).toLocaleDateString()}
                  </Typography>
                </Grid>
              </Grid>

              {/* Vendor Details */}
              <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', mb: 3 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  PURCHASED FROM / SUPPLIER:
                </Typography>
                <Typography variant="subtitle1" fontWeight={800}>
                  {viewBill.supplierName}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Mobile: {viewBill.supplierMobile || '-'} • Address: {viewBill.billingAddress || '-'}
                </Typography>
                {viewBill.supplierGstin && (
                  <Typography variant="body2" fontWeight={600} color="primary">
                    Supplier GSTIN: {viewBill.supplierGstin}
                  </Typography>
                )}
              </Box>

              {/* Items Table */}
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #cbd5e1', mb: 3 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f1f5f9', '& th': { fontWeight: 800 } }}>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Item Description</TableCell>
                      <TableCell>HSN</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Rate (₹)</TableCell>
                      <TableCell align="right">Taxable (₹)</TableCell>
                      <TableCell align="center">GST %</TableCell>
                      <TableCell align="right">Total (₹)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(viewBill.items || []).map((it, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell fontWeight={600}>{it.itemName}</TableCell>
                        <TableCell>{it.hsnCode || '-'}</TableCell>
                        <TableCell align="right">{it.quantity} {it.unit}</TableCell>
                        <TableCell align="right">₹{it.purchaseRate?.toFixed(2)}</TableCell>
                        <TableCell align="right">₹{it.taxableValue?.toFixed(2)}</TableCell>
                        <TableCell align="center">{it.gstRate}%</TableCell>
                        <TableCell align="right" fontWeight={700}>₹{it.totalAmount?.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Totals Breakdown */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 6 }}>
                  <Box sx={{ p: 2, border: '1px dashed #cbd5e1', borderRadius: 1 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      INWARD AUDIT & STOCK STATUS:
                    </Typography>
                    <Typography variant="body2" fontWeight={600} color="success.main">
                      ✓ Stock Inward Complete & Synced
                    </Typography>
                    <Typography variant="body2">Payment Method: {viewBill.paymentMethod || 'Cash'}</Typography>
                    <Typography variant="body2">Status: {viewBill.paymentStatus}</Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Stack spacing={0.8}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2">Total Taxable Value:</Typography>
                      <Typography variant="body2" fontWeight={600}>₹{viewBill.totalTaxableAmount?.toFixed(2)}</Typography>
                    </Box>
                    {viewBill.totalCgst > 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Input CGST:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{viewBill.totalCgst?.toFixed(2)}</Typography>
                      </Box>
                    )}
                    {viewBill.totalSgst > 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Input SGST:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{viewBill.totalSgst?.toFixed(2)}</Typography>
                      </Box>
                    )}
                    {viewBill.totalIgst > 0 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">Input IGST:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{viewBill.totalIgst?.toFixed(2)}</Typography>
                      </Box>
                    )}
                    <Divider />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
                      <Typography variant="h6" fontWeight={800} color="success.main">
                        ₹{viewBill.grandTotal?.toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  </Stack>
                </Grid>
              </Grid>

              {/* Signatory */}
              <Box sx={{ mt: 5, pt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" fontWeight={700}>For {activeCompany.companyName || user?.companyName || 'Company'}</Typography>
                  <Box sx={{ height: 40 }} />
                  <Typography variant="caption" color="text.secondary">Store Manager / Receiver</Typography>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setPrintModalOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<Print />} onClick={() => window.print()}>
            Print Voucher (A4)
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

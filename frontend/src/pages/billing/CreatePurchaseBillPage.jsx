import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Stack, Chip, TextField, InputAdornment,
  IconButton, Grid, Autocomplete, MenuItem, Select, FormControl,
  InputLabel, Divider, CircularProgress, Tooltip
} from '@mui/material';
import {
  ArrowBack, Save, Add, Delete, Inventory, Business, CheckCircle
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';
import { useActiveCompany } from '../../hooks/useActiveCompany';

const COMMON_UNITS = ['PCS', 'KG', 'LTR', 'GMS', 'MTR', 'BOX', 'PACKET', 'SET'];

export default function CreatePurchaseBillPage() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth || {});
  const activeCompany = useActiveCompany();
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  // Supplier & Bill details
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierBillNo, setSupplierBillNo] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(0);

  const [billDate, setBillDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [paidAmount, setPaidAmount] = useState('');
  const [remarks, setRemarks] = useState('');

  // Catalog Products
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);

  // Line items
  const [lineItems, setLineItems] = useState([
    {
      productId: 0,
      itemName: '',
      hsnCode: '',
      quantity: 1,
      unit: 'PCS',
      purchaseRate: 0,
      gstRate: 5
    }
  ]);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadLookups();
  }, [companyId]);

  const loadLookups = async () => {
    try {
      setProductsLoading(true);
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
      toast.error('Failed to load suppliers, warehouses, or products');
    } finally {
      setProductsLoading(false);
    }
  };

  const handleProductSelect = (index, prod) => {
    if (!prod) return;
    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId: prod.id,
        itemName: prod.productName,
        hsnCode: prod.hsnSacCode || '9983',
        unit: prod.baseUnit || 'PCS',
        purchaseRate: parseFloat(prod.costPrice || prod.purchasePrice || (prod.sellingPrice ? prod.sellingPrice * 0.7 : 0)),
        gstRate: parseFloat(prod.gstRate || 5)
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
        gstRate: 5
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

    const taxable = qty * rate;
    const cgst = (taxable * (gstRate / 2)) / 100;
    const sgst = (taxable * (gstRate / 2)) / 100;
    const total = taxable + cgst + sgst;

    totalTaxable += taxable;
    totalCgst += cgst;
    totalSgst += sgst;

    return {
      ...item,
      quantity: qty,
      purchaseRate: rate,
      taxableValue: Math.round(taxable * 100) / 100,
      cgstRate: gstRate / 2,
      cgstAmount: Math.round(cgst * 100) / 100,
      sgstRate: gstRate / 2,
      sgstAmount: Math.round(sgst * 100) / 100,
      igstRate: 0,
      igstAmount: 0,
      totalAmount: Math.round(total * 100) / 100
    };
  });

  const rawTotal = totalTaxable + totalCgst + totalSgst;
  const grandTotal = Math.round(rawTotal);
  const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

  const handleSave = async () => {
    if (!selectedSupplier) {
      toast.error('Select a vendor / supplier');
      return;
    }
    if (!supplierBillNo.trim()) {
      toast.error('Enter Vendor Invoice / Bill Number');
      return;
    }

    const validItems = calculatedItems.filter(i => (i.itemName || i.productId > 0) && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one line item with valid product and quantity');
      return;
    }

    const effectivePaid = paidAmount === '' ? grandTotal : (parseFloat(paidAmount) || 0);

    const payload = {
      warehouseId: selectedWarehouseId,
      supplierId: selectedSupplier.id,
      supplierName: selectedSupplier.supplierName,
      supplierBillNo: supplierBillNo.trim(),
      billDate,
      dueDate,
      totalTaxableAmount: Math.round(totalTaxable * 100) / 100,
      totalCgst: Math.round(totalCgst * 100) / 100,
      totalSgst: Math.round(totalSgst * 100) / 100,
      totalIgst: 0,
      roundOff,
      grandTotal,
      paidAmount: effectivePaid,
      paymentMethod,
      remarks,
      items: validItems.map(i => ({
        productId: i.productId ? parseInt(i.productId) : null,
        itemName: i.itemName,
        hsnCode: i.hsnCode || '',
        quantity: parseFloat(i.quantity) || 1,
        unit: i.unit || 'Pcs',
        purchaseRate: parseFloat(i.purchaseRate) || 0,
        taxableValue: parseFloat(i.taxableValue) || 0,
        gstRate: parseFloat(i.gstRate) || 0,
        cgstRate: parseFloat(i.cgstRate) || 0,
        cgstAmount: parseFloat(i.cgstAmount) || 0,
        sgstRate: parseFloat(i.sgstRate) || 0,
        sgstAmount: parseFloat(i.sgstAmount) || 0,
        igstRate: parseFloat(i.igstRate) || 0,
        igstAmount: parseFloat(i.igstAmount) || 0,
        totalAmount: parseFloat(i.totalAmount) || 0
      }))
    };

    try {
      setSubmitting(true);
      const res = await billingService.createPurchaseBill(companyId, payload);
      toast.success(`Purchase Bill recorded! #${res.data?.data?.billNo || ''} (Inventory Stock updated)`);
      navigate('/ca/billing/purchases');
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to record purchase bill');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box', pb: 8 }}>
      <DashboardHeader
        title="Record Inward Purchase Bill"
        subtitle="Log inward vendor shipments, update physical warehouse inventory stock, and track Input Tax Credit (ITC)"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/billing/purchases')}
            >
              Back to Purchase Bills
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<Save />}
              onClick={handleSave}
              disabled={submitting}
              sx={{ fontWeight: 700, px: 3 }}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : 'Post Purchase Bill & Inward Stock'}
            </Button>
          </Stack>
        }
      />

      {/* ── SECTION 1: SUPPLIER & INWARD DETAILS ─────────────────────────── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Business color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Supplier & Destination Warehouse
            </Typography>
          </Box>
          <Chip
            label={`Billed To: ${activeCompany.companyName || user?.companyName || 'Company'}`}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Box>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Autocomplete
              size="small"
              options={suppliers}
              value={selectedSupplier}
              getOptionLabel={(s) => `${s.supplierName} • ${s.gstin ? `GST: ${s.gstin}` : 'Unregistered'} • ${s.city || ''}`}
              onChange={(_, val) => setSelectedSupplier(val)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  required
                  label="Select Vendor / Supplier *"
                  placeholder="Search supplier..."
                />
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              required
              size="small"
              label="Vendor Bill / Invoice #"
              placeholder="e.g. INV-2026-901"
              value={supplierBillNo}
              onChange={(e) => setSupplierBillNo(e.target.value)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Destination Warehouse *</InputLabel>
              <Select
                value={selectedWarehouseId}
                label="Destination Warehouse *"
                onChange={(e) => setSelectedWarehouseId(e.target.value)}
              >
                {warehouses.map(w => (
                  <MenuItem key={w.id} value={w.id}>{w.warehouseName}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 1.5 }}>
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

          <Grid size={{ xs: 12, sm: 6, md: 1.5 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="Due Date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        </Grid>
      </Card>

      {/* ── SECTION 2: INWARD LINE ITEMS ─────────────────────────────────── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <Inventory color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Inward Stock Items
            </Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Stock quantities will be added to the selected warehouse immediately upon posting
          </Typography>
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell width="3%">#</TableCell>
                <TableCell width="35%">Product Description</TableCell>
                <TableCell width="12%">HSN/SAC</TableCell>
                <TableCell width="10%">Inward Qty</TableCell>
                <TableCell width="10%">Unit</TableCell>
                <TableCell width="12%" align="right">Purchase Rate (₹)</TableCell>
                <TableCell width="8%" align="center">GST %</TableCell>
                <TableCell width="10%" align="right">Amount (₹)</TableCell>
                <TableCell width="5%" align="center"></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {calculatedItems.map((item, idx) => (
                <TableRow key={idx} hover>
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>{idx + 1}</TableCell>
                  <TableCell>
                    <Autocomplete
                      size="small"
                      options={products}
                      getOptionLabel={(p) => typeof p === 'string' ? p : `${p.productName} [SKU: ${p.sku || '-'}]`}
                      value={products.find(p => p.id === item.productId) || (item.itemName ? { id: item.productId, productName: item.itemName, costPrice: item.purchaseRate } : null)}
                      freeSolo
                      onChange={(_, val) => {
                        if (typeof val === 'string') {
                          updateLineItem(idx, 'itemName', val);
                        } else if (val) {
                          handleProductSelect(idx, val);
                        }
                      }}
                      onInputChange={(_, val, reason) => {
                        if (reason === 'input') {
                          updateLineItem(idx, 'itemName', val);
                        }
                      }}
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          placeholder="Select catalog product or type item name..."
                        />
                      )}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      placeholder="HSN"
                      value={item.hsnCode}
                      onChange={(e) => updateLineItem(idx, 'hsnCode', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ step: '0.01', min: '0.01' }}
                      value={item.quantity}
                      onChange={(e) => updateLineItem(idx, 'quantity', e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      fullWidth
                      value={item.unit || 'PCS'}
                      onChange={(e) => updateLineItem(idx, 'unit', e.target.value)}
                    >
                      {COMMON_UNITS.map(u => (
                        <MenuItem key={u} value={u}>{u}</MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell align="right">
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ step: '0.01', min: '0', style: { textAlign: 'right' } }}
                      value={item.purchaseRate}
                      onChange={(e) => updateLineItem(idx, 'purchaseRate', e.target.value)}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Select
                      size="small"
                      value={item.gstRate}
                      onChange={(e) => updateLineItem(idx, 'gstRate', e.target.value)}
                      sx={{ minWidth: 70 }}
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
                      ₹{item.totalAmount.toFixed(2)}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => removeLineItem(idx)}
                      disabled={calculatedItems.length === 1}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 2 }}>
          <Button startIcon={<Add />} variant="outlined" onClick={addLineItem}>
            Add Line Item
          </Button>
        </Box>
      </Card>

      {/* ── SECTION 3: PAYMENT & SUMMARY ─────────────────────────────────── */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Payment & Inward Reference
            </Typography>

            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Payment Method</InputLabel>
                  <Select
                    value={paymentMethod}
                    label="Payment Method"
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <MenuItem value="Bank Transfer">Bank Transfer (NEFT/RTGS)</MenuItem>
                    <MenuItem value="Cheque">Cheque</MenuItem>
                    <MenuItem value="UPI">UPI / QR Code</MenuItem>
                    <MenuItem value="Cash">Cash</MenuItem>
                    <MenuItem value="Credit">Credit / Unpaid</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Amount Paid (₹)"
                  type="number"
                  placeholder={`Full: ₹${grandTotal}`}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  helperText={
                    paidAmount !== '' && parseFloat(paidAmount) < grandTotal
                      ? `Payable Balance: ₹${(grandTotal - (parseFloat(paidAmount) || 0)).toFixed(2)}`
                      : 'Leave blank to mark fully paid'
                  }
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  size="small"
                  label="Inward Remarks / Vehicle / Delivery Challan"
                  placeholder="e.g. Transporter: VRL Logistics, LR # 88291..."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </Grid>
            </Grid>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Purchase Bill Summary
            </Typography>

            <Stack spacing={1.5} sx={{ my: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Taxable Subtotal:</Typography>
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
                <Typography variant="h4" fontWeight={900} color="primary.main">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </Typography>
              </Box>
            </Stack>

            <Button
              fullWidth
              variant="contained"
              color="primary"
              size="large"
              startIcon={<CheckCircle />}
              onClick={handleSave}
              disabled={submitting}
              sx={{ py: 1.5, mt: 2, fontWeight: 800 }}
            >
              Post Purchase Bill & Sync Stock
            </Button>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Stack, Chip, TextField, InputAdornment,
  IconButton, Grid, Autocomplete, MenuItem, Select, FormControl,
  InputLabel, Divider, CircularProgress, Tooltip, Switch, FormControlLabel,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import {
  ArrowBack, Save, Print, Add, Delete, Search, CheckCircle,
  AccountCircle, PersonAdd, Business, Close, QrCodeScanner
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';
import { useActiveCompany } from '../../hooks/useActiveCompany';

const INDIAN_STATES = [
  { code: '27', name: 'Maharashtra' },
  { code: '24', name: 'Gujarat' },
  { code: '29', name: 'Karnataka' },
  { code: '07', name: 'Delhi' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '36', name: 'Telangana' },
  { code: '19', name: 'West Bengal' },
  { code: '08', name: 'Rajasthan' },
  { code: '23', name: 'Madhya Pradesh' }
];

const COMMON_UNITS = ['PCS', 'KG', 'LTR', 'GMS', 'MTR', 'BOX', 'PACKET', 'SET'];

export default function CreateSalesInvoicePage() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth || {});
  const activeCompany = useActiveCompany();
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  // Customer mode: registered vs ad-hoc (not in system)
  const [isAdHocCustomer, setIsAdHocCustomer] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  // Ad-hoc fields
  const [adHocName, setAdHocName] = useState('');
  const [adHocMobile, setAdHocMobile] = useState('');
  const [adHocGstin, setAdHocGstin] = useState('');
  const [adHocAddress, setAdHocAddress] = useState('');

  // Invoice Header
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [placeOfSupply, setPlaceOfSupply] = useState('27'); // Maharashtra default
  const [companyState] = useState('27');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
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
      sku: '',
      barcode: '',
      hsnCode: '',
      quantity: 1,
      unit: 'PCS',
      unitPrice: 0,
      discountPercent: 0,
      gstRate: 18
    }
  ]);

  // Submission & Print
  const [submitting, setSubmitting] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  useEffect(() => {
    loadLookups();
  }, [companyId]);

  const loadLookups = async () => {
    try {
      setProductsLoading(true);
      const [custRes, prodRes] = await Promise.all([
        billingService.getCustomers(companyId, { page: 1, pageSize: 100 }),
        billingService.getProducts(companyId, { page: 1, pageSize: 200 })
      ]);
      setCustomers(custRes.data?.data?.items || []);
      setProducts(prodRes.data?.data?.items || prodRes.data?.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load customers or products');
    } finally {
      setProductsLoading(false);
    }
  };

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    if (customer) {
      if (customer.stateCode) {
        setPlaceOfSupply(customer.stateCode);
      }
    }
  };

  const handleGstinChange = (gstVal) => {
    setAdHocGstin(gstVal);
    if (gstVal && gstVal.length >= 2) {
      const statePrefix = gstVal.substring(0, 2);
      const matched = INDIAN_STATES.find(s => s.code === statePrefix);
      if (matched) {
        setPlaceOfSupply(statePrefix);
      }
    }
  };

  // Line items manipulation
  const handleProductSelect = (index, prod) => {
    if (!prod) return;
    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId: prod.id,
        itemName: prod.productName,
        sku: prod.sku || '',
        barcode: prod.barcode || '',
        hsnCode: prod.hsnSacCode || '9983',
        unit: prod.baseUnit || 'PCS',
        unitPrice: parseFloat(prod.sellingPrice || prod.price || 0),
        gstRate: parseFloat(prod.gstRate || 0)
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
        sku: '',
        barcode: '',
        hsnCode: '',
        quantity: 1,
        unit: 'PCS',
        unitPrice: 0,
        discountPercent: 0,
        gstRate: 18
      }
    ]);
  };

  const removeLineItem = (index) => {
    if (lineItems.length === 1) return;
    setLineItems(prev => prev.filter((_, i) => i !== index));
  };

  // Calculations
  const isInterState = placeOfSupply !== companyState;
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalDiscount = 0;

  const calculatedItems = lineItems.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unitPrice) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = parseFloat(item.gstRate) || 0;

    const gross = qty * price;
    const disc = (gross * discPct) / 100;
    const taxable = gross - disc;

    let cgst = 0, sgst = 0, igst = 0;
    if (isInterState) {
      igst = (taxable * gstRate) / 100;
    } else {
      cgst = (taxable * (gstRate / 2)) / 100;
      sgst = (taxable * (gstRate / 2)) / 100;
    }

    const total = taxable + cgst + sgst + igst;

    totalTaxable += taxable;
    totalCgst += cgst;
    totalSgst += sgst;
    totalIgst += igst;
    totalDiscount += disc;

    return {
      ...item,
      quantity: qty,
      unitPrice: price,
      discountPercent: discPct,
      discountAmount: Math.round(disc * 100) / 100,
      taxableValue: Math.round(taxable * 100) / 100,
      cgstRate: isInterState ? 0 : gstRate / 2,
      cgstAmount: Math.round(cgst * 100) / 100,
      sgstRate: isInterState ? 0 : gstRate / 2,
      sgstAmount: Math.round(sgst * 100) / 100,
      igstRate: isInterState ? gstRate : 0,
      igstAmount: Math.round(igst * 100) / 100,
      cessAmount: 0,
      totalAmount: Math.round(total * 100) / 100
    };
  });

  const rawTotal = totalTaxable + totalCgst + totalSgst + totalIgst;
  const grandTotal = Math.round(rawTotal);
  const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

  // Save handler
  const handleSave = async (shouldPrint = false) => {
    // Validate customer
    let custId = 0;
    let custName = '';
    let custMobile = '';
    let custGstin = '';

    if (isAdHocCustomer) {
      if (!adHocName.trim()) {
        toast.error('Enter Customer Name for Ad-Hoc / Walk-in sale');
        return;
      }
      custId = 0;
      custName = adHocName.trim();
      custMobile = adHocMobile.trim();
      custGstin = adHocGstin.trim().toUpperCase();
    } else {
      if (!selectedCustomer) {
        toast.error('Select a registered customer, or switch to "Walk-in / Ad-Hoc Customer"');
        return;
      }
      custId = selectedCustomer.id;
      custName = selectedCustomer.customerName;
      custMobile = selectedCustomer.mobile || '';
      custGstin = selectedCustomer.gstin || '';
    }

    // Validate line items
    const validItems = calculatedItems.filter(i => (i.itemName || i.productId > 0) && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one line item with a valid product and quantity');
      return;
    }

    const hasGst = !!(custGstin && custGstin.trim() !== '');
    const effectivePaid = paidAmount === '' ? grandTotal : (parseFloat(paidAmount) || 0);

    const payload = {
      warehouseId: 0,
      customerId: custId,
      customerName: custName,
      customerMobile: custMobile,
      customerGstin: custGstin,
      invoiceType: hasGst ? 'Tax Invoice' : 'Bill of Supply',
      invoiceDate,
      dueDate,
      placeOfSupply,
      totalTaxableAmount: Math.round(totalTaxable * 100) / 100,
      totalCgst: Math.round(totalCgst * 100) / 100,
      totalSgst: Math.round(totalSgst * 100) / 100,
      totalIgst: Math.round(totalIgst * 100) / 100,
      totalCess: 0,
      discountAmount: Math.round(totalDiscount * 100) / 100,
      roundOff,
      grandTotal,
      paidAmount: effectivePaid,
      paymentMethod,
      remarks,
      items: validItems.map(i => ({
        productId: i.productId ? parseInt(i.productId) : null,
        itemName: i.itemName?.trim() || products.find(p => p.id === i.productId)?.productName || 'Item',
        sku: i.sku || '',
        barcode: i.barcode || '',
        hsnCode: i.hsnCode || '',
        quantity: parseFloat(i.quantity) || 1,
        unit: i.unit || 'Pcs',
        unitPrice: parseFloat(i.unitPrice) || 0,
        discountPercent: parseFloat(i.discountPercent) || 0,
        discountAmount: parseFloat(i.discountAmount) || 0,
        taxableValue: parseFloat(i.taxableValue) || 0,
        gstRate: parseFloat(i.gstRate) || 0,
        cgstRate: parseFloat(i.cgstRate) || 0,
        cgstAmount: parseFloat(i.cgstAmount) || 0,
        sgstRate: parseFloat(i.sgstRate) || 0,
        sgstAmount: parseFloat(i.sgstAmount) || 0,
        igstRate: parseFloat(i.igstRate) || 0,
        igstAmount: parseFloat(i.igstAmount) || 0,
        cessAmount: 0,
        totalAmount: parseFloat(i.totalAmount) || 0
      }))
    };

    try {
      setSubmitting(true);
      const res = await billingService.createSalesInvoice(companyId, payload);
      const newInvId = res.data?.data?.id;
      const newInvNo = res.data?.data?.invoiceNo;

      toast.success(`Tax Invoice created successfully! #${newInvNo}`);

      if (shouldPrint) {
        // Fetch or compose view for print
        setCreatedInvoice({
          ...payload,
          id: newInvId,
          invoiceNo: newInvNo,
          customerAddress: isAdHocCustomer ? adHocAddress : (selectedCustomer?.billingAddress || '')
        });
        setPrintModalOpen(true);
      } else {
        navigate('/ca/billing/sales');
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save sales invoice');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintTrigger = () => {
    window.print();
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box', pb: 8 }}>
      <DashboardHeader
        title="Create GST Tax Invoice"
        subtitle="Issue multi-industry GST invoices for registered B2B clients, B2C consumers (Without GST), and walk-in counter sales"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/billing/sales')}
            >
              Back to Sales Invoices
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<Save />}
              onClick={() => handleSave(false)}
              disabled={submitting}
              sx={{ fontWeight: 700 }}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : 'Save Invoice'}
            </Button>
            <Button
              variant="contained"
              color="success"
              startIcon={<Print />}
              onClick={() => handleSave(true)}
              disabled={submitting}
              sx={{ fontWeight: 700 }}
            >
              Save & Print Invoice
            </Button>
          </Stack>
        }
      />

      {/* ── SECTION 1: CUSTOMER & INVOICE DETAILS ────────────────────────── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1.5 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <AccountCircle color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Customer & Tax Parameters
            </Typography>
            <Chip
              label={`Billed By: ${activeCompany.companyName || user?.companyName || 'Gabreil India'}`}
              size="small"
              color="primary"
              variant="outlined"
              sx={{ fontWeight: 700 }}
            />
          </Stack>

          <FormControlLabel
            control={
              <Switch
                checked={isAdHocCustomer}
                onChange={(e) => setIsAdHocCustomer(e.target.checked)}
                color="secondary"
              />
            }
            label={
              <Typography variant="body2" fontWeight={700} color={isAdHocCustomer ? 'secondary.main' : 'text.secondary'}>
                Walk-in / Ad-Hoc Customer (Not in system)
              </Typography>
            }
          />
        </Box>

        <Grid container spacing={2.5}>
          {isAdHocCustomer ? (
            <>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Customer Name"
                  placeholder="e.g. Walk-in Counter / Rajesh Patel"
                  value={adHocName}
                  onChange={(e) => setAdHocName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Mobile Number"
                  placeholder="e.g. 9876543210"
                  value={adHocMobile}
                  onChange={(e) => setAdHocMobile(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="GSTIN (Optional - Leave blank for B2C Consumer)"
                  placeholder="e.g. 27AABCS1429B1Z"
                  value={adHocGstin}
                  onChange={(e) => handleGstinChange(e.target.value)}
                  helperText={adHocGstin ? 'B2B Registered Tax Invoice' : 'Consumer / Without GST (B2C)'}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Billing Address / City"
                  placeholder="e.g. Mumbai, Maharashtra"
                  value={adHocAddress}
                  onChange={(e) => setAdHocAddress(e.target.value)}
                />
              </Grid>
            </>
          ) : (
            <Grid size={{ xs: 12, md: 4 }}>
              <Autocomplete
                size="small"
                options={customers}
                value={selectedCustomer}
                getOptionLabel={(c) => `${c.customerName} • ${c.gstin ? `GST: ${c.gstin}` : 'Without GST (Consumer)'} • ${c.mobile || ''}`}
                onChange={(_, val) => handleCustomerSelect(val)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Select Registered Customer *"
                    placeholder="Search by name, GSTIN, or mobile..."
                  />
                )}
              />
              {selectedCustomer && (
                <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                  <Chip
                    size="small"
                    label={selectedCustomer.gstin ? `GST: ${selectedCustomer.gstin}` : 'Without GST (Consumer)'}
                    color={selectedCustomer.gstin ? 'primary' : 'default'}
                  />
                  {selectedCustomer.mobile && (
                    <Chip size="small" variant="outlined" label={`Mob: ${selectedCustomer.mobile}`} />
                  )}
                </Stack>
              )}
            </Grid>
          )}

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="Invoice Date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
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

          <Grid size={{ xs: 12, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Place of Supply</InputLabel>
              <Select
                value={placeOfSupply}
                label="Place of Supply"
                onChange={(e) => setPlaceOfSupply(e.target.value)}
              >
                {INDIAN_STATES.map(s => (
                  <MenuItem key={s.code} value={s.code}>
                    {s.name} ({s.code}) {s.code === companyState ? '• Intra-State (CGST+SGST)' : '• Inter-State (IGST)'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {/* ── SECTION 2: MULTI-INDUSTRY LINE ITEMS ──────────────────────────── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" fontWeight={700}>
            Invoice Items (Kirana, Apparel, Electronics & Hardware)
          </Typography>
          <Chip
            label={isInterState ? 'Inter-State Transaction (IGST Applies)' : 'Intra-State Transaction (CGST + SGST Applies)'}
            color={isInterState ? 'secondary' : 'primary'}
            variant="outlined"
            sx={{ fontWeight: 700 }}
          />
        </Box>

        <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell width="3%">#</TableCell>
                <TableCell width="32%">Product / Service Description</TableCell>
                <TableCell width="10%">HSN/SAC</TableCell>
                <TableCell width="10%">Qty</TableCell>
                <TableCell width="9%">Unit</TableCell>
                <TableCell width="11%" align="right">Rate (₹)</TableCell>
                <TableCell width="7%" align="right">Disc %</TableCell>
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
                      getOptionLabel={(p) => typeof p === 'string' ? p : `${p.productName} [₹${p.sellingPrice || 0}]`}
                      value={products.find(p => p.id === item.productId) || (item.itemName ? { id: item.productId, productName: item.itemName, sellingPrice: item.unitPrice } : null)}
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
                          placeholder="Select from catalog or type item name..."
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
                      value={item.unitPrice}
                      onChange={(e) => updateLineItem(idx, 'unitPrice', e.target.value)}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <TextField
                      size="small"
                      type="number"
                      inputProps={{ min: '0', max: '100', style: { textAlign: 'right' } }}
                      value={item.discountPercent}
                      onChange={(e) => updateLineItem(idx, 'discountPercent', e.target.value)}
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

      {/* ── SECTION 3: PAYMENT SETTLEMENT & SUMMARY ───────────────────────── */}
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Payment & Settlement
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
                    <MenuItem value="Cash">Cash</MenuItem>
                    <MenuItem value="UPI">UPI / QR Code</MenuItem>
                    <MenuItem value="Card">Debit / Credit Card</MenuItem>
                    <MenuItem value="Bank Transfer">Bank Transfer (NEFT/RTGS)</MenuItem>
                    <MenuItem value="Cheque">Cheque</MenuItem>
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
                      ? `Balance Due: ₹${(grandTotal - (parseFloat(paidAmount) || 0)).toFixed(2)}`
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
                  label="Remarks & Bank Notes"
                  placeholder="e.g. UPI Ref / Bank Account details / Delivery notes..."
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
              Tax & Invoice Summary
            </Typography>

            <Stack spacing={1.5} sx={{ my: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Taxable Subtotal:</Typography>
                <Typography variant="body2" fontWeight={600}>₹{totalTaxable.toFixed(2)}</Typography>
              </Box>

              {isInterState ? (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Total IGST:</Typography>
                  <Typography variant="body2" fontWeight={600}>₹{totalIgst.toFixed(2)}</Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Total CGST:</Typography>
                    <Typography variant="body2" fontWeight={600}>₹{totalCgst.toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Total SGST:</Typography>
                    <Typography variant="body2" fontWeight={600}>₹{totalSgst.toFixed(2)}</Typography>
                  </Box>
                </>
              )}

              {totalDiscount > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Total Discount:</Typography>
                  <Typography variant="body2" fontWeight={600} color="error.main">-₹{totalDiscount.toFixed(2)}</Typography>
                </Box>
              )}

              {roundOff !== 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Round Off:</Typography>
                  <Typography variant="body2" fontWeight={600}>{roundOff > 0 ? `+₹${roundOff}` : `-₹${Math.abs(roundOff)}`}</Typography>
                </Box>
              )}

              <Divider />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
                <Typography variant="h4" fontWeight={900} color="success.main">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
              <Button
                fullWidth
                variant="outlined"
                color="primary"
                size="large"
                onClick={() => handleSave(false)}
                disabled={submitting}
                sx={{ py: 1.5, fontWeight: 700 }}
              >
                Save Invoice
              </Button>
              <Button
                fullWidth
                variant="contained"
                color="success"
                size="large"
                startIcon={<Print />}
                onClick={() => handleSave(true)}
                disabled={submitting}
                sx={{ py: 1.5, fontWeight: 800 }}
              >
                Save & Print
              </Button>
            </Stack>
          </Card>
        </Grid>
      </Grid>

      {/* ── OFFICIAL A4 GST TAX INVOICE PRINT MODAL ───────────────────────── */}
      <Dialog
        open={printModalOpen}
        onClose={() => { setPrintModalOpen(false); navigate('/ca/billing/sales'); }}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" fontWeight={800}>A4 Tax Invoice Preview</Typography>
          <IconButton onClick={() => { setPrintModalOpen(false); navigate('/ca/billing/sales'); }} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {createdInvoice && (
            <Box
              id="printable-gst-invoice"
              sx={{
                p: 4,
                bgcolor: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 2,
                fontFamily: '"Inter", sans-serif',
                '@media print': {
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%',
                  zIndex: 9999,
                  bgcolor: '#fff',
                  border: 'none',
                  p: 2
                }
              }}
            >
              {/* Header */}
              {(() => {
                const isB2C = !createdInvoice.customerGstin || createdInvoice.customerGstin.trim() === '';
                return (
                  <>
                    <Grid container spacing={2} sx={{ borderBottom: '2px solid #0f172a', pb: 2, mb: 3 }}>
                      <Grid size={{ xs: 6 }}>
                        <Typography variant="h5" fontWeight={900} color="primary">
                          {activeCompany.companyName || user?.companyName || 'COMPANY'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {activeCompany.address || 'Corporate Office'}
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
                        <Typography variant="h5" fontWeight={900} color={isB2C ? 'secondary.main' : 'text.secondary'}>
                          {isB2C ? 'BILL OF SUPPLY / RETAIL INVOICE' : 'TAX INVOICE'}
                        </Typography>
                        {isB2C && (
                          <Typography variant="caption" sx={{ display: 'block', color: 'text.secondary', fontWeight: 600 }}>
                            Retail Consumer Sale • Composition / Without GST
                          </Typography>
                        )}
                        <Typography variant="subtitle1" fontWeight={800} color="primary">
                          Invoice #: {createdInvoice.invoiceNo}
                        </Typography>
                        <Typography variant="body2">
                          Date: {new Date(createdInvoice.invoiceDate).toLocaleDateString()}
                        </Typography>
                        <Typography variant="body2">
                          Place of Supply: {createdInvoice.placeOfSupply}
                        </Typography>
                      </Grid>
                    </Grid>

                    {/* Buyer Details */}
                    <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0', mb: 3 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        {isB2C ? 'CUSTOMER / RETAIL BUYER DETAILS' : 'BILL TO / BUYER DETAILS'}
                      </Typography>
                      <Typography variant="subtitle1" fontWeight={800}>
                        {createdInvoice.customerName}
                      </Typography>
                      <Typography variant="body2">
                        Mobile: {createdInvoice.customerMobile || 'N/A'} • Address: {createdInvoice.customerAddress || 'N/A'}
                      </Typography>
                      <Typography variant="body2" fontWeight={600} color={isB2C ? 'text.secondary' : 'primary'}>
                        {isB2C ? 'Customer Category: Consumer / Unregistered (No GST Input Tax Credit)' : `GSTIN / UIN: ${createdInvoice.customerGstin}`}
                      </Typography>
                    </Box>

                    {/* Items Table */}
                    <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #cbd5e1', mb: 3 }}>
                      <Table size="small">
                        <TableHead sx={{ bgcolor: '#f1f5f9', '& th': { fontWeight: 800 } }}>
                          {isB2C ? (
                            <TableRow>
                              <TableCell>#</TableCell>
                              <TableCell>Item Description</TableCell>
                              <TableCell align="right">Qty</TableCell>
                              <TableCell align="center">Unit</TableCell>
                              <TableCell align="right">Rate (₹)</TableCell>
                              <TableCell align="right">Discount (₹)</TableCell>
                              <TableCell align="right">Net Amount (₹)</TableCell>
                            </TableRow>
                          ) : (
                            <TableRow>
                              <TableCell>#</TableCell>
                              <TableCell>Item Description</TableCell>
                              <TableCell>HSN</TableCell>
                              <TableCell align="right">Qty</TableCell>
                              <TableCell align="right">Rate (₹)</TableCell>
                              <TableCell align="right">Taxable (₹)</TableCell>
                              <TableCell align="right">GST %</TableCell>
                              <TableCell align="right">Total (₹)</TableCell>
                            </TableRow>
                          )}
                        </TableHead>
                        <TableBody>
                          {createdInvoice.items?.map((it, idx) => (
                            <TableRow key={idx}>
                              <TableCell>{idx + 1}</TableCell>
                              <TableCell fontWeight={600}>{it.itemName}</TableCell>
                              {isB2C ? (
                                <>
                                  <TableCell align="right">{it.quantity}</TableCell>
                                  <TableCell align="center">{it.unit}</TableCell>
                                  <TableCell align="right">₹{it.unitPrice?.toFixed(2)}</TableCell>
                                  <TableCell align="right">₹{(it.discountAmount || 0)?.toFixed(2)}</TableCell>
                                  <TableCell align="right" fontWeight={700}>₹{it.totalAmount?.toFixed(2)}</TableCell>
                                </>
                              ) : (
                                <>
                                  <TableCell>{it.hsnCode || '-'}</TableCell>
                                  <TableCell align="right">{it.quantity} {it.unit}</TableCell>
                                  <TableCell align="right">₹{it.unitPrice?.toFixed(2)}</TableCell>
                                  <TableCell align="right">₹{it.taxableValue?.toFixed(2)}</TableCell>
                                  <TableCell align="right">{it.gstRate}%</TableCell>
                                  <TableCell align="right" fontWeight={700}>₹{it.totalAmount?.toFixed(2)}</TableCell>
                                </>
                              )}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    {/* Totals & Bank Details */}
                    <Grid container spacing={3}>
                      <Grid size={{ xs: 6 }}>
                        <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary">
                            PAYMENT INFORMATION
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>Payment Method: {createdInvoice.paymentMethod}</Typography>
                          <Typography variant="body2">Paid Amount: ₹{createdInvoice.paidAmount?.toLocaleString('en-IN')}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            Bank: HDFC Bank Ltd • IFSC: HDFC0000240
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid size={{ xs: 6 }}>
                        <Stack spacing={1}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="body2">{isB2C ? 'Items Subtotal:' : 'Total Taxable Value:'}</Typography>
                            <Typography variant="body2" fontWeight={600}>₹{createdInvoice.totalTaxableAmount?.toFixed(2)}</Typography>
                          </Box>
                          {!isB2C && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">CGST + SGST / IGST:</Typography>
                              <Typography variant="body2" fontWeight={600}>
                                ₹{((createdInvoice.totalCgst || 0) + (createdInvoice.totalSgst || 0) + (createdInvoice.totalIgst || 0))?.toFixed(2)}
                              </Typography>
                            </Box>
                          )}
                          {createdInvoice.discountAmount > 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">Discount:</Typography>
                              <Typography variant="body2" color="error.main">-₹{createdInvoice.discountAmount?.toFixed(2)}</Typography>
                            </Box>
                          )}
                          {createdInvoice.roundOff !== 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">Round Off:</Typography>
                              <Typography variant="body2">₹{createdInvoice.roundOff}</Typography>
                            </Box>
                          )}
                          <Divider />
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="subtitle1" fontWeight={800}>Invoice Total:</Typography>
                            <Typography variant="subtitle1" fontWeight={900} color="primary">
                              ₹{createdInvoice.grandTotal?.toLocaleString('en-IN')}
                            </Typography>
                          </Box>
                        </Stack>
                      </Grid>
                    </Grid>
                  </>
                );
              })()}

              {/* Footer Declaration */}
              <Box sx={{ mt: 4, pt: 2, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <Typography variant="caption" color="text.secondary">
                  Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                </Typography>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" fontWeight={700} display="block" sx={{ mb: 4 }}>
                    For {activeCompany.companyName || user?.companyName || 'Company'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Authorized Signatory
                  </Typography>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => { setPrintModalOpen(false); navigate('/ca/billing/sales'); }}>
            Close & Go to Invoices
          </Button>
          <Button variant="contained" color="primary" startIcon={<Print />} onClick={handlePrintTrigger}>
            Print / Save PDF
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

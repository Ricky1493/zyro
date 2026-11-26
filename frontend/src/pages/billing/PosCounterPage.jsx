import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Stack, Chip, Card, CardContent, Grid,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper,
  TextField, InputAdornment, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, Autocomplete, Divider, CircularProgress, Badge, Tooltip,
  Switch, FormControlLabel
} from '@mui/material';
import {
  PointOfSale, Add, Remove, Delete, ShoppingCart, Print, PauseCircle,
  PlayCircle, QrCodeScanner, Search, PersonAdd, CheckCircle, Refresh,
  ReceiptLong, CreditCard, AccountBalanceWallet, AttachMoney, Close
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';
import { useActiveCompany } from '../../hooks/useActiveCompany';

export default function PosCounterPage() {
  const { user } = useSelector(s => s.caAuth || {});
  const activeCompany = useActiveCompany();
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  // State
  const [cart, setCart] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  // Customer state
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isAdHocCustomer, setIsAdHocCustomer] = useState(true); // Default to Walk-in for rapid POS
  const [walkInName, setWalkInName] = useState('Walk-in Customer');
  const [walkInMobile, setWalkInMobile] = useState('');

  // Quick Customer Modal
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', mobile: '', gstin: '', city: '' });
  const [savingCustomer, setSavingCustomer] = useState(false);

  // Held Bills state
  const [heldBills, setHeldBills] = useState([]);
  const [heldBillsModalOpen, setHeldBillsModalOpen] = useState(false);

  // Checkout & Receipt state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [submittingSale, setSubmittingSale] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState({ cash: 0, upi: 0, card: 0, credit: 0 });
  const [tenderedCash, setTenderedCash] = useState('');
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  const barcodeInputRef = useRef(null);

  // Load products & customers
  useEffect(() => {
    loadProducts();
    loadCustomers();
    loadHeldBills();
  }, [companyId]);

  // Keyboard shortcut listener (F8 for Checkout)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) openCheckout();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart]);

  const loadProducts = async () => {
    try {
      setProductsLoading(true);
      const res = await billingService.getProducts(companyId, { page: 1, pageSize: 200 });
      const items = res.data?.data?.items || res.data?.data || [];
      setProducts(items);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setProductsLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const res = await billingService.getCustomers(companyId, { page: 1, pageSize: 100 });
      const list = res.data?.data?.items || [];
      setCustomers(list);
    } catch (err) {
      console.error('Failed to load customers', err);
    }
  };

  const loadHeldBills = () => {
    try {
      const stored = localStorage.getItem(`zyro_pos_held_bills_${companyId}`);
      if (stored) setHeldBills(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
  };

  const saveHeldBillsToStorage = (bills) => {
    setHeldBills(bills);
    localStorage.setItem(`zyro_pos_held_bills_${companyId}`, JSON.stringify(bills));
  };

  // Barcode / Scanner Gun Submit
  const handleBarcodeSubmit = (e) => {
    e?.preventDefault();
    if (!barcodeInput.trim()) return;

    const query = barcodeInput.trim().toLowerCase();
    const matched = products.find(
      p => (p.barcode && p.barcode.toLowerCase() === query) ||
           (p.sku && p.sku.toLowerCase() === query) ||
           (p.productName && p.productName.toLowerCase() === query)
    );

    if (matched) {
      addItemToCart(matched);
      setBarcodeInput('');
    } else {
      toast.error(`No product found with barcode/SKU: ${barcodeInput}`);
    }
  };

  const addItemToCart = (product) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(item => item.productId === product.id);
      const price = parseFloat(product.sellingPrice || product.price || 0);
      const gstRate = parseFloat(product.gstRate || 0);

      if (existingIndex > -1) {
        const updated = [...prev];
        const item = { ...updated[existingIndex] };
        item.quantity = parseFloat((item.quantity + 1).toFixed(3));
        const rawTotal = item.quantity * item.unitPrice;
        const discount = (rawTotal * (item.discountPercent || 0)) / 100;
        const netTotal = rawTotal - discount;
        item.discountAmount = discount;
        item.taxableValue = Math.round(netTotal * (100 / (100 + item.gstRate)) * 100) / 100;
        const taxDiff = netTotal - item.taxableValue;
        item.cgstAmount = Math.round((taxDiff / 2) * 100) / 100;
        item.sgstAmount = Math.round((taxDiff / 2) * 100) / 100;
        item.totalAmount = Math.round(netTotal * 100) / 100;
        updated[existingIndex] = item;
        return updated;
      }

      const taxableVal = Math.round(1 * price * (100 / (100 + gstRate)) * 100) / 100;
      const taxDiff = price - taxableVal;
      const newItem = {
        productId: product.id,
        itemName: product.productName || product.product_name || product.name || 'Item',
        sku: product.sku || '',
        barcode: product.barcode || '',
        hsnCode: product.hsnSacCode || '9983',
        quantity: 1,
        unit: product.baseUnit || 'PCS',
        unitPrice: price,
        discountPercent: 0,
        discountAmount: 0,
        taxableValue: taxableVal,
        gstRate: gstRate,
        cgstRate: gstRate / 2,
        cgstAmount: Math.round((taxDiff / 2) * 100) / 100,
        sgstRate: gstRate / 2,
        sgstAmount: Math.round((taxDiff / 2) * 100) / 100,
        igstRate: 0,
        igstAmount: 0,
        cessAmount: 0,
        totalAmount: price
      };
      return [newItem, ...prev];
    });
    toast.success(`Added ${product.productName}`);
  };

  const updateQuantity = (index, delta) => {
    setCart(prev => {
      const updated = [...prev];
      const item = { ...updated[index] };
      const newQty = parseFloat((item.quantity + delta).toFixed(3));
      if (newQty <= 0) {
        return updated.filter((_, idx) => idx !== index);
      }
      item.quantity = newQty;
      const rawTotal = item.quantity * item.unitPrice;
      const discount = (rawTotal * (item.discountPercent || 0)) / 100;
      const netTotal = rawTotal - discount;
      item.discountAmount = discount;
      item.taxableValue = Math.round(netTotal * (100 / (100 + item.gstRate)) * 100) / 100;
      const taxDiff = netTotal - item.taxableValue;
      item.cgstAmount = Math.round((taxDiff / 2) * 100) / 100;
      item.sgstAmount = Math.round((taxDiff / 2) * 100) / 100;
      item.totalAmount = Math.round(netTotal * 100) / 100;
      updated[index] = item;
      return updated;
    });
  };

  const setDirectQuantity = (index, val) => {
    const qty = parseFloat(val) || 0;
    setCart(prev => {
      const updated = [...prev];
      const item = { ...updated[index] };
      item.quantity = qty;
      const rawTotal = item.quantity * item.unitPrice;
      const discount = (rawTotal * (item.discountPercent || 0)) / 100;
      const netTotal = rawTotal - discount;
      item.discountAmount = discount;
      item.taxableValue = Math.round(netTotal * (100 / (100 + item.gstRate)) * 100) / 100;
      const taxDiff = netTotal - item.taxableValue;
      item.cgstAmount = Math.round((taxDiff / 2) * 100) / 100;
      item.sgstAmount = Math.round((taxDiff / 2) * 100) / 100;
      item.totalAmount = Math.round(netTotal * 100) / 100;
      updated[index] = item;
      return updated;
    });
  };

  const removeItem = (index) => {
    setCart(prev => prev.filter((_, idx) => idx !== index));
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    if (window.confirm('Are you sure you want to clear the current bill?')) {
      setCart([]);
      setSelectedCustomer(null);
    }
  };

  // Cart totals calculation
  const subtotal = cart.reduce((sum, item) => sum + (item.taxableValue || 0), 0);
  const totalTax = cart.reduce((sum, item) => sum + ((item.cgstAmount || 0) + (item.sgstAmount || 0) + (item.igstAmount || 0)), 0);
  const rawGrandTotal = cart.reduce((sum, item) => sum + (item.totalAmount || 0), 0);
  const grandTotal = Math.round(rawGrandTotal);
  const roundOff = Math.round((grandTotal - rawGrandTotal) * 100) / 100;

  // Hold Bill
  const holdCurrentBill = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty. Nothing to hold.');
      return;
    }
    const newHeld = [
      ...heldBills,
      {
        id: Date.now(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString(),
        customer: isAdHocCustomer ? { customerName: walkInName, mobile: walkInMobile } : selectedCustomer,
        cart: [...cart],
        grandTotal
      }
    ];
    saveHeldBillsToStorage(newHeld);
    setCart([]);
    setSelectedCustomer(null);
    toast.success('Bill placed on hold.');
  };

  const resumeBill = (heldBill) => {
    if (cart.length > 0) {
      if (!window.confirm('Current cart has items. Replace with held bill?')) return;
    }
    setCart(heldBill.cart);
    setSelectedCustomer(heldBill.customer);
    const remaining = heldBills.filter(b => b.id !== heldBill.id);
    saveHeldBillsToStorage(remaining);
    setHeldBillsModalOpen(false);
    toast.success('Bill resumed into register.');
  };

  // Quick Customer Creation
  const handleSaveCustomer = async () => {
    if (!newCustomer.name || !newCustomer.mobile) {
      toast.error('Name and Mobile number are required');
      return;
    }
    try {
      setSavingCustomer(true);
      const payload = {
        id: 0,
        customerName: newCustomer.name,
        customerType: 'Retail',
        mobile: newCustomer.mobile,
        email: '',
        gstin: newCustomer.gstin,
        pan: '',
        billingAddress: newCustomer.city,
        shippingAddress: newCustomer.city,
        city: newCustomer.city || 'Local',
        stateCode: '27',
        creditLimit: 10000,
        creditDays: 15,
        openingBalance: 0
      };
      const res = await billingService.saveCustomer(companyId, payload);
      toast.success('Customer added successfully');
      await loadCustomers();
      setSelectedCustomer({ id: res.data?.data?.id || 1, customerName: newCustomer.name, mobile: newCustomer.mobile });
      setIsAdHocCustomer(false);
      setCustomerModalOpen(false);
      setNewCustomer({ name: '', mobile: '', gstin: '', city: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add customer');
    } finally {
      setSavingCustomer(false);
    }
  };

  // Open Checkout
  const openCheckout = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty.');
      return;
    }
    setPaymentSplits({ cash: grandTotal, upi: 0, card: 0, credit: 0 });
    setTenderedCash(grandTotal.toString());
    setCheckoutModalOpen(true);
  };

  // Checkout submission
  const handleCompleteSale = async () => {
    try {
      setSubmittingSale(true);
      const primaryPaymentMethod =
        paymentSplits.upi > 0 ? 'UPI' :
        paymentSplits.card > 0 ? 'Card' :
        paymentSplits.credit > 0 ? 'Due' : 'Cash';

      const custId = isAdHocCustomer ? 0 : (selectedCustomer?.id || 0);
      const custName = isAdHocCustomer ? (walkInName || 'Walk-in Customer') : (selectedCustomer?.customerName || 'Walk-in Customer');
      const custMobile = isAdHocCustomer ? walkInMobile : (selectedCustomer?.mobile || '');
      const custGstin = isAdHocCustomer ? '' : (selectedCustomer?.gstin || '');

      const payload = {
        warehouseId: 0,
        customerId: custId,
        customerName: custName,
        customerMobile: custMobile,
        customerGstin: custGstin,
        invoiceType: 'Retail POS',
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: new Date().toISOString().split('T')[0],
        placeOfSupply: 'Local',
        totalTaxableAmount: subtotal,
        totalCgst: cart.reduce((s, i) => s + (i.cgstAmount || 0), 0),
        totalSgst: cart.reduce((s, i) => s + (i.sgstAmount || 0), 0),
        totalIgst: 0,
        totalCess: 0,
        discountAmount: cart.reduce((s, i) => s + (i.discountAmount || 0), 0),
        roundOff: roundOff,
        grandTotal: grandTotal,
        paidAmount: grandTotal - paymentSplits.credit,
        paymentMethod: primaryPaymentMethod,
        remarks: 'POS Counter Sale',
        posShiftId: 1,
        items: cart.map(i => ({
          productId: i.productId ? parseInt(i.productId) : null,
          itemName: i.itemName?.trim() || i.productName || 'Item',
          sku: i.sku || '',
          barcode: i.barcode,
          hsnCode: i.hsnCode,
          quantity: i.quantity,
          unit: i.unit,
          unitPrice: i.unitPrice,
          discountPercent: i.discountPercent || 0,
          discountAmount: i.discountAmount || 0,
          taxableValue: i.taxableValue,
          gstRate: i.gstRate,
          cgstRate: i.cgstRate,
          cgstAmount: i.cgstAmount,
          sgstRate: i.sgstRate,
          sgstAmount: i.sgstAmount,
          igstRate: 0,
          igstAmount: 0,
          cessAmount: 0,
          totalAmount: i.totalAmount
        }))
      };

      const res = await billingService.createPosSale(companyId, payload);
      const invoiceNo = res.data?.data?.invoiceNo || 'POS-REC';

      toast.success(`Sale completed! Invoice #${invoiceNo}`);

      // Set Receipt for printing
      setActiveReceipt({
        invoiceNo,
        date: new Date().toLocaleString(),
        customer: custName,
        mobile: custMobile || '-',
        items: [...cart],
        subtotal,
        totalTax,
        roundOff,
        grandTotal,
        paymentMethod: primaryPaymentMethod,
        tenderedCash: parseFloat(tenderedCash) || grandTotal,
        changeDue: Math.max(0, (parseFloat(tenderedCash) || 0) - grandTotal)
      });

      // Clear register
      setCart([]);
      setCheckoutModalOpen(false);
      setReceiptModalOpen(true);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to complete sale');
    } finally {
      setSubmittingSale(false);
    }
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="POS Retail Counter"
        subtitle="Rapid touch & barcode billing counter for Kirana, apparel, supermarkets and retail stores"
        extraActions={
          <Stack direction="row" spacing={1.5} alignItems="center">
            {heldBills.length > 0 && (
              <Badge badgeContent={heldBills.length} color="warning">
                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={<PlayCircle />}
                  onClick={() => setHeldBillsModalOpen(true)}
                >
                  Resume Held ({heldBills.length})
                </Button>
              </Badge>
            )}
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<PauseCircle />}
              onClick={holdCurrentBill}
              disabled={cart.length === 0}
            >
              Hold Bill
            </Button>
            <Button
              variant="contained"
              color="primary"
              size="large"
              startIcon={<ShoppingCart />}
              onClick={openCheckout}
              disabled={cart.length === 0}
              sx={{ fontWeight: 700, px: 3, boxShadow: 3 }}
            >
              Checkout (F8) • ₹{grandTotal.toLocaleString('en-IN')}
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={2.5}>
        {/* Left Column: Barcode Search & Cart Register */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ borderRadius: 1, p: 2.5, mb: 2.5, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Grid container spacing={2} alignItems="center">
              {/* Barcode Scanner Gun Field */}
              <Grid size={{ xs: 12, md: 5 }}>
                <form onSubmit={handleBarcodeSubmit}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Scan barcode or press Enter..."
                    value={barcodeInput}
                    inputRef={barcodeInputRef}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <QrCodeScanner color="primary" />
                        </InputAdornment>
                      )
                    }}
                  />
                </form>
              </Grid>

              {/* Product Catalog Autocomplete */}
              <Grid size={{ xs: 12, md: 7 }}>
                <Autocomplete
                  size="small"
                  options={products}
                  getOptionLabel={(p) => `${p.productName} (₹${p.sellingPrice || 0}) [SKU: ${p.sku || '-'}]`}
                  loading={productsLoading}
                  onChange={(_, val) => {
                    if (val) {
                      addItemToCart(val);
                      setSearchQuery('');
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Search Kirana, Clothes, Hardware items..."
                      InputProps={{
                        ...(params?.InputProps || {}),
                        startAdornment: (
                          <>
                            <InputAdornment position="start">
                              <Search color="action" />
                            </InputAdornment>
                            {params?.InputProps?.startAdornment}
                          </>
                        ),
                        endAdornment: (
                          <>
                            {productsLoading ? <CircularProgress size={18} /> : null}
                            {params?.InputProps?.endAdornment}
                          </>
                        )
                      }}
                    />
                  )}
                />
              </Grid>
            </Grid>
          </Card>

          {/* Cart Items Table */}
          <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
            <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Active Register ({cart.length} items)
              </Typography>
              <Button
                size="small"
                color="error"
                startIcon={<Delete />}
                onClick={clearCart}
                disabled={cart.length === 0}
              >
                Clear Register
              </Button>
            </Box>

            <TableContainer component={Paper} elevation={0} sx={{ maxHeight: 440 }}>
              <Table size="small" stickyHeader>
                <TableHead sx={{ '& th': { bgcolor: '#f1f5f9', fontWeight: 700 } }}>
                  <TableRow>
                    <TableCell width="34%">Item Description</TableCell>
                    <TableCell align="right" width="14%">Rate (₹)</TableCell>
                    <TableCell align="center" width="22%">Quantity</TableCell>
                    <TableCell align="center" width="10%">GST %</TableCell>
                    <TableCell align="right" width="15%">Total (₹)</TableCell>
                    <TableCell align="center" width="5%"></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cart.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                        <PointOfSale sx={{ fontSize: 48, color: '#cbd5e1', mb: 1, display: 'block', mx: 'auto' }} />
                        <Typography variant="body1" fontWeight={600} color="text.secondary">
                          Register is empty
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Scan barcode with scanner gun or search above catalog
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    cart.map((item, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>{item.itemName}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            SKU: {item.sku || '-'} • Unit: {item.unit || 'PCS'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={600}>
                            ₹{item.unitPrice.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                            <IconButton size="small" onClick={() => updateQuantity(idx, -1)} sx={{ border: '1px solid #e2e8f0', p: 0.5 }}>
                              <Remove fontSize="small" />
                            </IconButton>
                            <TextField
                              size="small"
                              type="number"
                              inputProps={{ step: '0.01', min: '0.01', style: { textAlign: 'center', padding: '4px', width: '50px', fontWeight: 700 } }}
                              value={item.quantity}
                              onChange={(e) => setDirectQuantity(idx, e.target.value)}
                            />
                            <IconButton size="small" onClick={() => updateQuantity(idx, 1)} sx={{ border: '1px solid #e2e8f0', p: 0.5 }}>
                              <Add fontSize="small" />
                            </IconButton>
                          </Stack>
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={`${item.gstRate}%`} size="small" sx={{ fontWeight: 600, height: 22 }} />
                        </TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" fontWeight={700} color="primary">
                            ₹{item.totalAmount.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton size="small" color="error" onClick={() => removeItem(idx)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Grid>

        {/* Right Column: Customer Details & Bill Summary */}
        <Grid size={{ xs: 12, lg: 4 }}>
          {/* Customer Selection Card */}
          <Card sx={{ borderRadius: 1, p: 2.5, mb: 2.5, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                CUSTOMER DETAILS
              </Typography>
              <Button
                size="small"
                startIcon={<PersonAdd />}
                onClick={() => setCustomerModalOpen(true)}
              >
                + Register New
              </Button>
            </Box>

            <FormControlLabel
              control={
                <Switch
                  checked={isAdHocCustomer}
                  onChange={(e) => setIsAdHocCustomer(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Typography variant="body2" fontWeight={600}>
                  {isAdHocCustomer ? 'Walk-in / Cash Customer' : 'Select Registered Customer'}
                </Typography>
              }
            />

            {isAdHocCustomer ? (
              <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Customer Name"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                />
                <TextField
                  fullWidth
                  size="small"
                  label="Mobile Number (Optional)"
                  placeholder="e.g. 9876543210"
                  value={walkInMobile}
                  onChange={(e) => setWalkInMobile(e.target.value)}
                />
              </Stack>
            ) : (
              <Box sx={{ mt: 1.5 }}>
                <Autocomplete
                  size="small"
                  options={customers}
                  value={selectedCustomer}
                  getOptionLabel={(c) => `${c.customerName} (${c.mobile || 'No Mobile'})`}
                  onChange={(_, val) => setSelectedCustomer(val)}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Search registered customer..." />
                  )}
                />

                {selectedCustomer && (
                  <Box sx={{ mt: 1.5, p: 1.5, bgcolor: '#f0fdf4', borderRadius: 1, border: '1px solid #bbf7d0' }}>
                    <Typography variant="body2" fontWeight={700} color="#166534">
                      {selectedCustomer.customerName}
                    </Typography>
                    <Typography variant="caption" color="#15803d">
                      Mobile: {selectedCustomer.mobile || '-'} • Balance: ₹{selectedCustomer.currentBalance || 0}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Card>

          {/* Bill Calculation Breakdown */}
          <Card sx={{ borderRadius: 1, p: 2.5, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
              BILL CALCULATION
            </Typography>

            <Stack spacing={1.5} sx={{ my: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Taxable Subtotal</Typography>
                <Typography variant="body2" fontWeight={600}>₹{subtotal.toFixed(2)}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Total GST (CGST + SGST)</Typography>
                <Typography variant="body2" fontWeight={600}>₹{totalTax.toFixed(2)}</Typography>
              </Box>

              {roundOff !== 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Round Off</Typography>
                  <Typography variant="body2" fontWeight={600}>{roundOff > 0 ? `+₹${roundOff}` : `-₹${Math.abs(roundOff)}`}</Typography>
                </Box>
              )}

              <Divider />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6" fontWeight={800}>Grand Total</Typography>
                <Typography variant="h5" fontWeight={800} color="success.main">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </Typography>
              </Box>
            </Stack>

            <Button
              fullWidth
              variant="contained"
              color="success"
              size="large"
              startIcon={<CheckCircle />}
              onClick={openCheckout}
              disabled={cart.length === 0}
              sx={{ py: 1.5, fontWeight: 700, borderRadius: 1 }}
            >
              TENDER & PAY (F8)
            </Button>
          </Card>
        </Grid>
      </Grid>

      {/* ── CHECKOUT MODAL (SPLIT TENDER) ─────────────────────────────────── */}
      <Dialog
        open={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #e2e8f0' }}>
          Tender Payment • Total: ₹{grandTotal.toLocaleString('en-IN')}
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ mt: 1 }}>
            Select Payment Tender:
          </Typography>

          <Grid container spacing={2} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6 }}>
              <Button
                fullWidth
                variant={paymentSplits.cash > 0 ? 'contained' : 'outlined'}
                startIcon={<AttachMoney />}
                onClick={() => setPaymentSplits({ cash: grandTotal, upi: 0, card: 0, credit: 0 })}
              >
                Cash Only
              </Button>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Button
                fullWidth
                variant={paymentSplits.upi > 0 ? 'contained' : 'outlined'}
                color="secondary"
                startIcon={<AccountBalanceWallet />}
                onClick={() => setPaymentSplits({ cash: 0, upi: grandTotal, card: 0, credit: 0 })}
              >
                UPI / QR Code
              </Button>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Button
                fullWidth
                variant={paymentSplits.card > 0 ? 'contained' : 'outlined'}
                color="info"
                startIcon={<CreditCard />}
                onClick={() => setPaymentSplits({ cash: 0, upi: 0, card: grandTotal, credit: 0 })}
              >
                Card Payment
              </Button>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Button
                fullWidth
                variant={paymentSplits.credit > 0 ? 'contained' : 'outlined'}
                color="warning"
                startIcon={<ReceiptLong />}
                onClick={() => setPaymentSplits({ cash: 0, upi: 0, card: 0, credit: grandTotal })}
              >
                Credit / Due (Udhar)
              </Button>
            </Grid>
          </Grid>

          {paymentSplits.cash > 0 && (
            <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
              <Typography variant="body2" fontWeight={700} gutterBottom>
                Cash Tender Calculation:
              </Typography>
              <TextField
                fullWidth
                size="small"
                label="Cash Received from Customer (₹)"
                type="number"
                value={tenderedCash}
                onChange={(e) => setTenderedCash(e.target.value)}
                sx={{ mb: 1.5, mt: 0.5 }}
              />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">Change to Return:</Typography>
                <Typography variant="h6" fontWeight={800} color={parseFloat(tenderedCash) >= grandTotal ? 'success.main' : 'error.main'}>
                  ₹{Math.max(0, (parseFloat(tenderedCash) || 0) - grandTotal).toFixed(2)}
                </Typography>
              </Box>
            </Card>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setCheckoutModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            size="large"
            onClick={handleCompleteSale}
            disabled={submittingSale}
            sx={{ fontWeight: 700, px: 3 }}
          >
            {submittingSale ? <CircularProgress size={22} color="inherit" /> : 'Complete Sale & Print'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── 80mm THERMAL RECEIPT MODAL ─────────────────────────────────────── */}
      <Dialog
        open={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" fontWeight={800}>Thermal Receipt</Typography>
          <IconButton onClick={() => setReceiptModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {activeReceipt && (
            <Box
              id="thermal-receipt-printable"
              sx={{
                fontFamily: 'monospace',
                fontSize: '12px',
                p: 2,
                bgcolor: '#ffffff',
                border: '1px dashed #94a3b8',
                borderRadius: 1
              }}
            >
              <Typography align="center" fontWeight={900} sx={{ fontSize: '15px', letterSpacing: '0.04em' }}>
                {(activeCompany.companyName || user?.companyName || 'GABREIL INDIA').toUpperCase()}
              </Typography>
              <Typography align="center" sx={{ fontSize: '11px', color: 'text.secondary', fontWeight: 600 }}>
                RETAIL INVOICE / POS RECEIPT
              </Typography>
              {activeCompany.address && (
                <Typography align="center" sx={{ fontSize: '10px', color: 'text.secondary', px: 1 }}>
                  {activeCompany.address}
                </Typography>
              )}
              <Typography align="center" sx={{ fontSize: '10px', color: 'text.secondary' }}>
                {activeCompany.gstin ? `GSTIN: ${activeCompany.gstin} • ` : ''}Store Counter #01{activeCompany.mobile ? ` • Ph: ${activeCompany.mobile}` : ''}
              </Typography>
              <Typography align="center" sx={{ fontSize: '11px', mb: 1, fontWeight: 700 }}>
                Invoice: {activeReceipt.invoiceNo}
              </Typography>
              <Divider sx={{ borderStyle: 'dashed', my: 1 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <span>Date: {activeReceipt.date}</span>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <span>Customer: {activeReceipt.customer}</span>
              </Box>
              <Divider sx={{ borderStyle: 'dashed', my: 1 }} />

              {/* Items */}
              {activeReceipt.items.map((it, i) => (
                <Box key={i} sx={{ mb: 0.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 600 }}>{it.itemName}</span>
                    <span>₹{it.totalAmount.toFixed(2)}</span>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', color: '#64748b', fontSize: '10px' }}>
                    <span>{it.quantity} {it.unit} x ₹{it.unitPrice}</span>
                    {it.gstRate > 0 && <span>GST: {it.gstRate}%</span>}
                  </Box>
                </Box>
              ))}

              <Divider sx={{ borderStyle: 'dashed', my: 1 }} />
              {activeReceipt.totalTax > 0 ? (
                <>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Taxable Value:</span>
                    <span>₹{activeReceipt.subtotal.toFixed(2)}</span>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>CGST + SGST:</span>
                    <span>₹{activeReceipt.totalTax.toFixed(2)}</span>
                  </Box>
                </>
              ) : (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal:</span>
                  <span>₹{activeReceipt.subtotal.toFixed(2)}</span>
                </Box>
              )}
              {activeReceipt.roundOff !== 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Round Off:</span>
                  <span>{activeReceipt.roundOff}</span>
                </Box>
              )}

              <Divider sx={{ borderStyle: 'dashed', my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '14px' }}>
                <span>GRAND TOTAL:</span>
                <span>₹{activeReceipt.grandTotal.toFixed(2)}</span>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                <span>Payment Mode:</span>
                <span>{activeReceipt.paymentMethod}</span>
              </Box>
              {activeReceipt.changeDue > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Change Return:</span>
                  <span>₹{activeReceipt.changeDue.toFixed(2)}</span>
                </Box>
              )}

              <Divider sx={{ borderStyle: 'dashed', my: 1.5 }} />
              <Typography align="center" sx={{ fontSize: '11px', fontWeight: 700 }}>
                *** THANK YOU! VISIT AGAIN ***
              </Typography>
              <Typography align="center" sx={{ fontSize: '10px', color: 'text.secondary', mt: 0.5 }}>
                {activeCompany.companyName || user?.companyName || ''}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            fullWidth
            variant="contained"
            color="primary"
            startIcon={<Print />}
            onClick={() => window.print()}
          >
            Print Receipt (80mm)
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── HELD BILLS MODAL ──────────────────────────────────────────────── */}
      <Dialog
        open={heldBillsModalOpen}
        onClose={() => setHeldBillsModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Held Bills on Counter</DialogTitle>
        <DialogContent>
          {heldBills.length === 0 ? (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ py: 4 }}>
              No suspended bills currently on hold.
            </Typography>
          ) : (
            <Stack spacing={1.5} sx={{ mt: 1 }}>
              {heldBills.map(b => (
                <Card key={b.id} variant="outlined" sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography variant="subtitle2" fontWeight={700}>
                      {b.customer?.customerName || 'Walk-in Customer'} • ₹{b.grandTotal}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Held at {b.time} ({b.cart.length} items)
                    </Typography>
                  </Box>
                  <Button variant="contained" size="small" onClick={() => resumeBill(b)}>
                    Resume
                  </Button>
                </Card>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setHeldBillsModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* ── QUICK CUSTOMER CREATION MODAL ─────────────────────────────────── */}
      <Dialog
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Register New Customer</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              required
              fullWidth
              size="small"
              label="Customer Full Name"
              value={newCustomer.name}
              onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
            />
            <TextField
              required
              fullWidth
              size="small"
              label="Mobile Number"
              value={newCustomer.mobile}
              onChange={(e) => setNewCustomer({ ...newCustomer, mobile: e.target.value })}
            />
            <TextField
              fullWidth
              size="small"
              label="GSTIN (Optional)"
              value={newCustomer.gstin}
              onChange={(e) => setNewCustomer({ ...newCustomer, gstin: e.target.value })}
            />
            <TextField
              fullWidth
              size="small"
              label="City / Town"
              value={newCustomer.city}
              onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setCustomerModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSaveCustomer}
            disabled={savingCustomer}
          >
            {savingCustomer ? <CircularProgress size={20} color="inherit" /> : 'Save Customer'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

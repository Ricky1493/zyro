import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { createOrder, updateOrder, fetchOrderDetails } from '../../redux/slices/commerceOrderSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import { catalogService } from '../../services/catalogServices';
import { commerceService } from '../../services/commerceServices';
import {
  Box, Typography, Grid, TextField, Button, MenuItem, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton,
  Divider, Card, CardContent, Checkbox, FormControlLabel, Autocomplete,
  Stack, Avatar, alpha, CircularProgress
} from '@mui/material';
import { Add, Delete, Save, ArrowBack, Assignment, ShoppingCart, LocationOn, Notes, Receipt } from '@mui/icons-material';
import { toast } from 'react-hot-toast';

const SectionCard = ({ title, icon, children, accent = '#3949ab' }) => (
  <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%', overflow: 'hidden' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      <Avatar sx={{ bgcolor: alpha(accent, 0.12), color: accent, width: 32, height: 32 }}>{icon}</Avatar>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>{title}</Typography>
    </Box>
    <CardContent sx={{ p: 2.5 }}>{children}</CardContent>
  </Card>
);

export default function OrderFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isEdit = !!id;

  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const { items: employees } = useSelector(state => state.employees);
  const { orderDetail, orderDetailLoading } = useSelector(state => state.commerceOrder);

  // Form states
  const [orderDate, setOrderDate] = useState(new Date().toISOString().substring(0, 16));
  const [orderSource, setOrderSource] = useState('Company Admin');
  const [orderType, setOrderType] = useState('Customer Order');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [orderStatus, setOrderStatus] = useState('Draft');
  const [remarks, setRemarks] = useState('');
  const [shippingCharge, setShippingCharge] = useState(0);

  // Entities lists
  const [customers, setCustomers] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [products, setProducts] = useState([]);

  // Selections
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [selectedExecutive, setSelectedExecutive] = useState(null);

  // Line items
  const [lineItems, setLineItems] = useState([]);

  // Address snapshots
  const [billingAddress, setBillingAddress] = useState({
    contactPerson: '', mobile: '', addressLine1: '', addressLine2: '', landmark: '', city: '', state: '', country: 'India', pincode: ''
  });
  const [shippingAddress, setShippingAddress] = useState({
    contactPerson: '', mobile: '', addressLine1: '', addressLine2: '', landmark: '', city: '', state: '', country: 'India', pincode: ''
  });
  const [shippingSameAsBilling, setShippingSameAsBilling] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load lists
  useEffect(() => {
    if (companyId) {
      commerceService.getCustomers(companyId, { page: 1, pageSize: 1000 })
        .then(res => setCustomers(res.data.data.items || [])).catch(err => console.error(err));
      commerceService.getDealers(companyId, { page: 1, pageSize: 1000 })
        .then(res => setDealers(res.data.data.items || [])).catch(err => console.error(err));
      dispatch(fetchEmployees({ companyId, params: { page: 1, pageSize: 1000 } }));
      catalogService.getAllProducts(companyId, { page: 1, pageSize: 1000 })
        .then(res => setProducts(res.data.data.items || [])).catch(err => console.error(err));
    }
  }, [dispatch, companyId]);

  // Load edit details
  useEffect(() => {
    if (isEdit && companyId) dispatch(fetchOrderDetails({ companyId, id }));
  }, [dispatch, companyId, id, isEdit]);

  // Set form details on edit load
  useEffect(() => {
    if (isEdit && orderDetail) {
      setOrderDate(new Date(orderDetail.orderDate).toISOString().substring(0, 16));
      setOrderSource(orderDetail.orderSource);
      setOrderType(orderDetail.orderType);
      setPaymentMode(orderDetail.paymentMode);
      setOrderStatus(orderDetail.orderStatus);
      setRemarks(orderDetail.remarks || '');
      setShippingCharge(orderDetail.shippingCharge || 0);

      if (orderDetail.customerId) setSelectedCustomer(customers.find(c => c.id === orderDetail.customerId) || { id: orderDetail.customerId, customerName: orderDetail.customerName });
      if (orderDetail.dealerId) setSelectedDealer(dealers.find(d => d.id === orderDetail.dealerId) || { id: orderDetail.dealerId, dealerName: orderDetail.dealerName });
      if (orderDetail.salesExecutiveId) setSelectedExecutive(employees.find(e => e.id === orderDetail.salesExecutiveId) || { id: orderDetail.salesExecutiveId, employeeName: orderDetail.salesExecutiveName });

      const bill = orderDetail.addresses?.find(a => a.addressType === 'Billing');
      if (bill) setBillingAddress({ ...bill });
      const ship = orderDetail.addresses?.find(a => a.addressType === 'Shipping');
      if (ship) setShippingAddress({ ...ship });

      if (orderDetail.items) {
        const loadedItems = orderDetail.items.map(item => {
          const line = {
            productId: item.productId,
            variantId: item.variantId || '',
            productName: item.productName,
            sku: item.sku,
            quantity: item.quantity,
            rate: item.rate,
            discount: item.discount,
            tax: item.tax,
            amount: item.amount,
            netAmount: item.netAmount,
            variants: []
          };
          catalogService.getProductById(companyId, item.productId).then(res => {
            if (res.data.data?.variants) setLineItems(prev => prev.map(p => p.productId === item.productId ? { ...p, variants: res.data.data.variants } : p));
          });
          return line;
        });
        setLineItems(loadedItems);
      }
    }
  }, [orderDetail, isEdit, customers, dealers, employees]);

  useEffect(() => {
    if (shippingSameAsBilling) setShippingAddress({ ...billingAddress, addressType: 'Shipping' });
  }, [billingAddress, shippingSameAsBilling]);

  const handleBillingChange = (field, val) => setBillingAddress(prev => ({ ...prev, [field]: val }));
  const handleShippingChange = (field, val) => setShippingAddress(prev => ({ ...prev, [field]: val }));

  const loadDefaultAddresses = async () => {
    try {
      if (orderType === 'Dealer Order' && selectedDealer) {
        const res = await commerceService.getDealerAddresses(companyId, selectedDealer.id);
        const list = res.data.data || [];
        const defBill = list.find(a => a.isDefaultBilling) || list[0];
        const defShip = list.find(a => a.isDefaultShipping) || list[0];
        if (defBill) setBillingAddress({ ...defBill, addressType: 'Billing' });
        if (defShip) setShippingAddress({ ...defShip, addressType: 'Shipping' });
        toast.success("Dealer default addresses loaded");
      } else if (selectedCustomer) {
        const res = await commerceService.getCustomerAddresses(companyId, selectedCustomer.id);
        const list = res.data.data || [];
        const defBill = list.find(a => a.isDefaultBilling) || list[0];
        const defShip = list.find(a => a.isDefaultShipping) || list[0];
        if (defBill) setBillingAddress({ ...defBill, addressType: 'Billing' });
        if (defShip) setShippingAddress({ ...defShip, addressType: 'Shipping' });
        toast.success("Customer default addresses loaded");
      }
    } catch (err) {
      toast.error("Failed to load addresses.");
    }
  };

  useEffect(() => {
    if (!isEdit && (selectedCustomer || selectedDealer)) loadDefaultAddresses();
  }, [selectedCustomer, selectedDealer]);

  const addLineItem = () => {
    setLineItems([...lineItems, { productId: '', variantId: '', quantity: 1, rate: 0, discount: 0, tax: 0, amount: 0, netAmount: 0, variants: [] }]);
  };

  const removeLineItem = (index) => setLineItems(lineItems.filter((_, idx) => idx !== index));

  const handleProductChange = async (index, productObj) => {
    if (!productObj) return;
    try {
      const res = await catalogService.getProductById(companyId, productObj.id);
      const data = res.data.data;
      let price = data.product?.price || data.product?.sellingPrice || 0;
      const variants = data.variants || [];

      if (selectedDealer) {
        try {
          const pricingRes = await commerceService.getDealerPricing(companyId, selectedDealer.id);
          const pricings = pricingRes.data.data || [];
          const prodPrice = pricings.find(p => p.productId === productObj.id);
          const catPrice = pricings.find(p => p.categoryId === data.product?.categoryId && !p.productId);
          const globalPrice = pricings.find(p => p.pricingType === 'Global Discount' || (!p.productId && !p.categoryId));
          const override = prodPrice || catPrice || globalPrice;
          if (override) {
            if (override.fixedPrice) price = override.fixedPrice;
            else if (override.discountPercentage) price = price - (price * (override.discountPercentage / 100));
          }
        } catch(err) { console.warn("Failed to load dealer pricing", err); }
      }

      const updated = [...lineItems];
      updated[index] = { ...updated[index], productId: productObj.id, productName: productObj.productName, sku: productObj.sku, rate: price, variants: variants, variantId: variants.length > 0 ? variants[0].id : '' };
      calculateLineAmounts(updated, index);
    } catch (err) {
      toast.error("Failed to load product pricing details");
    }
  };

  const handleLineValueChange = (index, field, value) => {
    const updated = [...lineItems];
    updated[index][field] = value;
    calculateLineAmounts(updated, index);
  };

  const calculateLineAmounts = (itemsList, index) => {
    const item = itemsList[index];
    const qty = Number(item.quantity) || 0;
    const rate = Number(item.rate) || 0;
    const disc = Number(item.discount) || 0;
    const taxPercent = Number(item.tax) || 0;
    const amount = qty * rate;
    const discountAmount = qty * disc;
    const taxableAmount = amount - discountAmount;
    const taxAmount = (taxableAmount * taxPercent) / 100;
    const netAmount = taxableAmount + taxAmount;
    itemsList[index] = { ...item, amount: amount, netAmount: netAmount };
    setLineItems(itemsList);
  };

  const totalQty = lineItems.reduce((acc, curr) => acc + (Number(curr.quantity) || 0), 0);
  const totalAmount = lineItems.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const totalDiscount = lineItems.reduce((acc, curr) => acc + ((Number(curr.quantity) || 0) * (Number(curr.discount) || 0)), 0);
  const totalTax = lineItems.reduce((acc, curr) => {
    const taxable = ((Number(curr.quantity) || 0) * (Number(curr.rate) || 0)) - ((Number(curr.quantity) || 0) * (Number(curr.discount) || 0));
    return acc + ((taxable * (Number(curr.tax) || 0)) / 100);
  }, 0);
  const netAmount = totalAmount - totalDiscount + totalTax + Number(shippingCharge);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lineItems.length === 0) { toast.error("Please add at least one line item."); return; }
    setIsSubmitting(true);
    const payload = {
      orderSource, orderType, orderDate: new Date(orderDate).toISOString(),
      customerId: (orderType === 'Customer Order' || orderType === 'Order On Behalf') ? selectedCustomer?.id : null,
      dealerId: orderType === 'Dealer Order' ? selectedDealer?.id : null,
      salesExecutiveId: selectedExecutive?.id || null,
      paymentMode, orderStatus, remarks, totalQty, totalAmount,
      discountAmount: totalDiscount, taxAmount: totalTax, shippingCharge: Number(shippingCharge), netAmount,
      items: lineItems.map(item => ({
        productId: item.productId, variantId: item.variantId ? Number(item.variantId) : null,
        quantity: Number(item.quantity), rate: Number(item.rate), discount: Number(item.discount), tax: Number(item.tax), amount: item.amount, netAmount: item.netAmount
      })),
      addresses: [{ ...billingAddress, addressType: 'Billing' }, { ...shippingAddress, addressType: 'Shipping' }]
    };

    try {
      if (isEdit) { await dispatch(updateOrder({ companyId, id, data: payload })).unwrap(); toast.success("Order updated successfully!"); }
      else { await dispatch(createOrder({ companyId, data: payload })).unwrap(); toast.success("Order created successfully!"); }
      navigate('/ca/commerce/orders');
    } catch (err) { toast.error(err || "Save failed."); }
    finally { setIsSubmitting(false); }
  };

  if (isEdit && orderDetailLoading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 2 }}>
        <CircularProgress size={42} />
        <Typography color="text.secondary">Loading order form…</Typography>
      </Box>
    );
  }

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
          onClick={() => navigate('/ca/commerce/orders')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          All Orders
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              {isEdit ? `Edit Order #${orderDetail?.orderNumber || id}` : 'Create New Sales Order'}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Enter the primary details, add products, and review the shipping info before saving.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Form Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            
            {/* General Info */}
            <Grid item xs={12}>
              <SectionCard title="General Information" icon={<Assignment fontSize="small" />}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={3}>
                    <TextField select fullWidth size="small" label="Order Type" value={orderType} onChange={(e) => { setOrderType(e.target.value); setSelectedCustomer(null); setSelectedDealer(null); }}>
                      <MenuItem value="Customer Order">Customer Order</MenuItem>
                      <MenuItem value="Dealer Order">Dealer Order</MenuItem>
                      <MenuItem value="Order On Behalf">Order On Behalf</MenuItem>
                      <MenuItem value="Internal Order">Internal Order</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField type="datetime-local" fullWidth size="small" label="Order Date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} InputLabelProps={{ shrink: true }} />
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField select fullWidth size="small" label="Payment Mode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                      <MenuItem value="Cash">Cash</MenuItem>
                      <MenuItem value="UPI">UPI</MenuItem>
                      <MenuItem value="Card">Card</MenuItem>
                      <MenuItem value="Net Banking">Net Banking</MenuItem>
                      <MenuItem value="COD">COD</MenuItem>
                      <MenuItem value="Dealer Credit">Dealer Credit</MenuItem>
                      <MenuItem value="Offline Payment">Offline Payment</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <TextField select fullWidth size="small" label="Initial Status" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
                      <MenuItem value="Draft">Draft</MenuItem>
                      <MenuItem value="New">New</MenuItem>
                      <MenuItem value="Pending Approval">Pending Approval</MenuItem>
                      {user?.role === 'Company Admin' && <MenuItem value="Approved">Approved</MenuItem>}
                    </TextField>
                  </Grid>

                  {/* Customer / Dealer dropdown conditional rendering */}
                  {(orderType === 'Customer Order' || orderType === 'Order On Behalf') && (
                    <Grid item xs={12} sm={4}>
                      <Autocomplete
                        options={customers} getOptionLabel={(option) => `${option.customerName} (${option.customerCode || 'No Code'})`}
                        value={selectedCustomer} onChange={(e, newVal) => setSelectedCustomer(newVal)}
                        renderInput={(params) => <TextField {...params} size="small" label="Select Customer" required />}
                      />
                    </Grid>
                  )}
                  {orderType === 'Dealer Order' && (
                    <Grid item xs={12} sm={4}>
                      <Autocomplete
                        options={dealers} getOptionLabel={(option) => `${option.dealerName} (${option.dealerCode || 'No Code'})`}
                        value={selectedDealer} onChange={(e, newVal) => setSelectedDealer(newVal)}
                        renderInput={(params) => <TextField {...params} size="small" label="Select Dealer" required />}
                      />
                    </Grid>
                  )}
                  <Grid item xs={12} sm={4}>
                    <Autocomplete
                      options={employees} getOptionLabel={(option) => `${option.employeeName} (${option.employeeCode})`}
                      value={selectedExecutive} onChange={(e, newVal) => setSelectedExecutive(newVal)}
                      renderInput={(params) => <TextField {...params} size="small" label="Sales Executive" />}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <TextField select fullWidth size="small" label="Order Source" value={orderSource} onChange={(e) => setOrderSource(e.target.value)}>
                      <MenuItem value="Company Admin">Company Admin</MenuItem>
                      <MenuItem value="Sales Executive">Sales Executive</MenuItem>
                      <MenuItem value="Customer Website">Customer Website</MenuItem>
                      <MenuItem value="Dealer Website">Dealer Website</MenuItem>
                    </TextField>
                  </Grid>
                </Grid>
              </SectionCard>
            </Grid>

            {/* Line Items */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: alpha('#1a237e', 0.04) }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: alpha('#1a237e', 0.12), color: '#1a237e', width: 32, height: 32 }}><ShoppingCart fontSize="small" /></Avatar>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Order Line Items</Typography>
                  </Box>
                  <Button variant="contained" size="small" startIcon={<Add />} onClick={addLineItem} sx={{ borderRadius: 2, textTransform: 'none', background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)' }}>
                    Add Item
                  </Button>
                </Box>
                <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                  <TableContainer>
                    <Table>
                      <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                        <TableRow>
                          {['Product', 'Variant', 'Qty', 'Rate (₹)', 'Discount (₹)', 'Tax (%)', 'Net Amount', 'Action'].map((h, i) => (
                            <TableCell key={h} align={i > 1 && i < 7 ? 'right' : i === 7 ? 'center' : 'left'} sx={{ fontWeight: 700, fontSize: '0.73rem', color: 'text.secondary', py: 1.5 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {lineItems.map((item, index) => (
                          <TableRow key={index} sx={{ bgcolor: index % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4) }}>
                            <TableCell>
                              <Autocomplete
                                options={products} getOptionLabel={(option) => option.productName}
                                value={products.find(p => p.id === item.productId) || null}
                                onChange={(e, newVal) => handleProductChange(index, newVal)}
                                renderInput={(params) => <TextField {...params} size="small" placeholder="Search product" required />}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField select fullWidth size="small" value={item.variantId} onChange={(e) => handleLineValueChange(index, 'variantId', e.target.value)} disabled={!item.variants || item.variants.length === 0}>
                                {item.variants?.map(v => <MenuItem key={v.id} value={v.id}>{v.variantName} (₹{v.fixedPrice || item.rate})</MenuItem>)}
                              </TextField>
                            </TableCell>
                            <TableCell align="right"><TextField type="number" size="small" value={item.quantity} onChange={(e) => handleLineValueChange(index, 'quantity', Number(e.target.value))} inputProps={{ min: 1 }} sx={{ width: 80 }} /></TableCell>
                            <TableCell align="right"><TextField type="number" size="small" value={item.rate} onChange={(e) => handleLineValueChange(index, 'rate', Number(e.target.value))} inputProps={{ min: 0, step: '0.01' }} sx={{ width: 100 }} /></TableCell>
                            <TableCell align="right"><TextField type="number" size="small" value={item.discount} onChange={(e) => handleLineValueChange(index, 'discount', Number(e.target.value))} inputProps={{ min: 0, step: '0.01' }} sx={{ width: 95 }} /></TableCell>
                            <TableCell align="right"><TextField type="number" size="small" value={item.tax} onChange={(e) => handleLineValueChange(index, 'tax', Number(e.target.value))} inputProps={{ min: 0, max: 100 }} sx={{ width: 80 }} /></TableCell>
                            <TableCell align="right" sx={{ fontWeight: 800, color: '#1b5e20' }}>₹{item.netAmount?.toFixed(2)}</TableCell>
                            <TableCell align="center">
                              <IconButton color="error" size="small" onClick={() => removeLineItem(index)} sx={{ '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}><Delete fontSize="small" /></IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                        {lineItems.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>No items added yet. Click "Add Item" to begin.</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Addresses */}
            <Grid item xs={12} md={6}>
              <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                <Box sx={{ p: 2, px: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#00897b', 0.04) }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: alpha('#00897b', 0.12), color: '#00897b', width: 32, height: 32 }}><LocationOn fontSize="small" /></Avatar>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Billing Address</Typography>
                  </Box>
                  <Button size="small" variant="text" onClick={loadDefaultAddresses} sx={{ textTransform: 'none', fontWeight: 600, color: '#00897b' }}>Load Defaults</Button>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Contact Person" value={billingAddress.contactPerson} onChange={(e) => handleBillingChange('contactPerson', e.target.value)} required /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Mobile" value={billingAddress.mobile} onChange={(e) => handleBillingChange('mobile', e.target.value)} required /></Grid>
                    <Grid item xs={12}><TextField size="small" fullWidth label="Address Line 1" value={billingAddress.addressLine1} onChange={(e) => handleBillingChange('addressLine1', e.target.value)} required /></Grid>
                    <Grid item xs={12}><TextField size="small" fullWidth label="Address Line 2" value={billingAddress.addressLine2} onChange={(e) => handleBillingChange('addressLine2', e.target.value)} /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Landmark" value={billingAddress.landmark} onChange={(e) => handleBillingChange('landmark', e.target.value)} /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="City" value={billingAddress.city} onChange={(e) => handleBillingChange('city', e.target.value)} required /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="State" value={billingAddress.state} onChange={(e) => handleBillingChange('state', e.target.value)} required /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="Country" value={billingAddress.country} onChange={(e) => handleBillingChange('country', e.target.value)} /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="Pincode" value={billingAddress.pincode} onChange={(e) => handleBillingChange('pincode', e.target.value)} required /></Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                <Box sx={{ p: 2, px: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#00897b', 0.04) }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: alpha('#00897b', 0.12), color: '#00897b', width: 32, height: 32 }}><LocationOn fontSize="small" /></Avatar>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Shipping Address</Typography>
                  </Box>
                  <FormControlLabel control={<Checkbox size="small" checked={shippingSameAsBilling} onChange={(e) => setShippingSameAsBilling(e.target.checked)} sx={{ color: '#00897b', '&.Mui-checked': { color: '#00897b' } }} />} label={<Typography variant="caption" fontWeight={600}>Same as Billing</Typography>} sx={{ m: 0 }} />
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Contact Person" value={shippingAddress.contactPerson} onChange={(e) => handleShippingChange('contactPerson', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Mobile" value={shippingAddress.mobile} onChange={(e) => handleShippingChange('mobile', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                    <Grid item xs={12}><TextField size="small" fullWidth label="Address Line 1" value={shippingAddress.addressLine1} onChange={(e) => handleShippingChange('addressLine1', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                    <Grid item xs={12}><TextField size="small" fullWidth label="Address Line 2" value={shippingAddress.addressLine2} onChange={(e) => handleShippingChange('addressLine2', e.target.value)} disabled={shippingSameAsBilling} /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="Landmark" value={shippingAddress.landmark} onChange={(e) => handleShippingChange('landmark', e.target.value)} disabled={shippingSameAsBilling} /></Grid>
                    <Grid item xs={12} sm={6}><TextField size="small" fullWidth label="City" value={shippingAddress.city} onChange={(e) => handleShippingChange('city', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="State" value={shippingAddress.state} onChange={(e) => handleShippingChange('state', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="Country" value={shippingAddress.country} onChange={(e) => handleShippingChange('country', e.target.value)} disabled={shippingSameAsBilling} /></Grid>
                    <Grid item xs={12} sm={4}><TextField size="small" fullWidth label="Pincode" value={shippingAddress.pincode} onChange={(e) => handleShippingChange('pincode', e.target.value)} disabled={shippingSameAsBilling} required /></Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Remarks & Totals */}
            <Grid item xs={12} md={7}>
              <SectionCard title="Order Remarks" icon={<Notes fontSize="small" />} accent="#f57c00">
                <TextField multiline rows={6} fullWidth placeholder="Enter any reference, delivery guidelines, internal notes..." value={remarks} onChange={(e) => setRemarks(e.target.value)} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              </SectionCard>
            </Grid>

            <Grid item xs={12} md={5}>
              <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                <Box sx={{ p: 2, px: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha('#3949ab', 0.04) }}>
                  <Avatar sx={{ bgcolor: alpha('#3949ab', 0.12), color: '#3949ab', width: 32, height: 32 }}><Receipt fontSize="small" /></Avatar>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Order Summary</Typography>
                </Box>
                <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', height: 'calc(100% - 65px)', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="body2" color="textSecondary">Total Qty</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>{totalQty}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="body2" color="textSecondary">Gross Total</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>₹{totalAmount.toFixed(2)}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', color: 'error.main' }}><Typography variant="body2">Total Discount</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>- ₹{totalDiscount.toFixed(2)}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}><Typography variant="body2" color="textSecondary">Total Tax</Typography><Typography variant="body2" sx={{ fontWeight: 700 }}>₹{totalTax.toFixed(2)}</Typography></Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="textSecondary">Shipping Charges</Typography>
                      <TextField type="number" size="small" value={shippingCharge} onChange={(e) => setShippingCharge(Number(e.target.value))} inputProps={{ min: 0 }} sx={{ width: 100, '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }} />
                    </Box>
                    <Divider sx={{ my: 1 }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Net Payable</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 900, color: '#1b5e20' }}>₹{netAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                    <Button fullWidth variant="outlined" onClick={() => navigate('/ca/commerce/orders')} sx={{ textTransform: 'none', borderRadius: 2.5, fontWeight: 600, borderWidth: 2, '&:hover': { borderWidth: 2 } }}>Cancel</Button>
                    <Button fullWidth type="submit" variant="contained" disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <Save />} sx={{ textTransform: 'none', borderRadius: 2.5, fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
                      {isSubmitting ? "Saving..." : "Save Order"}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

          </Grid>
        </form>
      </Box>
    </Box>
  );
}

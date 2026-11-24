import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Tabs, Tab,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  MenuItem, Select, FormControl, InputLabel, CircularProgress, Chip,
  Tooltip, Grid, alpha, useTheme, Divider, Autocomplete, Avatar
} from '@mui/material';
import {
  Receipt, Transform, Print, Refresh, CheckCircle, Add,
  Search, ArrowForward, Description, Download, Inventory2
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import { crmService } from '../../services/crmServices';
import { catalogService } from '../../services/catalogServices';
import { getFullAssetUrl } from '../../services/api';

export default function ProformaInvoicePage() {
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [activeTab, setActiveTab] = useState('proforma'); // 'proforma' or 'tax'
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [search, setSearch] = useState('');
  const [convertingId, setConvertingId] = useState(null);

  // Catalog Products for Autocomplete
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);

  // Create Proforma Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [proformaForm, setProformaForm] = useState({
    productId: null,
    customerName: '',
    customerMobile: '',
    customerGstin: '',
    placeOfSupply: 'Maharashtra',
    itemName: 'Brake Pad / Shock Absorber Assembly',
    quantity: 1,
    unitPrice: 2500,
    gstRate: 18,
    remarks: 'Proforma estimate as per customer requirement'
  });

  // Print / View Invoice Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const type = activeTab === 'proforma' ? 'Proforma Invoice' : 'Tax Invoice';
      const res = await crmService.getTaxInvoices(companyId, {
        invoiceType: type,
        search,
        page: 1,
        pageSize: 50
      });
      const items = res.data?.data?.items || res.data?.items || [];
      setInvoices(items);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load invoices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, [companyId, activeTab]);

  const loadCatalogProducts = async () => {
    setProductsLoading(true);
    try {
      const res = await catalogService.getProducts(companyId, { page: 1, pageSize: 200 });
      const itemsList = res.data?.data?.items || res.data?.items || res.data?.data || [];
      setCatalogProducts(Array.isArray(itemsList) ? itemsList : []);
    } catch (err) {
      console.error('Failed to load products for proforma', err);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    loadCatalogProducts();
    setProformaForm({
      productId: null,
      customerName: '',
      customerMobile: '',
      customerGstin: '',
      placeOfSupply: 'Maharashtra',
      itemName: '',
      quantity: 1,
      unitPrice: 0,
      gstRate: 18,
      remarks: 'Proforma Estimate Quote'
    });
    setCreateModalOpen(true);
  };

  const handleProductSelect = (selectedOption) => {
    if (!selectedOption) {
      setProformaForm(prev => ({ ...prev, productId: null, itemName: '' }));
    } else if (typeof selectedOption === 'string') {
      setProformaForm(prev => ({ ...prev, productId: null, itemName: selectedOption }));
    } else {
      setProformaForm(prev => ({
        ...prev,
        productId: selectedOption.id,
        itemName: selectedOption.productName,
        unitPrice: Number(selectedOption.sellingPrice || selectedOption.mrp || prev.unitPrice || 0),
        gstRate: Number(selectedOption.gstRate !== undefined && selectedOption.gstRate !== null ? selectedOption.gstRate : (selectedOption.taxRate !== undefined && selectedOption.taxRate !== null ? selectedOption.taxRate : (prev.gstRate || 18)))
      }));
    }
  };

  const handleSaveProforma = async () => {
    if (!proformaForm.customerName.trim()) {
      toast.error('Please enter customer name');
      return;
    }
    const qty = Number(proformaForm.quantity || 1);
    const price = Number(proformaForm.unitPrice || 0);
    const taxable = qty * price;
    const gstRate = Number(proformaForm.gstRate || 18);
    const gstAmount = taxable * (gstRate / 100);
    const grandTotal = taxable + gstAmount;

    setCreating(true);
    try {
      const payload = {
        warehouseId: 1,
        invoiceType: 'Proforma Invoice',
        customerName: proformaForm.customerName,
        customerMobile: proformaForm.customerMobile,
        customerGstin: proformaForm.customerGstin,
        placeOfSupply: proformaForm.placeOfSupply,
        invoiceDate: new Date().toISOString().slice(0, 10),
        dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
        totalTaxableAmount: taxable,
        totalCgst: gstAmount / 2,
        totalSgst: gstAmount / 2,
        totalIgst: 0,
        discountAmount: 0,
        roundOff: 0,
        grandTotal: grandTotal,
        paymentStatus: 'Unpaid',
        paymentMethod: 'Bank',
        remarks: proformaForm.remarks,
        items: [
          {
            productId: 1,
            itemName: proformaForm.itemName,
            quantity: qty,
            unit: 'Pcs',
            unitPrice: price,
            taxableValue: taxable,
            gstRate: gstRate,
            cgstRate: gstRate / 2,
            cgstAmount: gstAmount / 2,
            sgstRate: gstRate / 2,
            sgstAmount: gstAmount / 2,
            igstRate: 0,
            igstAmount: 0,
            totalAmount: grandTotal
          }
        ]
      };

      await crmService.createInvoice(companyId, payload);
      toast.success('Proforma Invoice created successfully! 📄');
      setCreateModalOpen(false);
      setActiveTab('proforma');
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create proforma invoice');
    } finally {
      setCreating(false);
    }
  };

  const handleConvertToTax = async (proforma) => {
    if (!window.confirm(`Are you sure you want to convert Proforma #${proforma.invoiceNo} into an official Tax Invoice?`)) {
      return;
    }

    setConvertingId(proforma.id);
    try {
      const res = await crmService.convertProformaToTaxInvoice(companyId, proforma.id);
      const data = res.data?.data || res.data || {};
      toast.success(`Converted to Tax Invoice #${data.invoiceNo} successfully! 🎉`);
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to convert invoice');
    } finally {
      setConvertingId(null);
    }
  };

  const handlePrint = (inv) => {
    setSelectedInvoice(inv);
    setPrintModalOpen(true);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Tax & Proforma Invoices"
        subtitle="Manage quotation proformas, GST billing, and execute 1-click Proforma to Tax Invoice conversions"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleOpenCreateModal}
              size="small"
            >
              Create Proforma Invoice
            </Button>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadInvoices} size="small">
              Refresh
            </Button>
          </Box>
        }
      />

      {/* Tabs */}
      <Card sx={{ mb: 3 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <Tabs
            value={activeTab}
            onChange={(e, v) => setActiveTab(v)}
            textColor="primary"
            indicatorColor="primary"
          >
            <Tab label="Proforma Invoices" value="proforma" sx={{ fontWeight: 700 }} />
            <Tab label="Official Tax Invoices" value="tax" sx={{ fontWeight: 700 }} />
          </Tabs>

          <Box sx={{ display: 'flex', gap: 1, py: 1 }}>
            <TextField
              size="small"
              placeholder="Search invoice # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadInvoices(); }}
              sx={{ width: 220 }}
            />
            <Button variant="contained" size="small" onClick={loadInvoices}>
              Search
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Add />}
              onClick={handleOpenCreateModal}
            >
              Add
            </Button>
          </Box>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading invoices...</Typography>
          </Box>
        ) : invoices.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Receipt sx={{ fontSize: 48, color: 'text.secondary', mb: 1, opacity: 0.5 }} />
            <Typography variant="h6" fontWeight={700}>No {activeTab === 'proforma' ? 'Proforma' : 'Tax'} Invoices Found</Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
              Generate proforma estimates from CRM leads or create a new invoice right now.
            </Typography>
            <Button variant="contained" startIcon={<Add />} onClick={handleOpenCreateModal}>
              Create First Proforma Invoice
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Customer Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Place of Supply</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Taxable (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">GST Total (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Grand Total (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.map((inv) => {
                  const isConverted = inv.status === 'Converted';
                  const isProforma = activeTab === 'proforma';

                  return (
                    <TableRow key={inv.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={800} color="primary.main">
                          {inv.invoiceNo}
                        </Typography>
                        {inv.proformaParentId && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            From Proforma #{inv.proformaParentId}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">
                          {new Date(inv.invoiceDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {inv.customerName || 'Direct Customer'}
                        </Typography>
                        {inv.customerMobile && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {inv.customerMobile}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2">{inv.placeOfSupply || 'State Inter'}</Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2">
                          ₹{Number(inv.totalTaxableAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" color="text.secondary">
                          ₹{Number((inv.totalCgst || 0) + (inv.totalSgst || 0) + (inv.totalIgst || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Typography>
                      </TableCell>

                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={800}>
                          ₹{Number(inv.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        {isConverted ? (
                          <Chip label="Converted to Tax" size="small" color="success" sx={{ fontSize: '0.68rem', fontWeight: 800 }} />
                        ) : (
                          <Chip label={inv.status || 'Posted'} size="small" color={inv.status === 'Draft' ? 'warning' : 'primary'} variant="outlined" sx={{ fontSize: '0.68rem' }} />
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                          {isProforma && !isConverted && (
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<Transform />}
                              onClick={() => handleConvertToTax(inv)}
                              disabled={convertingId === inv.id}
                              sx={{ fontSize: '0.72rem', py: 0.3, bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}
                            >
                              {convertingId === inv.id ? 'Converting...' : 'Convert to Tax'}
                            </Button>
                          )}

                          <IconButton size="small" onClick={() => handlePrint(inv)} title="Print / View Invoice">
                            <Print fontSize="small" />
                          </IconButton>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Create Proforma Dialog */}
      <Dialog open={createModalOpen} onClose={() => setCreateModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Create New Proforma Invoice</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Customer / Company Name"
                value={proformaForm.customerName}
                onChange={(e) => setProformaForm({ ...proformaForm, customerName: e.target.value })}
                placeholder="e.g. Metro Motors Pvt Ltd"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Customer Phone / Mobile"
                value={proformaForm.customerMobile}
                onChange={(e) => setProformaForm({ ...proformaForm, customerMobile: e.target.value })}
                placeholder="9876543210"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Customer GSTIN (Optional)"
                value={proformaForm.customerGstin}
                onChange={(e) => setProformaForm({ ...proformaForm, customerGstin: e.target.value })}
                placeholder="27AABCU9603R1ZM"
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                label="Place of Supply"
                value={proformaForm.placeOfSupply}
                onChange={(e) => setProformaForm({ ...proformaForm, placeOfSupply: e.target.value })}
                placeholder="e.g. Maharashtra"
              />
            </Grid>

            <Grid item xs={12}>
              <Autocomplete
                size="small"
                freeSolo
                options={catalogProducts}
                loading={productsLoading}
                getOptionLabel={(option) => {
                  if (!option) return '';
                  if (typeof option === 'string') return option;
                  return `${option.productName || ''}${option.sku ? ` [${option.sku}]` : ''}`;
                }}
                isOptionEqualToValue={(option, value) => {
                  if (!option || !value) return false;
                  if (typeof value === 'string') return (option.productName || '') === value;
                  return option.id === value.id;
                }}
                value={
                  catalogProducts.find(p => p.id === proformaForm.productId) ||
                  (proformaForm.itemName ? proformaForm.itemName : null)
                }
                onChange={(_, selectedOption) => handleProductSelect(selectedOption)}
                onInputChange={(_, newInputValue) => {
                  if (typeof newInputValue === 'string' && !catalogProducts.some(p => p.productName === newInputValue)) {
                    setProformaForm(prev => ({ ...prev, itemName: newInputValue }));
                  }
                }}
                renderOption={(props, option) => {
                  const { key, ...restProps } = props;
                  if (!option) return null;
                  if (typeof option === 'string') {
                    return (
                      <Box component="li" key={key} {...restProps} sx={{ py: 1 }}>
                        <Typography variant="body2">{option}</Typography>
                      </Box>
                    );
                  }
                  return (
                    <Box component="li" key={key || option.id} {...restProps} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', py: 1, gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                        {option.primaryImageUrl ? (
                          <Avatar src={getFullAssetUrl(option.primaryImageUrl)} variant="rounded" sx={{ width: 34, height: 34 }} />
                        ) : (
                          <Avatar variant="rounded" sx={{ width: 34, height: 34, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main' }}>
                            <Inventory2 sx={{ fontSize: 18 }} />
                          </Avatar>
                        )}
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>{option.productName || 'Unnamed'}</Typography>
                          <Typography variant="caption" color="text.secondary" display="block">
                            SKU: {option.sku || 'N/A'} {option.hierarchyPath ? `• ${option.hierarchyPath}` : ''}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                        <Typography variant="body2" fontWeight={800} color="primary.main">
                          ₹{Number(option.sellingPrice || 0).toLocaleString('en-IN')}
                        </Typography>
                        {option.mrp && Number(option.mrp) > Number(option.sellingPrice || 0) && (
                          <Typography variant="caption" sx={{ textDecoration: 'line-through', color: 'text.secondary', display: 'block' }}>
                            MRP: ₹{Number(option.mrp).toLocaleString('en-IN')}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  );
                }}
                renderInput={(params) => {
                  const inputProps = params?.InputProps || params?.slotProps?.input || {};
                  const combinedEndAdornment = (
                    <>
                      {productsLoading ? <CircularProgress color="inherit" size={16} /> : null}
                      {inputProps?.endAdornment || null}
                    </>
                  );

                  if (params?.slotProps?.input) {
                    return (
                      <TextField
                        {...params}
                        label="Item / Product Name"
                        placeholder="Search product from catalog or type custom item..."
                        slotProps={{
                          ...params.slotProps,
                          input: {
                            ...params.slotProps.input,
                            endAdornment: combinedEndAdornment
                          }
                        }}
                      />
                    );
                  }

                  return (
                    <TextField
                      {...params}
                      label="Item / Product Name"
                      placeholder="Search product from catalog or type custom item..."
                      InputProps={{
                        ...inputProps,
                        endAdornment: combinedEndAdornment
                      }}
                    />
                  );
                }}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Quantity"
                value={proformaForm.quantity}
                onChange={(e) => setProformaForm({ ...proformaForm, quantity: e.target.value })}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Unit Price (₹)"
                value={proformaForm.unitPrice}
                onChange={(e) => setProformaForm({ ...proformaForm, unitPrice: e.target.value })}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <FormControl fullWidth size="small">
                <InputLabel>GST Rate (%)</InputLabel>
                <Select
                  value={proformaForm.gstRate}
                  label="GST Rate (%)"
                  onChange={(e) => setProformaForm({ ...proformaForm, gstRate: e.target.value })}
                >
                  <MenuItem value={0}>0%</MenuItem>
                  <MenuItem value={5}>5%</MenuItem>
                  <MenuItem value={12}>12%</MenuItem>
                  <MenuItem value={18}>18%</MenuItem>
                  <MenuItem value={28}>28%</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                size="small"
                label="Remarks / Quotation Terms"
                value={proformaForm.remarks}
                onChange={(e) => setProformaForm({ ...proformaForm, remarks: e.target.value })}
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ p: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.05), borderRadius: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption">Taxable Value:</Typography>
                  <Typography variant="caption" fontWeight={700}>
                    ₹{(Number(proformaForm.quantity || 1) * Number(proformaForm.unitPrice || 0)).toFixed(2)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="caption">GST Amount ({proformaForm.gstRate}%):</Typography>
                  <Typography variant="caption" fontWeight={700}>
                    ₹{((Number(proformaForm.quantity || 1) * Number(proformaForm.unitPrice || 0)) * (Number(proformaForm.gstRate || 18) / 100)).toFixed(2)}
                  </Typography>
                </Box>
                <Divider sx={{ my: 0.5 }} />
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="subtitle2" fontWeight={800}>Estimated Grand Total:</Typography>
                  <Typography variant="subtitle2" fontWeight={800} color="primary.main">
                    ₹{((Number(proformaForm.quantity || 1) * Number(proformaForm.unitPrice || 0)) * (1 + Number(proformaForm.gstRate || 18) / 100)).toFixed(2)}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCreateModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveProforma} disabled={creating}>
            {creating ? 'Creating...' : 'Create Proforma Invoice'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Invoice Print & Preview Modal */}
      <Dialog open={printModalOpen} onClose={() => setPrintModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Invoice Preview & Print</span>
          <Button variant="outlined" size="small" startIcon={<Print />} onClick={() => window.print()}>
            Print Document
          </Button>
        </DialogTitle>
        <DialogContent dividers>
          {selectedInvoice && (
            <Box sx={{ p: 2, bgcolor: '#ffffff', color: '#111827', fontFamily: 'monospace' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                <Box>
                  <Typography variant="h5" fontWeight={900}>
                    ZYRO AUTOMOTIVE PVT LTD
                  </Typography>
                  <Typography variant="caption" display="block">GSTIN: 27AABCU9603R1ZM</Typography>
                  <Typography variant="caption" display="block">Email: billing@zyro.com</Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h6" fontWeight={800} color="primary.main">
                    {activeTab === 'proforma' ? 'PROFORMA INVOICE' : 'TAX INVOICE'}
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>#{selectedInvoice.invoiceNo}</Typography>
                  <Typography variant="caption" display="block">Date: {new Date(selectedInvoice.invoiceDate).toLocaleDateString()}</Typography>
                </Box>
              </Box>

              <Divider sx={{ my: 2 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">BILLED TO:</Typography>
                  <Typography variant="subtitle2" fontWeight={800}>{selectedInvoice.customerName}</Typography>
                  <Typography variant="caption" display="block">Phone: {selectedInvoice.customerMobile || 'N/A'}</Typography>
                  <Typography variant="caption" display="block">GSTIN: {selectedInvoice.customerGstin || 'Unregistered'}</Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">PLACE OF SUPPLY:</Typography>
                  <Typography variant="subtitle2" fontWeight={800}>{selectedInvoice.placeOfSupply || 'Inter-state'}</Typography>
                  <Typography variant="caption" display="block">Payment: {selectedInvoice.paymentStatus}</Typography>
                </Box>
              </Box>

              <Table size="small" sx={{ mb: 2, border: '1px solid #e5e7eb' }}>
                <TableHead sx={{ bgcolor: '#f9fafb' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Description</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>Taxable Amount</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>CGST / SGST / IGST</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>Total</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <TableRow>
                    <TableCell>Billed Products & Services as per order summary</TableCell>
                    <TableCell align="right">₹{Number(selectedInvoice.totalTaxableAmount || 0).toFixed(2)}</TableCell>
                    <TableCell align="right">₹{Number((selectedInvoice.totalCgst || 0) + (selectedInvoice.totalSgst || 0) + (selectedInvoice.totalIgst || 0)).toFixed(2)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>₹{Number(selectedInvoice.grandTotal || 0).toFixed(2)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                <Box sx={{ width: 280 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="caption">Total Taxable Value:</Typography>
                    <Typography variant="caption" fontWeight={700}>₹{Number(selectedInvoice.totalTaxableAmount || 0).toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="caption">Total GST:</Typography>
                    <Typography variant="caption" fontWeight={700}>₹{Number((selectedInvoice.totalCgst || 0) + (selectedInvoice.totalSgst || 0) + (selectedInvoice.totalIgst || 0)).toFixed(2)}</Typography>
                  </Box>
                  <Divider sx={{ my: 0.5 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                    <Typography variant="subtitle2" fontWeight={900}>Grand Total:</Typography>
                    <Typography variant="subtitle2" fontWeight={900} color="primary.main">₹{Number(selectedInvoice.grandTotal || 0).toFixed(2)}</Typography>
                  </Box>
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setPrintModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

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
  Add, Receipt, Search, Visibility, Print, Refresh, Delete,
  Close, CheckCircle, MonetizationOn, FileDownload,
  ContentCopy, Email, WhatsApp, Cancel, History, Edit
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

export default function BillingSalesPage() {
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth || {});
  const activeCompany = useActiveCompany();
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  // List state
  const [invoices, setInvoices] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');

  // Catalog & Customer data
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  // Create Invoice Modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [placeOfSupply, setPlaceOfSupply] = useState('27'); // Default Maharashtra
  const [companyState] = useState('27'); // Intra-state if equal
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidAmount, setPaidAmount] = useState(0);
  const [remarks, setRemarks] = useState('');
  const [lineItems, setLineItems] = useState([]);

  // View / Print Modal state
  const [viewInvoice, setViewInvoice] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  // Cancel & Activity Log Modal state
  const [cancelModalInv, setCancelModalInv] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Delete Invoice Modal state
  const [deleteModalInv, setDeleteModalInv] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [logsModalOpen, setLogsModalOpen] = useState(false);
  const [logsModalInv, setLogsModalInv] = useState(null);
  const [invoiceLogs, setInvoiceLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const handleCopyInvoiceLink = (inv) => {
    if (!inv.publicToken) {
      toast.error('Public link not available for this invoice.');
      return;
    }
    const url = `${window.location.origin}/invoice/${inv.publicToken}`;
    navigator.clipboard.writeText(url);
    toast.success(`Invoice link copied for #${inv.invoiceNo}`);
  };

  const handleSendEmail = async (inv) => {
    const url = inv.publicToken ? `${window.location.origin}/invoice/${inv.publicToken}` : '';
    try {
      await billingService.sendInvoice(companyId, inv.id, {
        channel: 'Email',
        recipient: inv.customerEmail || inv.customerName
      });
      const subject = encodeURIComponent(`Invoice ${inv.invoiceNo} from ${activeCompany.companyName || 'Our Company'}`);
      const body = encodeURIComponent(`Hello ${inv.customerName},\n\nPlease find your invoice #${inv.invoiceNo} for ₹${Number(inv.grandTotal || 0).toLocaleString('en-IN')}.\n\n${url ? `View & update payment details here:\n${url}\n\n` : ''}Thank you!`);
      window.open(`mailto:${inv.customerEmail || ''}?subject=${subject}&body=${body}`, '_blank');
      toast.success(`Invoice #${inv.invoiceNo} marked as Sent via Email`);
      loadInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send invoice');
    }
  };

  const handleSendWhatsApp = async (inv) => {
    const url = inv.publicToken ? `${window.location.origin}/invoice/${inv.publicToken}` : '';
    try {
      await billingService.sendInvoice(companyId, inv.id, {
        channel: 'WhatsApp',
        recipient: inv.customerMobile || inv.customerName
      });
      const phone = (inv.customerMobile || '').replace(/\D/g, '');
      const text = encodeURIComponent(`Hello ${inv.customerName}, please view & pay Invoice #${inv.invoiceNo} (₹${Number(inv.grandTotal || 0).toLocaleString('en-IN')})${url ? ` here: ${url}` : '.'}`);
      window.open(`https://wa.me/${phone}?text=${text}`, '_blank');
      toast.success(`Invoice #${inv.invoiceNo} marked as Sent via WhatsApp`);
      loadInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send invoice');
    }
  };

  const handleOpenLogs = async (inv) => {
    setLogsModalInv(inv);
    setLogsModalOpen(true);
    setLogsLoading(true);
    try {
      const res = await billingService.getInvoiceLogs(companyId, inv.id);
      let logs = res.data?.data || [];
      if (logs.length === 0) {
        const detailRes = await billingService.getSalesInvoiceById(companyId, inv.id);
        const detail = detailRes.data?.data;
        if (detail) {
          logs = detail.logs?.length ? detail.logs : [
            {
              id: `created-${detail.id}`,
              actionType: detail.status === 'Draft' ? 'Draft Saved' : 'Created',
              description: `Invoice ${detail.invoiceNo} (${detail.status || 'Posted'}) for ${detail.customerName} (₹${Number(detail.grandTotal || 0).toLocaleString('en-IN')}).`,
              actorType: 'System',
              actorName: detail.assignedToName || 'System',
              createdAt: detail.createdAt || detail.invoiceDate
            },
            ...(detail.payments || []).map((p) => ({
              id: `pay-${p.id}`,
              actionType: 'Payment Recorded',
              description: `Payment of ₹${Number(p.amount || 0).toLocaleString('en-IN')} via ${p.paymentMode}${p.transactionNumber ? ` (Txn: ${p.transactionNumber})` : ''} — ${p.validationStatus}`,
              actorType: p.submittedByType || 'CRM',
              actorName: p.submittedByType || 'CRM',
              createdAt: p.createdAt
            }))
          ];
        }
      }
      setInvoiceLogs(logs);
    } catch (err) {
      try {
        const detailRes = await billingService.getSalesInvoiceById(companyId, inv.id);
        const detail = detailRes.data?.data;
        if (detail) {
          setInvoiceLogs([
            {
              id: `created-${detail.id}`,
              actionType: detail.status === 'Draft' ? 'Draft Saved' : 'Created',
              description: `Invoice ${detail.invoiceNo} (${detail.status || 'Posted'}) for ${detail.customerName} (₹${Number(detail.grandTotal || 0).toLocaleString('en-IN')}).`,
              actorType: 'System',
              actorName: 'System',
              createdAt: detail.createdAt || detail.invoiceDate
            },
            ...(detail.payments || []).map((p) => ({
              id: `pay-${p.id}`,
              actionType: 'Payment Recorded',
              description: `Payment of ₹${Number(p.amount || 0).toLocaleString('en-IN')} via ${p.paymentMode}${p.transactionNumber ? ` (Txn: ${p.transactionNumber})` : ''}`,
              actorType: p.submittedByType || 'CRM',
              actorName: p.submittedByType || 'CRM',
              createdAt: p.createdAt
            }))
          ]);
          return;
        }
      } catch {
        // ignore secondary error
      }
      toast.error(err?.response?.data?.message || 'Failed to load invoice activity logs');
      setInvoiceLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalInv) return;
    setCancelling(true);
    try {
      await billingService.cancelInvoice(companyId, cancelModalInv.id, { reason: cancelReason.trim() });
      toast.success(`Invoice #${cancelModalInv.invoiceNo} cancelled`);
      setCancelModalInv(null);
      setCancelReason('');
      loadInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to cancel invoice');
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModalInv) return;
    setDeleting(true);
    try {
      await billingService.deleteSalesInvoice(companyId, deleteModalInv.id);
      toast.success(`Invoice #${deleteModalInv.invoiceNo} deleted`);
      setDeleteModalInv(null);
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete invoice');
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    loadInvoices();
    loadLookups();
  }, [companyId, page, paymentStatusFilter]);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const res = await billingService.getSalesInvoices(companyId, {
        search: searchTerm,
        paymentStatus: paymentStatusFilter,
        page,
        pageSize
      });
      const data = res.data?.data || {};
      setInvoices(data.items || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load sales invoices');
    } finally {
      setLoading(false);
    }
  };

  const loadLookups = async () => {
    try {
      const [custRes, prodRes] = await Promise.all([
        billingService.getCustomers(companyId, { page: 1, pageSize: 100 }),
        billingService.getProducts(companyId, { page: 1, pageSize: 200 })
      ]);
      setCustomers(custRes.data?.data?.items || []);
      setProducts(prodRes.data?.data?.items || prodRes.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Open Create Modal & reset form
  const handleOpenCreateModal = () => {
    setSelectedCustomer(null);
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    setDueDate(new Date().toISOString().split('T')[0]);
    setPlaceOfSupply('27');
    setPaymentMethod('Cash');
    setPaidAmount(0);
    setRemarks('');
    setLineItems([
      {
        productId: 0,
        itemName: '',
        sku: '',
        hsnCode: '',
        quantity: 1,
        unit: 'PCS',
        unitPrice: 0,
        discountPercent: 0,
        gstRate: 18
      }
    ]);
    setCreateModalOpen(true);
  };

  // Line item manipulation
  const handleItemSelect = (index, product) => {
    if (!product) return;
    const isInterState = placeOfSupply !== companyState;
    const rate = parseFloat(product.sellingPrice || product.price || 0);
    const gst = parseFloat(product.gstRate || 18);

    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        productId: product.id,
        itemName: product.productName,
        sku: product.sku || '',
        barcode: product.barcode || '',
        hsnCode: product.hsnSacCode || '9983',
        unit: product.baseUnit || 'PCS',
        unitPrice: rate,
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
        sku: '',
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

    const lineGross = qty * price;
    const lineDisc = (lineGross * discPct) / 100;
    const lineTaxable = lineGross - lineDisc;

    let cgst = 0, sgst = 0, igst = 0;
    if (isInterState) {
      igst = (lineTaxable * gstRate) / 100;
    } else {
      cgst = (lineTaxable * (gstRate / 2)) / 100;
      sgst = (lineTaxable * (gstRate / 2)) / 100;
    }

    const lineTotal = lineTaxable + cgst + sgst + igst;

    totalTaxable += lineTaxable;
    totalDiscount += lineDisc;
    totalCgst += cgst;
    totalSgst += sgst;
    totalIgst += igst;

    return {
      ...item,
      discountAmount: lineDisc,
      taxableValue: lineTaxable,
      cgstRate: isInterState ? 0 : gstRate / 2,
      cgstAmount: cgst,
      sgstRate: isInterState ? 0 : gstRate / 2,
      sgstAmount: sgst,
      igstRate: isInterState ? gstRate : 0,
      igstAmount: igst,
      totalAmount: lineTotal
    };
  });

  const rawTotal = totalTaxable + totalCgst + totalSgst + totalIgst;
  const grandTotal = Math.round(rawTotal);
  const roundOff = Math.round((grandTotal - rawTotal) * 100) / 100;

  // Submit Invoice Creation
  const handleSaveInvoice = async () => {
    const validItems = calculatedItems.filter(i => i.productId > 0 && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Add at least one product with valid quantity');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        warehouseId: 0,
        customerId: selectedCustomer?.id || 0,
        customerName: selectedCustomer?.customerName || 'Walk-in / Cash Customer',
        customerMobile: selectedCustomer?.mobile || '',
        customerGstin: selectedCustomer?.gstin || '',
        invoiceType: 'Tax Invoice',
        invoiceDate,
        dueDate,
        placeOfSupply: INDIAN_STATES.find(s => s.code === placeOfSupply)?.name || 'Local',
        totalTaxableAmount: Math.round(totalTaxable * 100) / 100,
        totalCgst: Math.round(totalCgst * 100) / 100,
        totalSgst: Math.round(totalSgst * 100) / 100,
        totalIgst: Math.round(totalIgst * 100) / 100,
        totalCess: 0,
        discountAmount: Math.round(totalDiscount * 100) / 100,
        roundOff,
        grandTotal,
        paidAmount: parseFloat(paidAmount) || 0,
        paymentMethod,
        remarks,
        posShiftId: 0,
        items: validItems
      };

      const res = await billingService.createSalesInvoice(companyId, payload);
      toast.success(`Invoice created! #${res.data?.data?.invoiceNo || ''}`);
      setCreateModalOpen(false);
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invoice');
    } finally {
      setSubmitting(false);
    }
  };

  // View Order Details
  const handleOpenDetails = async (invoiceId) => {
    try {
      const res = await billingService.getSalesInvoiceById(companyId, invoiceId);
      setViewInvoice(res.data?.data);
      setDetailsModalOpen(true);
    } catch (err) {
      toast.error('Failed to load order details');
    }
  };

  // View / Print Invoice
  const handlePrintInvoice = async (invoiceId) => {
    try {
      const res = await billingService.getSalesInvoiceById(companyId, invoiceId);
      setViewInvoice(res.data?.data);
      setPrintModalOpen(true);
    } catch (err) {
      toast.error('Failed to load invoice for printing');
    }
  };

  const handleViewInvoice = handleOpenDetails;

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="Sales Invoices & Billing"
        subtitle="GST tax invoices, credit notes, e-way bill generation and party ledgers"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadInvoices}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/billing/sales/new')}
              sx={{ fontWeight: 700 }}
            >
              Create Tax Invoice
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
              placeholder="Search by invoice # or customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadInvoices(); }}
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
            <Button fullWidth variant="outlined" onClick={loadInvoices}>
              Apply Filters
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Invoices Table */}
      <Card sx={{ borderRadius: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <TableContainer component={Paper} elevation={0}>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
              <TableRow>
                <TableCell>Invoice #</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Customer Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Taxable (₹)</TableCell>
                <TableCell align="right">Total GST (₹)</TableCell>
                <TableCell align="right">Grand Total (₹)</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Payment</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={30} />
                  </TableCell>
                </TableRow>
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                    <Receipt sx={{ fontSize: 48, color: '#cbd5e1', mb: 1, display: 'block', mx: 'auto' }} />
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No invoices found
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Click 'Create Tax Invoice' above to generate your first GST sales invoice.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                invoices.map((inv) => (
                  <TableRow key={inv.id} hover>
                    <TableCell>
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color="primary"
                        sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                        onClick={() => handleOpenDetails(inv.id)}
                      >
                        {inv.invoiceNo}
                      </Typography>
                      {inv.customerGstin ? (
                        <Typography variant="caption" color="text.secondary">
                          GST: {inv.customerGstin}
                        </Typography>
                      ) : (
                        <Typography variant="caption" sx={{ color: '#d97706', fontWeight: 600 }}>
                          Without GST
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(inv.invoiceDate).toLocaleDateString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {inv.customerName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {inv.customerMobile || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={inv.invoiceType || (inv.customerGstin ? 'Tax Invoice' : 'Retail / Bill of Supply')}
                        size="small"
                        color={inv.invoiceType === 'Retail POS' ? 'secondary' : (inv.customerGstin ? 'default' : 'info')}
                        sx={{ height: 22, fontSize: '0.72rem' }}
                      />
                    </TableCell>
                    <TableCell align="right">₹{inv.totalTaxableAmount?.toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right">
                      ₹{((inv.totalCgst || 0) + (inv.totalSgst || 0) + (inv.totalIgst || 0))?.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={800} color="success.main">
                        ₹{inv.grandTotal?.toLocaleString('en-IN')}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={inv.status || 'Posted'}
                        size="small"
                        variant={inv.status === 'Draft' ? 'outlined' : 'filled'}
                        color={
                          inv.status === 'Cancelled' ? 'error' :
                          inv.status === 'Draft' ? 'warning' :
                          inv.status === 'Sent' ? 'info' : 'default'
                        }
                        sx={{ fontWeight: 700, height: 22 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={inv.paymentStatus}
                        size="small"
                        color={
                          inv.paymentStatus === 'Paid' ? 'success' :
                          inv.paymentStatus === 'Partial' ? 'warning' : 'error'
                        }
                        sx={{ fontWeight: 700, height: 22 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} justifyContent="center" flexWrap="nowrap">
                        <Tooltip title="View Details">
                          <IconButton size="small" color="info" onClick={() => handleOpenDetails(inv.id)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {inv.status !== 'Cancelled' && Number(inv.paidAmount || 0) === 0 && (
                          <Tooltip title="Edit Invoice / Draft">
                            <IconButton
                              size="small"
                              color="warning"
                              onClick={() => navigate(`/ca/billing/sales/new?editId=${inv.id}`)}
                            >
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {inv.publicToken && (
                          <Tooltip title="Copy Invoice URL">
                            <IconButton size="small" color="primary" onClick={() => handleCopyInvoiceLink(inv)}>
                              <ContentCopy fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {inv.status !== 'Cancelled' && (
                          <>
                            <Tooltip title="Send via Email">
                              <IconButton size="small" color="primary" onClick={() => handleSendEmail(inv)}>
                                <Email fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Send via WhatsApp">
                              <IconButton size="small" color="success" onClick={() => handleSendWhatsApp(inv)}>
                                <WhatsApp fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Invoice Activity Log">
                          <IconButton size="small" color="secondary" onClick={() => handleOpenLogs(inv)}>
                            <History fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Print Invoice (A4)">
                          <IconButton size="small" color="primary" onClick={() => handlePrintInvoice(inv.id)}>
                            <Print fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {inv.status !== 'Cancelled' && Number(inv.paidAmount || 0) === 0 && inv.paymentStatus !== 'Paid' && (
                          <Tooltip title="Cancel Unpaid Invoice">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => { setCancelModalInv(inv); setCancelReason(''); }}
                            >
                              <Cancel fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Delete Invoice">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => setDeleteModalInv(inv)}
                          >
                            <Delete fontSize="small" />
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

      {/* ── CREATE TAX INVOICE BUILDER DIALOG ──────────────────────────────── */}
      <Dialog
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Create GST Tax Invoice</span>
          <IconButton onClick={() => setCreateModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Grid container spacing={2.5}>
            {/* Header / Party Selection */}
            <Grid item xs={12} md={4}>
              <Autocomplete
                size="small"
                options={customers}
                value={selectedCustomer}
                getOptionLabel={(c) => `${c.customerName} (${c.gstin || c.mobile || 'Regular'})`}
                onChange={(_, val) => setSelectedCustomer(val)}
                renderInput={(params) => <TextField {...params} label="Customer / Buyer *" />}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={2.5}>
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

            <Grid item xs={12} sm={6} md={2.5}>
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

            <Grid item xs={12} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Place of Supply</InputLabel>
                <Select
                  value={placeOfSupply}
                  label="Place of Supply"
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                >
                  {INDIAN_STATES.map(s => (
                    <MenuItem key={s.code} value={s.code}>
                      {s.name} ({s.code}) {s.code === companyState ? '• Intra-State' : '• Inter-State (IGST)'}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Line Items Table */}
            <Grid item xs={12}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                INVOICE LINE ITEMS {isInterState ? '(Inter-State: IGST applies)' : '(Intra-State: CGST + SGST applies)'}
              </Typography>

              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                    <TableRow>
                      <TableCell width="35%">Product / Item *</TableCell>
                      <TableCell width="12%">HSN/SAC</TableCell>
                      <TableCell width="10%">Qty</TableCell>
                      <TableCell width="14%">Rate (₹)</TableCell>
                      <TableCell width="10%">Disc %</TableCell>
                      <TableCell width="10%">GST %</TableCell>
                      <TableCell align="right" width="15%">Amount (₹)</TableCell>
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
                              getOptionLabel={(p) => `${p.productName} (₹${p.sellingPrice || 0})`}
                              value={products.find(p => p.id === item.productId) || null}
                              onChange={(_, val) => handleItemSelect(idx, val)}
                              renderInput={(params) => <TextField {...params} placeholder="Select item..." />}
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
                              value={item.unitPrice}
                              onChange={(e) => updateLineItem(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              size="small"
                              type="number"
                              value={item.discountPercent}
                              onChange={(e) => updateLineItem(idx, 'discountPercent', parseFloat(e.target.value) || 0)}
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
                Add Line Item
              </Button>
            </Grid>

            {/* Bottom Section: Payment terms & Calculation */}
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
                        <MenuItem value="UPI">UPI</MenuItem>
                        <MenuItem value="Cheque">Cheque</MenuItem>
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
                  label="Remarks / Notes"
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
                  {isInterState ? (
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">IGST Amount:</Typography>
                      <Typography variant="body2" fontWeight={600}>₹{totalIgst.toFixed(2)}</Typography>
                    </Box>
                  ) : (
                    <>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">CGST Amount:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{totalCgst.toFixed(2)}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">SGST Amount:</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{totalSgst.toFixed(2)}</Typography>
                      </Box>
                    </>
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
            onClick={handleSaveInvoice}
            disabled={submitting}
            sx={{ fontWeight: 700, px: 3 }}
          >
            {submitting ? <CircularProgress size={22} color="inherit" /> : 'Generate Tax Invoice'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── ORDER DETAILS MODAL ───────────────────────────────────────────── */}
      <Dialog
        open={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1, borderBottom: '1px solid #e2e8f0' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Receipt color="primary" />
            <Box>
              <Typography variant="h6" fontWeight={800}>
                Order Details • {viewInvoice?.invoiceNo}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {activeCompany.companyName || user?.companyName || 'Company'} • Created on {viewInvoice?.invoiceDate ? new Date(viewInvoice.invoiceDate).toLocaleDateString() : '-'}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Print />}
              onClick={() => { setDetailsModalOpen(false); setPrintModalOpen(true); }}
            >
              Print Invoice
            </Button>
            <IconButton onClick={() => setDetailsModalOpen(false)} size="small">
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          {viewInvoice && (() => {
            const isB2C = !viewInvoice.customerGstin || viewInvoice.customerGstin.trim() === '';
            return (
              <Stack spacing={2.5}>
                {/* Top Summary Cards */}
                <Grid container spacing={2}>
                  {/* Customer Card */}
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', height: '100%' }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        {isB2C ? 'RETAIL BUYER / CONSUMER' : 'REGISTERED BUYER (B2B)'}
                      </Typography>
                      <Typography variant="subtitle1" fontWeight={800} sx={{ mt: 0.5 }}>
                        {viewInvoice.customerName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Mobile: {viewInvoice.customerMobile || '-'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Address: {viewInvoice.billingAddress || viewInvoice.customerAddress || 'Local Walk-in'}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        {isB2C ? (
                          <Chip label="Consumer / Without GST" size="small" sx={{ bgcolor: '#fef3c7', color: '#92400e', fontWeight: 700 }} />
                        ) : (
                          <Chip label={`GSTIN: ${viewInvoice.customerGstin}`} size="small" color="primary" sx={{ fontWeight: 700 }} />
                        )}
                      </Box>
                    </Card>
                  </Grid>

                  {/* Order & Payment Info */}
                  <Grid size={{ xs: 12, md: 3.5 }}>
                    <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', height: '100%' }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary">
                        ORDER & FULFILLMENT
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>
                        <strong>Billed By:</strong> {activeCompany.companyName || user?.companyName || 'Company'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Invoice Type:</strong> {viewInvoice.invoiceType || (isB2C ? 'Bill of Supply' : 'Tax Invoice')}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Place of Supply:</strong> {viewInvoice.placeOfSupply || 'Local'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Payment Method:</strong> {viewInvoice.paymentMethod || 'Cash'}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Payment Status:</strong>{' '}
                        <Chip
                          label={viewInvoice.paymentStatus || 'Paid'}
                          size="small"
                          color={viewInvoice.paymentStatus === 'Paid' ? 'success' : 'warning'}
                          sx={{ height: 20, fontSize: '0.72rem', fontWeight: 700 }}
                        />
                      </Typography>
                    </Card>
                  </Grid>

                  {/* Financial KPI */}
                  <Grid size={{ xs: 12, md: 3.5 }}>
                    <Card sx={{ p: 2, bgcolor: '#f0fdf4', borderRadius: 1, border: '1px solid #bbf7d0', height: '100%' }}>
                      <Typography variant="caption" fontWeight={700} color="success.dark">
                        FINANCIAL TOTAL
                      </Typography>
                      <Typography variant="h5" fontWeight={900} color="success.dark" sx={{ my: 0.5 }}>
                        ₹{viewInvoice.grandTotal?.toLocaleString('en-IN')}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Paid: ₹{(viewInvoice.paidAmount || 0)?.toLocaleString('en-IN')}
                      </Typography>
                      <Typography variant="caption" color={viewInvoice.balanceAmount > 0 ? 'error.main' : 'text.secondary'} display="block" fontWeight={600}>
                        Balance Due: ₹{(viewInvoice.balanceAmount || 0)?.toLocaleString('en-IN')}
                      </Typography>
                    </Card>
                  </Grid>
                </Grid>

                {/* Line Items Table */}
                <Box>
                  <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>
                    Ordered Items & Quantities
                  </Typography>
                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #cbd5e1', borderRadius: 1 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 800 } }}>
                        {isB2C ? (
                          <TableRow>
                            <TableCell>#</TableCell>
                            <TableCell>Item Description</TableCell>
                            <TableCell align="right">Qty</TableCell>
                            <TableCell align="center">Unit</TableCell>
                            <TableCell align="right">Rate (₹)</TableCell>
                            <TableCell align="right">Discount (₹)</TableCell>
                            <TableCell align="right">Amount (₹)</TableCell>
                          </TableRow>
                        ) : (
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
                        )}
                      </TableHead>
                      <TableBody>
                        {(viewInvoice.items || []).map((it, idx) => (
                          <TableRow key={idx} hover>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell>
                              <Typography variant="body2" fontWeight={700}>{it.itemName}</Typography>
                              {it.sku && <Typography variant="caption" color="text.secondary">SKU: {it.sku}</Typography>}
                            </TableCell>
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
                                <TableCell align="center">{it.gstRate}%</TableCell>
                                <TableCell align="right" fontWeight={700}>₹{it.totalAmount?.toFixed(2)}</TableCell>
                              </>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>

                {/* Bottom Financial Summary & Notes */}
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 7 }}>
                    {viewInvoice.remarks && (
                      <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          REMARKS / INSTRUCTIONS
                        </Typography>
                        <Typography variant="body2">{viewInvoice.remarks}</Typography>
                      </Box>
                    )}
                  </Grid>
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Card sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0' }}>
                      <Stack spacing={1}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">{isB2C ? 'Subtotal:' : 'Taxable Amount:'}</Typography>
                          <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalTaxableAmount?.toFixed(2)}</Typography>
                        </Box>
                        {!isB2C && (
                          <>
                            {viewInvoice.totalCgst > 0 && (
                              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2">Central GST (CGST):</Typography>
                                <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalCgst?.toFixed(2)}</Typography>
                              </Box>
                            )}
                            {viewInvoice.totalSgst > 0 && (
                              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2">State GST (SGST):</Typography>
                                <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalSgst?.toFixed(2)}</Typography>
                              </Box>
                            )}
                            {viewInvoice.totalIgst > 0 && (
                              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                <Typography variant="body2">Integrated GST (IGST):</Typography>
                                <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalIgst?.toFixed(2)}</Typography>
                              </Box>
                            )}
                          </>
                        )}
                        {viewInvoice.discountAmount > 0 && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="body2">Discount:</Typography>
                            <Typography variant="body2" color="error.main">-₹{viewInvoice.discountAmount?.toFixed(2)}</Typography>
                          </Box>
                        )}
                        {viewInvoice.roundOff !== 0 && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="body2">Round Off:</Typography>
                            <Typography variant="body2">₹{viewInvoice.roundOff}</Typography>
                          </Box>
                        )}
                        <Divider />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="subtitle1" fontWeight={800}>Total Amount:</Typography>
                          <Typography variant="subtitle1" fontWeight={900} color="success.main">
                            ₹{viewInvoice.grandTotal?.toLocaleString('en-IN')}
                          </Typography>
                        </Box>
                      </Stack>
                    </Card>
                  </Grid>
                </Grid>
              </Stack>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setDetailsModalOpen(false)}>Close</Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Print />}
            onClick={() => { setDetailsModalOpen(false); setPrintModalOpen(true); }}
          >
            Open Printable Invoice
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── OFFICIAL A4 PRINT MODAL (TAX INVOICE / BILL OF SUPPLY) ───────── */}
      <Dialog
        open={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" fontWeight={800}>
            {viewInvoice?.customerGstin ? 'Tax Invoice Preview' : 'Retail Invoice / Bill of Supply'}
          </Typography>
          <IconButton onClick={() => setPrintModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {viewInvoice && (() => {
            const isB2C = !viewInvoice.customerGstin || viewInvoice.customerGstin.trim() === '';
            return (
              <Box
                id="a4-gst-invoice"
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
                        Retail Consumer Sale • Section 31(3)(c) • Without GST
                      </Typography>
                    )}
                    <Typography variant="subtitle1" fontWeight={800} color="primary">
                      Invoice #: {viewInvoice.invoiceNo}
                    </Typography>
                    <Typography variant="body2">
                      Date: {new Date(viewInvoice.invoiceDate).toLocaleDateString()}
                    </Typography>
                    <Typography variant="body2">
                      Place of Supply: {viewInvoice.placeOfSupply || 'Local'}
                    </Typography>
                  </Grid>
                </Grid>

                {/* Buyer Details */}
                <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 1, border: '1px solid #e2e8f0', mb: 3 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    {isB2C ? 'CUSTOMER / RETAIL BUYER DETAILS:' : 'BILLED TO (BUYER):'}
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={800}>
                    {viewInvoice.customerName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Mobile: {viewInvoice.customerMobile || '-'}
                  </Typography>
                  {isB2C ? (
                    <Typography variant="body2" sx={{ color: '#d97706', fontWeight: 600 }}>
                      Category: Consumer / Unregistered (No GST Input Tax Credit Available)
                    </Typography>
                  ) : (
                    <Typography variant="body2" fontWeight={600} color="primary">
                      Buyer GSTIN: {viewInvoice.customerGstin}
                    </Typography>
                  )}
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
                          <TableCell align="center">GST %</TableCell>
                          <TableCell align="right">Total (₹)</TableCell>
                        </TableRow>
                      )}
                    </TableHead>
                    <TableBody>
                      {(viewInvoice.items || []).map((it, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight={700}>{it.itemName}</Typography>
                            {it.sku && <Typography variant="caption" color="text.secondary">SKU: {it.sku}</Typography>}
                          </TableCell>
                          {isB2C ? (
                            <>
                              <TableCell align="right">{it.quantity}</TableCell>
                              <TableCell align="center">{it.unit}</TableCell>
                              <TableCell align="right">₹{it.unitPrice?.toFixed(2)}</TableCell>
                              <TableCell align="right">₹{(it.discountAmount || 0)?.toFixed(2)}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                ₹{it.totalAmount?.toFixed(2)}
                              </TableCell>
                            </>
                          ) : (
                            <>
                              <TableCell>{it.hsnCode || '-'}</TableCell>
                              <TableCell align="right">{it.quantity} {it.unit}</TableCell>
                              <TableCell align="right">₹{it.unitPrice.toFixed(2)}</TableCell>
                              <TableCell align="right">₹{it.taxableValue.toFixed(2)}</TableCell>
                              <TableCell align="center">{it.gstRate}%</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                ₹{it.totalAmount.toFixed(2)}
                              </TableCell>
                            </>
                          )}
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
                        PAYMENT & BANK DETAILS:
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>Bank: HDFC Bank Ltd</Typography>
                      <Typography variant="body2">A/C: 50200012345678</Typography>
                      <Typography variant="body2">IFSC: HDFC0001234</Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                        Payment Method: {viewInvoice.paymentMethod || 'Cash'}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Stack spacing={0.8}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2">{isB2C ? 'Items Subtotal:' : 'Total Taxable Value:'}</Typography>
                        <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalTaxableAmount?.toFixed(2)}</Typography>
                      </Box>
                      {!isB2C && (
                        <>
                          {viewInvoice.totalCgst > 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">Central GST (CGST):</Typography>
                              <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalCgst?.toFixed(2)}</Typography>
                            </Box>
                          )}
                          {viewInvoice.totalSgst > 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">State GST (SGST):</Typography>
                              <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalSgst?.toFixed(2)}</Typography>
                            </Box>
                          )}
                          {viewInvoice.totalIgst > 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2">Integrated GST (IGST):</Typography>
                              <Typography variant="body2" fontWeight={600}>₹{viewInvoice.totalIgst?.toFixed(2)}</Typography>
                            </Box>
                          )}
                        </>
                      )}
                      {viewInvoice.discountAmount > 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Discount:</Typography>
                          <Typography variant="body2" color="error.main">-₹{viewInvoice.discountAmount?.toFixed(2)}</Typography>
                        </Box>
                      )}
                      {viewInvoice.roundOff !== 0 && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2">Round Off:</Typography>
                          <Typography variant="body2">₹{viewInvoice.roundOff}</Typography>
                        </Box>
                      )}
                      <Divider />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="h6" fontWeight={800}>Invoice Total:</Typography>
                        <Typography variant="h6" fontWeight={800} color="success.main">
                          ₹{viewInvoice.grandTotal?.toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Stack>
                  </Grid>
                </Grid>

                {/* Signatory */}
                <Box sx={{ mt: 5, pt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <Typography variant="caption" color="text.secondary">
                    {isB2C
                      ? 'Thank you for your business! Retail sale invoice generated under Section 31(3)(c) of CGST Act.'
                      : 'Declaration: We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.'}
                  </Typography>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" fontWeight={700}>For {activeCompany.companyName || user?.companyName || 'Company'}</Typography>
                    <Box sx={{ height: 40 }} />
                    <Typography variant="caption" color="text.secondary">Authorized Signatory</Typography>
                  </Box>
                </Box>
              </Box>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setPrintModalOpen(false)}>Close</Button>
          <Button variant="contained" startIcon={<Print />} onClick={() => window.print()}>
            Print Invoice (A4)
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── CANCEL INVOICE CONFIRMATION DIALOG ────────────────────────────── */}
      <Dialog
        open={Boolean(cancelModalInv)}
        onClose={() => !cancelling && setCancelModalInv(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: 'error.main' }}>
          Cancel Invoice #{cancelModalInv?.invoiceNo}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Are you sure you want to cancel this unpaid invoice for <strong>{cancelModalInv?.customerName}</strong>? This action will be recorded in the invoice log.
          </Typography>
          <TextField
            fullWidth
            size="small"
            multiline
            rows={2}
            label="Cancellation Reason (Optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCancelModalInv(null)} disabled={cancelling}>Keep Invoice</Button>
          <Button variant="contained" color="error" onClick={handleConfirmCancel} disabled={cancelling}>
            {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── DELETE INVOICE CONFIRMATION MODAL ─────────────────────────────── */}
      <Dialog open={Boolean(deleteModalInv)} onClose={() => !deleting && setDeleteModalInv(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Delete Invoice #{deleteModalInv?.invoiceNo}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to permanently delete this invoice for <strong>{deleteModalInv?.customerName}</strong>? Any linked advance adjustments and payments on this invoice will also be removed.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteModalInv(null)} disabled={deleting}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete Invoice'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── INVOICE ACTIVITY LOG DIALOG ───────────────────────────────────── */}
      <Dialog
        open={logsModalOpen}
        onClose={() => setLogsModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <span>Invoice Activity Log — #{logsModalInv?.invoiceNo}</span>
          <IconButton size="small" onClick={() => setLogsModalOpen(false)}>
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {logsLoading ? (
            <Box sx={{ py: 4, textAlign: 'center' }}><CircularProgress size={28} /></Box>
          ) : invoiceLogs.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
              No activity logs recorded for this invoice yet.
            </Typography>
          ) : (
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Timestamp</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Details</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>By</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoiceLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={log.actionType}
                        color={
                          log.actionType === 'Cancelled' ? 'error' :
                          log.actionType === 'Payment Recorded' || log.actionType === 'Payment Validated' ? 'success' :
                          log.actionType === 'Sent' ? 'info' : 'default'
                        }
                        sx={{ fontWeight: 700, height: 22 }}
                      />
                    </TableCell>
                    <TableCell>{log.description}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {log.actorName || log.actorType || 'System'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setLogsModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

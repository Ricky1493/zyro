import React, { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Typography, Grid, Button, IconButton, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip, TextField,
  MenuItem, Select, FormControl, InputLabel, Dialog, DialogTitle,
  DialogContent, DialogActions, CircularProgress, Tooltip, Stack,
  Divider, Checkbox, FormControlLabel, Alert, alpha, useTheme, Pagination
} from '@mui/material';
import {
  Receipt, Payment, VerifiedUser, ContentCopy, Print, Refresh,
  Search, OpenInNew, CheckCircle, Cancel, Add, AccountBalanceWallet
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import { billingService } from '../../services/billingServices';

const PAYMENT_STATUS_COLORS = {
  Paid: 'success',
  Partial: 'warning',
  Pending: 'error'
};

const VALIDATION_STATUS_COLORS = {
  Verified: 'success',
  'Pending Verification': 'warning',
  Rejected: 'error'
};

export default function CrmDealInvoicesPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const isAccountsOrAdmin = ['Company Admin', 'Super Admin', 'Accountant', 'Billing Manager', 'Sales Manager'].includes(user?.roleName);

  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [validationStatus, setValidationStatus] = useState('');

  // Settle Payment Modal
  const [settleInvoice, setSettleInvoice] = useState(null);
  const [settling, setSettling] = useState(false);
  const [settleForm, setSettleForm] = useState({
    amount: '',
    paymentMode: 'UPI',
    transactionNumber: '',
    useCreditLimit: false,
    clientApprovedCredit: false,
    remarks: ''
  });

  // Accounts Validation Modal
  const [validateTarget, setValidateTarget] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validateForm, setValidateForm] = useState({
    validationStatus: 'Verified',
    remarks: ''
  });

  // Print Preview Modal
  const [printInvoice, setPrintInvoice] = useState(null);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await billingService.getCrmDealInvoices(companyId, {
        search,
        paymentStatus,
        validationStatus,
        page,
        pageSize
      });
      const data = res.data?.data || {};
      setInvoices(data.items || []);
      setTotalCount(data.totalCount || 0);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load CRM deal invoices');
    } finally {
      setLoading(false);
    }
  }, [companyId, search, paymentStatus, validationStatus, page]);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const handleOpenSettle = (inv) => {
    setSettleInvoice(inv);
    setSettleForm({
      amount: String(inv.balanceAmount || inv.grandTotal || ''),
      paymentMode: 'UPI',
      transactionNumber: '',
      useCreditLimit: false,
      clientApprovedCredit: false,
      remarks: ''
    });
  };

  const handleConfirmSettle = async () => {
    if (!settleInvoice) return;
    const amt = parseFloat(settleForm.amount);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid settlement amount');
      return;
    }
    if ((settleForm.useCreditLimit || settleForm.paymentMode === 'Credit Limit') && !settleForm.clientApprovedCredit) {
      toast.error('Client approval is required to deduct from Credit Limit');
      return;
    }

    setSettling(true);
    try {
      await billingService.settleInvoicePayment(companyId, settleInvoice.id, {
        amount: amt,
        paymentMode: settleForm.useCreditLimit ? 'Credit Limit' : settleForm.paymentMode,
        transactionNumber: settleForm.transactionNumber,
        useCreditLimit: settleForm.useCreditLimit || settleForm.paymentMode === 'Credit Limit',
        clientApprovedCredit: settleForm.clientApprovedCredit,
        remarks: settleForm.remarks
      });
      toast.success('Payment settled and queued for Accounts verification!');
      setSettleInvoice(null);
      loadInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to settle payment');
    } finally {
      setSettling(false);
    }
  };

  const handleOpenValidate = (inv) => {
    setValidateTarget(inv);
    setValidateForm({
      validationStatus: 'Verified',
      remarks: ''
    });
  };

  const handleConfirmValidate = async () => {
    if (!validateTarget) return;
    setValidating(true);
    try {
      await billingService.validateInvoice(companyId, validateTarget.id, validateForm);
      toast.success(`Invoice marked as ${validateForm.validationStatus}`);
      setValidateTarget(null);
      loadInvoices();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Validation update failed');
    } finally {
      setValidating(false);
    }
  };

  const handleCopyClientLink = (inv) => {
    const url = `${window.location.origin}/invoice/${inv.publicToken}`;
    navigator.clipboard.writeText(url);
    toast.success('Dedicated client payment link copied!');
  };

  const handleOpenPrint = async (inv) => {
    try {
      const res = await billingService.getSalesInvoiceById(companyId, inv.id);
      setPrintInvoice(res.data?.data || inv);
    } catch {
      setPrintInvoice(inv);
    }
  };

  const totalBilled = invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + Number(i.paidAmount || 0), 0);
  const totalBalance = invoices.reduce((s, i) => s + Number(i.balanceAmount || 0), 0);
  const pendingVerification = invoices.filter(i => i.validationStatus === 'Pending Verification').length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="CRM Deal Invoices & Settlements"
        subtitle="Track deal-linked invoices, settle partial or credit-limit payments, share client payment links, and verify accounts clearance"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<Add />}
              onClick={() => navigate('/ca/billing/sales/new')}
            >
              New Invoice
            </Button>
            <Button variant="outlined" size="small" startIcon={<Refresh />} onClick={loadInvoices}>
              Refresh
            </Button>
          </Box>
        }
      />

      {/* Summary KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.15) }}>
            <Typography variant="caption" fontWeight={800} color="primary.main">TOTAL DEAL BILLED</Typography>
            <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>₹{totalBilled.toLocaleString('en-IN')}</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha('#10b981', 0.04), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" fontWeight={800} color="success.main">COLLECTED / PAID</Typography>
            <Typography variant="h4" fontWeight={800} color="success.main" sx={{ mt: 0.5 }}>₹{totalPaid.toLocaleString('en-IN')}</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha('#ef4444', 0.04), border: '1px solid', borderColor: alpha('#ef4444', 0.2) }}>
            <Typography variant="caption" fontWeight={800} color="error.main">OUTSTANDING BALANCE</Typography>
            <Typography variant="h4" fontWeight={800} color="error.main" sx={{ mt: 0.5 }}>₹{totalBalance.toLocaleString('en-IN')}</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha('#f59e0b', 0.05), border: '1px solid', borderColor: alpha('#f59e0b', 0.25) }}>
            <Typography variant="caption" fontWeight={800} color="warning.main">PENDING ACCOUNTS VALIDATION</Typography>
            <Typography variant="h4" fontWeight={800} color="warning.main" sx={{ mt: 0.5 }}>{pendingVerification}</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 1.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, md: 5 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Invoice #, Deal Name, or Customer..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              InputProps={{ startAdornment: <Search fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Payment Status</InputLabel>
              <Select value={paymentStatus} label="Payment Status" onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}>
                <MenuItem value="">All Payment Statuses</MenuItem>
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="Partial">Partial</MenuItem>
                <MenuItem value="Paid">Paid</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Accounts Validation</InputLabel>
              <Select value={validationStatus} label="Accounts Validation" onChange={(e) => { setValidationStatus(e.target.value); setPage(1); }}>
                <MenuItem value="">All Validation States</MenuItem>
                <MenuItem value="Pending Verification">Pending Verification</MenuItem>
                <MenuItem value="Verified">Verified by Accounts</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {/* Invoices Table */}
      <Card sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Deal & Customer</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Rep</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Total (₹)</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Paid / Balance</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Payment Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Accounts Validation</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress /></TableCell></TableRow>
              ) : invoices.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}>No deal-linked invoices found.</TableCell></TableRow>
              ) : (
                invoices.map((inv) => (
                  <TableRow key={inv.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={800} color="primary.main">{inv.invoiceNo}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString() : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700}>{inv.customerName}</Typography>
                      {inv.dealId && (
                        <Typography
                          variant="caption"
                          color="primary.main"
                          sx={{ cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}
                          onClick={() => navigate(`/ca/crm/deals/${inv.dealId}`)}
                        >
                          {inv.dealName || `Deal #${inv.dealId}`}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{inv.assignedToName || '—'}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={800}>₹{Number(inv.grandTotal || 0).toLocaleString('en-IN')}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="caption" color="success.main" fontWeight={700} display="block">
                        Paid: ₹{Number(inv.paidAmount || 0).toLocaleString('en-IN')}
                      </Typography>
                      <Typography variant="caption" color={Number(inv.balanceAmount) > 0 ? 'error.main' : 'text.secondary'} fontWeight={700}>
                        Bal: ₹{Number(inv.balanceAmount || 0).toLocaleString('en-IN')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={inv.paymentStatus}
                        color={PAYMENT_STATUS_COLORS[inv.paymentStatus] || 'default'}
                        sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                      />
                      {inv.transactionNumber && (
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.25 }}>
                          {inv.paymentMethod}: {inv.transactionNumber}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={inv.validationStatus || 'Pending Verification'}
                        color={VALIDATION_STATUS_COLORS[inv.validationStatus] || 'warning'}
                        sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                        {Number(inv.balanceAmount) > 0 && (
                          <Tooltip title="Settle Payment">
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<Payment />}
                              onClick={() => handleOpenSettle(inv)}
                              sx={{ textTransform: 'none', fontWeight: 700, py: 0.25, px: 1 }}
                            >
                              Settle
                            </Button>
                          </Tooltip>
                        )}
                        {isAccountsOrAdmin && (
                          <Tooltip title="Billing / Accounts Verification">
                            <IconButton size="small" color="primary" onClick={() => handleOpenValidate(inv)}>
                              <VerifiedUser fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Copy Dedicated Client Payment Link">
                          <IconButton size="small" onClick={() => handleCopyClientLink(inv)}>
                            <ContentCopy fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Open Client Invoice Link">
                          <IconButton size="small" onClick={() => window.open(`/invoice/${inv.publicToken}`, '_blank')}>
                            <OpenInNew fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Print Invoice">
                          <IconButton size="small" onClick={() => handleOpenPrint(inv)}>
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
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
            <Pagination count={Math.ceil(totalCount / pageSize)} page={page} onChange={(_, p) => setPage(p)} color="primary" />
          </Box>
        )}
      </Card>

      {/* Settle Payment Modal */}
      <Dialog open={!!settleInvoice} onClose={() => setSettleInvoice(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Settle Payment — {settleInvoice?.invoiceNo}
        </DialogTitle>
        <DialogContent dividers>
          {settleInvoice && (
            <Stack spacing={2}>
              <Alert severity="info">
                <strong>Customer:</strong> {settleInvoice.customerName} •{' '}
                <strong>Total:</strong> ₹{Number(settleInvoice.grandTotal || 0).toLocaleString('en-IN')} •{' '}
                <strong>Balance Due:</strong> ₹{Number(settleInvoice.balanceAmount || 0).toLocaleString('en-IN')}
                <br />
                <strong>Available Credit Limit:</strong> ₹{Math.max(0, Number(settleInvoice.customerCreditLimit || 100000) - Number(settleInvoice.customerCreditUsed || 0)).toLocaleString('en-IN')}
              </Alert>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Amount Received (₹)"
                    value={settleForm.amount}
                    onChange={(e) => setSettleForm({ ...settleForm, amount: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Payment Mode</InputLabel>
                    <Select
                      value={settleForm.paymentMode}
                      label="Payment Mode"
                      onChange={(e) => setSettleForm({
                        ...settleForm,
                        paymentMode: e.target.value,
                        useCreditLimit: e.target.value === 'Credit Limit'
                      })}
                    >
                      <MenuItem value="UPI">UPI / QR</MenuItem>
                      <MenuItem value="Bank Transfer">Bank Transfer (NEFT/RTGS)</MenuItem>
                      <MenuItem value="Cash">Cash</MenuItem>
                      <MenuItem value="Cheque">Cheque</MenuItem>
                      <MenuItem value="Card">Card</MenuItem>
                      <MenuItem value="Credit Limit">Take from Credit Limit (Client Approved)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Transaction / UTR / Reference Number"
                    placeholder="e.g. UTR-882910324"
                    value={settleForm.transactionNumber}
                    onChange={(e) => setSettleForm({ ...settleForm, transactionNumber: e.target.value })}
                  />
                </Grid>
                {(settleForm.useCreditLimit || settleForm.paymentMode === 'Credit Limit') && (
                  <Grid size={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={settleForm.clientApprovedCredit}
                          onChange={(e) => setSettleForm({ ...settleForm, clientApprovedCredit: e.target.checked })}
                        />
                      }
                      label="Confirm client approved deducting this amount from their Credit Limit"
                    />
                  </Grid>
                )}
                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    multiline
                    rows={2}
                    label="Settlement Remarks"
                    value={settleForm.remarks}
                    onChange={(e) => setSettleForm({ ...settleForm, remarks: e.target.value })}
                  />
                </Grid>
              </Grid>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSettleInvoice(null)}>Cancel</Button>
          <Button variant="contained" color="success" disabled={settling} onClick={handleConfirmSettle}>
            {settling ? 'Saving...' : 'Record Settlement'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Accounts / Billing Validation Modal */}
      <Dialog open={!!validateTarget} onClose={() => setValidateTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Accounts / Billing Validation</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Verify payment transaction <strong>{validateTarget?.transactionNumber || 'N/A'}</strong> ({validateTarget?.paymentMethod}) for <strong>{validateTarget?.invoiceNo}</strong>.
          </Typography>
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>Validation Status</InputLabel>
            <Select
              value={validateForm.validationStatus}
              label="Validation Status"
              onChange={(e) => setValidateForm({ ...validateForm, validationStatus: e.target.value })}
            >
              <MenuItem value="Verified">Verified & Cleared</MenuItem>
              <MenuItem value="Rejected">Rejected (Discrepancy)</MenuItem>
              <MenuItem value="Pending Verification">Pending Verification</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            size="small"
            multiline
            rows={2}
            label="Accounts Remarks"
            placeholder="Bank statement matched / UTR verified..."
            value={validateForm.remarks}
            onChange={(e) => setValidateForm({ ...validateForm, remarks: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setValidateTarget(null)}>Cancel</Button>
          <Button variant="contained" disabled={validating} onClick={handleConfirmValidate}>
            {validating ? 'Updating...' : 'Save Validation'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Print Invoice Dialog */}
      <Dialog open={!!printInvoice} onClose={() => setPrintInvoice(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} className="no-print">
          <Typography variant="h6" fontWeight={800}>Invoice {printInvoice?.invoiceNo}</Typography>
          <Button variant="contained" startIcon={<Print />} onClick={() => window.print()}>Print</Button>
        </DialogTitle>
        <DialogContent dividers>
          {printInvoice && (
            <Box sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="h5" fontWeight={800}>{printInvoice.invoiceNo}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Date: {printInvoice.invoiceDate ? new Date(printInvoice.invoiceDate).toLocaleDateString() : ''}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="subtitle1" fontWeight={800}>{printInvoice.customerName}</Typography>
                  <Typography variant="body2" color="text.secondary">{printInvoice.customerMobile}</Typography>
                  {printInvoice.customerGstin && <Typography variant="caption">GSTIN: {printInvoice.customerGstin}</Typography>}
                </Box>
              </Box>
              <Divider sx={{ my: 2 }} />
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Item</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell align="right">Rate (₹)</TableCell>
                    <TableCell align="right">GST %</TableCell>
                    <TableCell align="right">Total (₹)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(printInvoice.items || []).map((it, i) => (
                    <TableRow key={i}>
                      <TableCell>{it.itemName}</TableCell>
                      <TableCell align="right">{it.quantity}</TableCell>
                      <TableCell align="right">₹{Number(it.unitPrice || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell align="right">{it.gstRate}%</TableCell>
                      <TableCell align="right">₹{Number(it.totalAmount || 0).toLocaleString('en-IN')}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Box sx={{ mt: 3, textAlign: 'right' }}>
                <Typography variant="body1">Grand Total: <strong>₹{Number(printInvoice.grandTotal || 0).toLocaleString('en-IN')}</strong></Typography>
                <Typography variant="body2" color="success.main">Paid: ₹{Number(printInvoice.paidAmount || 0).toLocaleString('en-IN')}</Typography>
                <Typography variant="body2" color="error.main">Balance: ₹{Number(printInvoice.balanceAmount || 0).toLocaleString('en-IN')}</Typography>
              </Box>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Card, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, TextField, MenuItem, Select, FormControl,
  InputLabel, Divider, CircularProgress, Stack, Alert, Checkbox,
  FormControlLabel, Grid, alpha
} from '@mui/material';
import {
  Print, CheckCircle, Payment, VerifiedUser, ReceiptLong, AccountBalanceWallet
} from '@mui/icons-material';
import toast, { Toaster } from 'react-hot-toast';
import { billingService } from '../../services/billingServices';

export default function PublicInvoicePaymentPage() {
  const { publicToken } = useParams();
  const [loading, setLoading] = useState(true);
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    amount: '',
    paymentMode: 'UPI',
    transactionNumber: '',
    useCreditLimit: false,
    clientApprovedCredit: false,
    remarks: ''
  });

  const loadInvoice = async () => {
    setLoading(true);
    try {
      const res = await billingService.getPublicInvoice(publicToken);
      const data = res.data?.data || null;
      setInvoice(data);
      if (data?.balanceAmount > 0) {
        setForm(prev => ({ ...prev, amount: String(data.balanceAmount) }));
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Invoice link not found or expired.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoice();
  }, [publicToken]);

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    const amt = parseFloat(form.amount);
    if (!amt || amt <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    const useCredit = form.useCreditLimit || form.paymentMode === 'Credit Limit';
    if (useCredit && !form.clientApprovedCredit) {
      toast.error('Please check the approval box to pay from your Credit Limit');
      return;
    }
    if (!useCredit && form.paymentMode !== 'Cash' && !form.transactionNumber.trim()) {
      toast.error('Please enter the Transaction / UTR / Reference number');
      return;
    }

    setSubmitting(true);
    try {
      await billingService.submitPublicInvoicePayment(publicToken, {
        amount: amt,
        paymentMode: useCredit ? 'Credit Limit' : form.paymentMode,
        transactionNumber: form.transactionNumber.trim(),
        useCreditLimit: useCredit,
        clientApprovedCredit: form.clientApprovedCredit,
        remarks: form.remarks.trim()
      });
      toast.success('Payment details submitted! Billing/Accounts team will verify shortly.');
      setForm(prev => ({ ...prev, transactionNumber: '', remarks: '' }));
      loadInvoice();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit payment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !invoice) {
    return (
      <Box sx={{ maxWidth: 600, mx: 'auto', p: 4, textAlign: 'center' }}>
        <Alert severity="error">{error || 'Invoice not found'}</Alert>
      </Box>
    );
  }

  const availableCredit = Math.max(0, Number(invoice.customerCreditLimit || 100000) - Number(invoice.customerCreditUsed || 0));

  return (
    <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', py: 4, px: { xs: 2, md: 4 } }}>
      <Toaster position="top-right" />
      <Box sx={{ maxWidth: 960, mx: 'auto' }}>
        {/* Header Bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }} className="no-print">
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ReceiptLong color="primary" sx={{ fontSize: 32 }} />
            <Box>
              <Typography variant="h5" fontWeight={800}>Invoice {invoice.invoiceNo}</Typography>
              <Typography variant="caption" color="text.secondary">
                {invoice.dealName ? `Deal: ${invoice.dealName} • ` : ''}Issued {new Date(invoice.invoiceDate).toLocaleDateString()}
              </Typography>
            </Box>
          </Box>
          <Button variant="outlined" startIcon={<Print />} onClick={() => window.print()}>
            Print Invoice
          </Button>
        </Box>

        {/* Printable Invoice Card */}
        <Card sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 2, mb: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={800}>BILLED TO</Typography>
              <Typography variant="h6" fontWeight={800}>{invoice.customerName}</Typography>
              {invoice.customerMobile && <Typography variant="body2" color="text.secondary">Mobile: {invoice.customerMobile}</Typography>}
              {invoice.customerGstin && <Typography variant="body2" color="text.secondary">GSTIN: {invoice.customerGstin}</Typography>}
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }} sx={{ textAlign: { sm: 'right' } }}>
              <Stack direction="row" spacing={1} justifyContent={{ sm: 'flex-end' }} sx={{ mb: 1 }}>
                <Chip
                  label={`Payment: ${invoice.paymentStatus}`}
                  color={invoice.paymentStatus === 'Paid' ? 'success' : invoice.paymentStatus === 'Partial' ? 'warning' : 'error'}
                  sx={{ fontWeight: 800 }}
                />
                <Chip
                  icon={<VerifiedUser fontSize="small" />}
                  label={`Accounts: ${invoice.validationStatus || 'Pending Verification'}`}
                  variant="outlined"
                  color={invoice.validationStatus === 'Verified' ? 'success' : invoice.validationStatus === 'Rejected' ? 'error' : 'warning'}
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Due Date: {invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : 'On Receipt'}
              </Typography>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Item Description</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Qty</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Rate (₹)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>GST %</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Amount (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(invoice.items || []).map((it, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{it.itemName}</Typography>
                      {it.sku && <Typography variant="caption" color="text.secondary">SKU: {it.sku}</Typography>}
                    </TableCell>
                    <TableCell align="right">{it.quantity}</TableCell>
                    <TableCell align="right">₹{Number(it.unitPrice || 0).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right">{it.gstRate}%</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>₹{Number(it.totalAmount || 0).toLocaleString('en-IN')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Box sx={{ minWidth: 260 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                <Typography variant="body2" color="text.secondary">Grand Total</Typography>
                <Typography variant="body1" fontWeight={800}>₹{Number(invoice.grandTotal || 0).toLocaleString('en-IN')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                <Typography variant="body2" color="success.main">Amount Paid</Typography>
                <Typography variant="body1" fontWeight={800} color="success.main">₹{Number(invoice.paidAmount || 0).toLocaleString('en-IN')}</Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="subtitle1" fontWeight={800}>Balance Due</Typography>
                <Typography variant="h6" fontWeight={900} color={Number(invoice.balanceAmount) > 0 ? 'error.main' : 'success.main'}>
                  ₹{Number(invoice.balanceAmount || 0).toLocaleString('en-IN')}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Card>

        {/* Client Payment Submission Card */}
        {invoice.status === 'Cancelled' ? (
          <Alert severity="error" sx={{ mb: 3, fontWeight: 700 }}>
            This invoice has been cancelled and can no longer accept payments.
          </Alert>
        ) : Number(invoice.balanceAmount) > 0 ? (
          <Card sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 2, mb: 3 }} className="no-print">
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
              <Typography variant="h6" fontWeight={800}>
                Update Payment & Transaction Details
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant={Number(form.amount) >= Number(invoice.balanceAmount) - 0.01 ? 'contained' : 'outlined'}
                  color="success"
                  onClick={() => setForm(prev => ({ ...prev, amount: String(invoice.balanceAmount) }))}
                >
                  Pay Full (₹{Number(invoice.balanceAmount).toLocaleString('en-IN')})
                </Button>
                <Button
                  size="small"
                  variant={Number(form.amount) > 0 && Number(form.amount) < Number(invoice.balanceAmount) - 0.01 ? 'contained' : 'outlined'}
                  color="primary"
                  onClick={() => setForm(prev => ({ ...prev, amount: String(Math.round((Number(invoice.balanceAmount) / 2) * 100) / 100) }))}
                >
                  Pay Partial (50%)
                </Button>
              </Stack>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
              Choose full or partial payment, select your payment mode (Cash, UPI, NetBanking, Card, Cheque, or Credit Limit), and enter your transaction reference number.
            </Typography>

            <Box component="form" onSubmit={handleSubmitPayment}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Payment Mode</InputLabel>
                    <Select
                      value={form.paymentMode}
                      label="Payment Mode"
                      onChange={(e) => setForm({ ...form, paymentMode: e.target.value, useCreditLimit: e.target.value === 'Credit Limit' })}
                    >
                      <MenuItem value="Cash">Cash</MenuItem>
                      <MenuItem value="UPI">UPI / QR</MenuItem>
                      <MenuItem value="NetBanking">NetBanking</MenuItem>
                      <MenuItem value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</MenuItem>
                      <MenuItem value="Card">Credit / Debit Card</MenuItem>
                      <MenuItem value="Cheque">Cheque / DD</MenuItem>
                      <MenuItem value="Credit Limit">Pay via Approved Credit Limit</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Amount Paid (₹)"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label={form.paymentMode === 'Cash' ? 'Receipt / Reference No. (Optional)' : 'Transaction / UTR Number'}
                    placeholder={form.paymentMode === 'Cash' ? 'Optional for Cash' : 'e.g. UTR-123456789'}
                    value={form.transactionNumber}
                    onChange={(e) => setForm({ ...form, transactionNumber: e.target.value })}
                  />
                </Grid>
                {(form.useCreditLimit || form.paymentMode === 'Credit Limit') && (
                  <Grid size={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={form.clientApprovedCredit}
                          onChange={(e) => setForm({ ...form, clientApprovedCredit: e.target.checked })}
                        />
                      }
                      label={`I approve deducting ₹${Number(form.amount || 0).toLocaleString('en-IN')} from our company Credit Limit (Available: ₹${availableCredit.toLocaleString('en-IN')})`}
                    />
                  </Grid>
                )}
                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Payment Notes (Optional)"
                    value={form.remarks}
                    onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  />
                </Grid>
                <Grid size={12}>
                  <Button
                    type="submit"
                    variant="contained"
                    color="success"
                    size="large"
                    disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <Payment />}
                    sx={{ fontWeight: 800 }}
                  >
                    {submitting ? 'Submitting...' : 'Submit Payment Update'}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Card>
        ) : (
          <Alert severity="success" icon={<CheckCircle />} sx={{ mb: 3, fontWeight: 700 }}>
            This invoice has been fully paid! Accounts Verification Status: <strong>{invoice.validationStatus}</strong>.
          </Alert>
        )}

        {/* Payment History */}
        {(invoice.payments || []).length > 0 && (
          <Card sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={800} gutterBottom>
              Payment Submissions & Verification Log
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Mode</TableCell>
                  <TableCell>Transaction #</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell>Accounts Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoice.payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{new Date(p.createdAt).toLocaleString()}</TableCell>
                    <TableCell>{p.paymentMode}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{p.transactionNumber || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>₹{Number(p.amount).toLocaleString('en-IN')}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={p.validationStatus}
                        color={p.validationStatus === 'Verified' ? 'success' : p.validationStatus === 'Rejected' ? 'error' : 'warning'}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </Box>
    </Box>
  );
}

import React, { useState } from 'react';
import {
  Box, Typography, Paper, Button, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  InputAdornment, alpha, useTheme
} from '@mui/material';
import { Add, VerifiedUser, SwapHoriz, Undo } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { crmService } from '../../services/crmServices';

const ADVANCE_MODES = ['Bank Transfer', 'UPI', 'Cheque', 'Cash', 'NEFT', 'RTGS', 'IMPS', 'Other'];

export default function DealFinancialSummaryPanel({
  companyId,
  deal,
  financialSummary,
  linkedQuotes = [],
  linkedInvoices = [],
  mode = 'summary', // 'summary' | 'payments'
  onRefresh
}) {
  const theme = useTheme();
  const fs = financialSummary || {};
  const advances = fs.advancePayments || [];
  const adjustments = fs.adjustments || [];
  const invoicePayments = fs.invoicePayments || [];

  // Record Advance Dialog
  const [advOpen, setAdvOpen] = useState(false);
  const [savingAdv, setSavingAdv] = useState(false);
  const [advForm, setAdvForm] = useState({
    expectedAmount: '',
    advanceAmount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: 'Bank Transfer',
    transactionReference: '',
    bankDetails: '',
    remarks: ''
  });

  // Adjust Advance Dialog
  const [adjTarget, setAdjTarget] = useState(null);
  const [adjForm, setAdjForm] = useState({ invoiceId: '', adjustedAmount: '', remarks: '' });
  const [savingAdj, setSavingAdj] = useState(false);

  // Reverse / Refund Payment Dialog
  const [revTarget, setRevTarget] = useState(null);
  const [revForm, setRevForm] = useState({ actionType: 'Reversal', reason: '' });
  const [savingRev, setSavingRev] = useState(false);

  const handleRecordAdvance = async () => {
    if (!advForm.advanceAmount || Number(advForm.advanceAmount) <= 0) {
      toast.error('Enter a valid advance amount');
      return;
    }
    setSavingAdv(true);
    try {
      const acceptedQ = linkedQuotes.find(q => q.status === 'Accepted');
      await crmService.recordAdvancePayment(companyId, deal.id, {
        customerId: deal.customerId,
        quotationId: acceptedQ?.id || null,
        paymentDate: advForm.paymentDate,
        expectedAmount: advForm.expectedAmount ? Number(advForm.expectedAmount) : Number(advForm.advanceAmount),
        advanceAmount: Number(advForm.advanceAmount),
        paymentMode: advForm.paymentMode,
        transactionReference: advForm.transactionReference || null,
        bankDetails: advForm.bankDetails || null,
        remarks: advForm.remarks || null
      });
      toast.success('Advance payment recorded (Pending verification)');
      setAdvOpen(false);
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record advance payment');
    } finally {
      setSavingAdv(false);
    }
  };

  const handleVerifyAdvance = async (advId, status) => {
    try {
      await crmService.verifyAdvancePayment(companyId, advId, { status, remarks: `Marked ${status} by Finance` });
      toast.success(`Advance payment marked ${status}`);
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Verification failed');
    }
  };

  const handleAdjustAdvance = async () => {
    if (!adjForm.invoiceId || !adjForm.adjustedAmount || Number(adjForm.adjustedAmount) <= 0) {
      toast.error('Select an invoice and enter valid adjustment amount');
      return;
    }
    setSavingAdj(true);
    try {
      await crmService.adjustAdvance(companyId, adjTarget.id, {
        invoiceId: Number(adjForm.invoiceId),
        adjustedAmount: Number(adjForm.adjustedAmount),
        remarks: adjForm.remarks || 'Advance adjusted against invoice'
      });
      toast.success('Advance adjusted against invoice');
      setAdjTarget(null);
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Advance adjustment failed');
    } finally {
      setSavingAdj(false);
    }
  };

  const handleReversePayment = async () => {
    if (!revForm.reason.trim()) {
      toast.error('Reason is required for payment reversal / refund');
      return;
    }
    setSavingRev(true);
    try {
      await crmService.reversePayment(companyId, deal.id, revTarget.id, revForm);
      toast.success(`Payment ${revForm.actionType} processed`);
      setRevTarget(null);
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reversal failed');
    } finally {
      setSavingRev(false);
    }
  };

  if (mode === 'summary') {
    const metrics = [
      { label: 'Expected Deal Value', value: fs.expectedDealValue ?? deal?.dealValue ?? 0 },
      { label: 'Accepted Quotation Value', value: fs.acceptedQuotationValue ?? 0 },
      { label: 'Total Invoiced Amount', value: fs.totalInvoicedAmount ?? 0 },
      { label: 'Advance Expected', value: fs.advanceExpected ?? 0 },
      { label: 'Advance Received (Verified/Received)', value: fs.advanceReceived ?? 0 },
      { label: 'Advance Adjusted Against Invoices', value: fs.advanceAdjusted ?? 0 },
      { label: 'Total Payments Received', value: fs.totalPaymentsReceived ?? 0 },
      { label: 'Total Outstanding Balance', value: fs.totalOutstanding ?? 0, highlight: true }
    ];

    return (
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1.5 }}>
          <Typography variant="h6" fontWeight={800}>Deal Financial Summary</Typography>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Chip
              label={`Commercial: ${deal?.status === 'Won' ? 'Closed Won' : deal?.status || 'Open'}`}
              color={deal?.status === 'Won' ? 'success' : 'info'}
              sx={{ fontWeight: 800 }}
            />
            <Chip
              label={`Financial: ${fs.paymentSettlementStatus || 'Pending'}`}
              color={fs.paymentSettlementStatus === 'Fully Settled' ? 'success' : 'warning'}
              variant="outlined"
              sx={{ fontWeight: 800 }}
            />
          </Box>
        </Box>

        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 800 }}>Financial Metric</TableCell>
                <TableCell align="right" sx={{ fontWeight: 800 }}>Amount (₹)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {metrics.map(m => (
                <TableRow key={m.label} hover>
                  <TableCell sx={{ fontWeight: m.highlight ? 800 : 500 }}>{m.label}</TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      fontWeight: 800,
                      color: m.highlight
                        ? (Number(m.value) > 0 ? 'error.main' : 'success.main')
                        : 'text.primary'
                    }}
                  >
                    ₹{Number(m.value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Advance Payments Section */}
      <Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Typography variant="subtitle1" fontWeight={800}>
            Advance Payments & Adjustments ({advances.length})
          </Typography>
          <Button size="small" variant="contained" startIcon={<Add />} onClick={() => setAdvOpen(true)} sx={{ borderRadius: 999 }}>
            Record Advance Payment
          </Button>
        </Box>

        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Mode / Ref</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Advance (₹)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Adjusted (₹)</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Available (₹)</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {advances.length === 0 ? (
                <TableRow><TableCell colSpan={8} align="center">No advance payments recorded yet.</TableCell></TableRow>
              ) : advances.map(a => {
                const avail = Number(a.advanceAmount || 0) - Number(a.adjustedAmount || 0);
                return (
                  <TableRow key={a.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{a.receiptNumber}</TableCell>
                    <TableCell>{new Date(a.paymentDate).toLocaleDateString()}</TableCell>
                    <TableCell>{a.paymentMode} {a.transactionReference ? `(${a.transactionReference})` : ''}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>₹{Number(a.advanceAmount).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right">₹{Number(a.adjustedAmount).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: avail > 0 ? 'primary.main' : 'text.secondary' }}>
                      ₹{avail.toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={a.status}
                        color={a.status === 'Verified' || a.status === 'Adjusted' ? 'success' : a.status === 'Rejected' ? 'error' : 'warning'}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                        {a.status === 'Pending' && (
                          <Button size="small" color="success" startIcon={<VerifiedUser />} onClick={() => handleVerifyAdvance(a.id, 'Verified')}>
                            Verify
                          </Button>
                        )}
                        {(a.status === 'Verified' || a.status === 'Adjusted') && avail > 0 && linkedInvoices.length > 0 && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<SwapHoriz />}
                            onClick={() => {
                              setAdjTarget(a);
                              const openInv = linkedInvoices.find(i => Number(i.balanceAmount ?? i.grandTotal) > 0);
                              setAdjForm({
                                invoiceId: openInv?.id || linkedInvoices[0]?.id || '',
                                adjustedAmount: String(avail),
                                remarks: ''
                              });
                            }}
                          >
                            Adjust
                          </Button>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Invoice Payments & Reversals Section */}
      <Box>
        <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
          Invoice Payments & Adjustments ({invoicePayments.length + adjustments.length})
        </Typography>
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type / Mode</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Reference</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Amount (₹)</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Verification</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {invoicePayments.length === 0 && adjustments.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center">No invoice payments or adjustments recorded.</TableCell></TableRow>
              ) : (
                <>
                  {adjustments.map(adj => (
                    <TableRow key={`adj-${adj.id}`} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{adj.invoiceNo}</TableCell>
                      <TableCell>Advance Adjustment</TableCell>
                      <TableCell>{adj.receiptNumber}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: 'info.main' }}>
                        ₹{Number(adj.adjustedAmount).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell><Chip label="Verified" size="small" color="success" /></TableCell>
                      <TableCell align="right">—</TableCell>
                    </TableRow>
                  ))}
                  {invoicePayments.map(p => (
                    <TableRow key={`pay-${p.id}`} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{p.invoiceNo}</TableCell>
                      <TableCell>{p.paymentType || 'Payment'} ({p.paymentMode})</TableCell>
                      <TableCell>{p.transactionNumber || p.receiptNumber || '—'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: Number(p.amount) < 0 ? 'error.main' : 'success.main' }}>
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell>
                        <Chip label={p.validationStatus} size="small" color={p.validationStatus === 'Verified' ? 'success' : 'warning'} />
                      </TableCell>
                      <TableCell align="right">
                        {Number(p.amount) > 0 && (
                          <Button
                            size="small"
                            color="error"
                            startIcon={<Undo />}
                            onClick={() => {
                              setRevTarget(p);
                              setRevForm({ actionType: 'Reversal', reason: '' });
                            }}
                          >
                            Reverse / Refund
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Record Advance Payment Dialog */}
      <Dialog open={advOpen} onClose={() => setAdvOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Record Advance Payment</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField
              label="Advance Amount (₹) *"
              type="number"
              size="small"
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              value={advForm.advanceAmount}
              onChange={e => setAdvForm(p => ({ ...p, advanceAmount: e.target.value }))}
            />
            <TextField
              label="Expected Advance (₹)"
              type="number"
              size="small"
              InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
              value={advForm.expectedAmount}
              onChange={e => setAdvForm(p => ({ ...p, expectedAmount: e.target.value }))}
            />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField
              label="Payment Date"
              type="date"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={advForm.paymentDate}
              onChange={e => setAdvForm(p => ({ ...p, paymentDate: e.target.value }))}
            />
            <FormControl fullWidth size="small">
              <InputLabel>Payment Mode</InputLabel>
              <Select value={advForm.paymentMode} label="Payment Mode" onChange={e => setAdvForm(p => ({ ...p, paymentMode: e.target.value }))}>
                {ADVANCE_MODES.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <TextField label="Transaction Reference / UTR *" size="small" fullWidth value={advForm.transactionReference} onChange={e => setAdvForm(p => ({ ...p, transactionReference: e.target.value }))} />
          <TextField label="Bank Details" size="small" fullWidth value={advForm.bankDetails} onChange={e => setAdvForm(p => ({ ...p, bankDetails: e.target.value }))} />
          <TextField label="Remarks" size="small" multiline rows={2} fullWidth value={advForm.remarks} onChange={e => setAdvForm(p => ({ ...p, remarks: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAdvOpen(false)} disabled={savingAdv}>Cancel</Button>
          <Button variant="contained" onClick={handleRecordAdvance} disabled={savingAdv}>
            {savingAdv ? 'Saving...' : 'Record Advance'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Adjust Advance Against Invoice Dialog */}
      <Dialog open={Boolean(adjTarget)} onClose={() => setAdjTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Adjust Advance ({adjTarget?.receiptNumber}) Against Invoice</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Target Invoice</InputLabel>
            <Select value={adjForm.invoiceId} label="Target Invoice" onChange={e => setAdjForm(p => ({ ...p, invoiceId: e.target.value }))}>
              {linkedInvoices.filter(i => i.status !== 'Cancelled' && i.invoiceType !== 'Proforma Invoice').map(inv => (
                <MenuItem key={inv.id} value={inv.id}>
                  {inv.invoiceNo} — Balance: ₹{Number(inv.balanceAmount ?? inv.grandTotal).toLocaleString('en-IN')}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Amount to Adjust (₹) *"
            type="number"
            size="small"
            value={adjForm.adjustedAmount}
            onChange={e => setAdjForm(p => ({ ...p, adjustedAmount: e.target.value }))}
          />
          <TextField label="Remarks" size="small" fullWidth value={adjForm.remarks} onChange={e => setAdjForm(p => ({ ...p, remarks: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAdjTarget(null)} disabled={savingAdj}>Cancel</Button>
          <Button variant="contained" onClick={handleAdjustAdvance} disabled={savingAdj}>
            {savingAdj ? 'Adjusting...' : 'Confirm Adjustment'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reverse / Refund Dialog */}
      <Dialog open={Boolean(revTarget)} onClose={() => setRevTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Authorized Payment Reversal / Refund</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Action Type</InputLabel>
            <Select value={revForm.actionType} label="Action Type" onChange={e => setRevForm(p => ({ ...p, actionType: e.target.value }))}>
              <MenuItem value="Reversal">Reversal (Entry Correction / Bounce)</MenuItem>
              <MenuItem value="Refund">Customer Refund</MenuItem>
            </Select>
          </FormControl>
          <TextField label="Authorization Reason *" size="small" multiline rows={2} fullWidth value={revForm.reason} onChange={e => setRevForm(p => ({ ...p, reason: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRevTarget(null)} disabled={savingRev}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReversePayment} disabled={savingRev}>
            {savingRev ? 'Processing...' : 'Confirm Reversal / Refund'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

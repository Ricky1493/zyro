import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Tabs, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Stack, Chip, TextField,
  InputAdornment, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Grid, CircularProgress, Tooltip, Autocomplete, MenuItem, Select,
  FormControl, InputLabel, Divider, Alert
} from '@mui/material';
import {
  Add, Refresh, AccountBalance, Close, Delete, Visibility, CheckCircle,
  Warning, MenuBook, Assessment, Receipt
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';

export default function BillingAccountingPage() {
  const { user } = useSelector(s => s.caAuth || {});
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  const [tab, setTab] = useState(0); // 0: Chart of Accounts, 1: Journal Vouchers, 2: Day Book, 3: Trial Balance
  const [loading, setLoading] = useState(false);

  // Tab 0: Chart of Accounts
  const [chartOfAccounts, setChartOfAccounts] = useState([]);

  // Tab 1: Vouchers
  const [vouchers, setVouchers] = useState([]);
  const [viewVoucher, setViewVoucher] = useState(null);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);

  // Tab 3: Trial Balance
  const [trialBalanceRows, setTrialBalanceRows] = useState([]);

  // New Journal Voucher Modal
  const [newJvModalOpen, setNewJvModalOpen] = useState(false);
  const [submittingJv, setSubmittingJv] = useState(false);
  const [jvDate, setJvDate] = useState(new Date().toISOString().split('T')[0]);
  const [jvNarration, setJvNarration] = useState('');
  const [jvEntries, setJvEntries] = useState([
    { accountId: 0, debitAmount: 0, creditAmount: 0, entryNarration: '' },
    { accountId: 0, debitAmount: 0, creditAmount: 0, entryNarration: '' }
  ]);

  useEffect(() => {
    loadTabContent();
  }, [companyId, tab]);

  const loadTabContent = async () => {
    try {
      setLoading(true);
      if (tab === 0) {
        const res = await billingService.getChartOfAccounts(companyId);
        setChartOfAccounts(res.data?.data || []);
      } else if (tab === 1 || tab === 2) {
        const res = await billingService.getVouchers(companyId, {
          voucherType: tab === 2 ? '' : '',
          page: 1,
          pageSize: 50
        });
        setVouchers(res.data?.data?.items || []);
      } else if (tab === 3) {
        const res = await billingService.getTrialBalance(companyId);
        setTrialBalanceRows(res.data?.data || []);
      }
    } catch (err) {
      toast.error('Failed to load accounting data');
    } finally {
      setLoading(false);
    }
  };

  // Open New JV Modal
  const handleOpenNewJv = async () => {
    if (chartOfAccounts.length === 0) {
      const res = await billingService.getChartOfAccounts(companyId);
      setChartOfAccounts(res.data?.data || []);
    }
    setJvDate(new Date().toISOString().split('T')[0]);
    setJvNarration('');
    setJvEntries([
      { accountId: 0, debitAmount: 0, creditAmount: 0, entryNarration: '' },
      { accountId: 0, debitAmount: 0, creditAmount: 0, entryNarration: '' }
    ]);
    setNewJvModalOpen(true);
  };

  const updateJvEntry = (index, field, value) => {
    setJvEntries(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const addJvRow = () => {
    setJvEntries(prev => [
      ...prev,
      { accountId: 0, debitAmount: 0, creditAmount: 0, entryNarration: '' }
    ]);
  };

  const removeJvRow = (index) => {
    if (jvEntries.length <= 2) return;
    setJvEntries(prev => prev.filter((_, i) => i !== index));
  };

  // Double-entry validation
  const totalDebit = jvEntries.reduce((sum, e) => sum + (parseFloat(e.debitAmount) || 0), 0);
  const totalCredit = jvEntries.reduce((sum, e) => sum + (parseFloat(e.creditAmount) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  // Post Journal Voucher
  const handleSaveJv = async () => {
    if (!isBalanced) {
      toast.error(`Double-entry imbalanced! Debit: ₹${totalDebit} ≠ Credit: ₹${totalCredit}`);
      return;
    }
    const invalidAccounts = jvEntries.some(e => !e.accountId || e.accountId === 0);
    if (invalidAccounts) {
      toast.error('Select an account for each journal entry line');
      return;
    }

    try {
      setSubmittingJv(true);
      const payload = {
        voucherDate: jvDate,
        narration: jvNarration || 'Manual Journal Voucher',
        entries: jvEntries.map(e => ({
          accountId: e.accountId,
          debitAmount: parseFloat(e.debitAmount) || 0,
          creditAmount: parseFloat(e.creditAmount) || 0,
          entryNarration: e.entryNarration || jvNarration
        }))
      };

      const res = await billingService.createJournalVoucher(companyId, payload);
      toast.success(`Journal Voucher posted! #${res.data?.data?.voucherNo || ''}`);
      setNewJvModalOpen(false);
      setTab(1); // Switch to Vouchers tab
      loadTabContent();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post voucher');
    } finally {
      setSubmittingJv(false);
    }
  };

  // View Voucher Details
  const handleViewVoucher = async (vId) => {
    try {
      const res = await billingService.getVoucherById(companyId, vId);
      setViewVoucher(res.data?.data);
      setVoucherModalOpen(true);
    } catch (err) {
      toast.error('Failed to load voucher details');
    }
  };

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="Double-Entry Accounting & Books"
        subtitle="Chart of accounts, general ledger, cash/bank books, journal vouchers, and financial statements"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadTabContent}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleOpenNewJv}
              sx={{ fontWeight: 700 }}
            >
              New Journal Voucher
            </Button>
          </Stack>
        }
      />

      {/* Tabs */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          textColor="primary"
          indicatorColor="primary"
        >
          <Tab icon={<AccountBalance />} iconPosition="start" label="Chart of Accounts" sx={{ fontWeight: 700 }} />
          <Tab icon={<Receipt />} iconPosition="start" label="Journal Vouchers" sx={{ fontWeight: 700 }} />
          <Tab icon={<MenuBook />} iconPosition="start" label="Day Book" sx={{ fontWeight: 700 }} />
          <Tab icon={<Assessment />} iconPosition="start" label="Trial Balance" sx={{ fontWeight: 700 }} />
        </Tabs>
      </Card>

      {/* ── TAB 0: CHART OF ACCOUNTS ──────────────────────────────────────── */}
      {tab === 0 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell>Account Code</TableCell>
                  <TableCell>Account Title</TableCell>
                  <TableCell>Group</TableCell>
                  <TableCell>Classification</TableCell>
                  <TableCell align="right">Debit Balance (₹)</TableCell>
                  <TableCell align="right">Credit Balance (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} />
                    </TableCell>
                  </TableRow>
                ) : chartOfAccounts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                      No accounts found. Standard accounts are seeded automatically on first transaction.
                    </TableCell>
                  </TableRow>
                ) : (
                  chartOfAccounts.map(acc => (
                    <TableRow key={acc.id} hover>
                      <TableCell>
                        <Chip label={acc.accountCode} size="small" sx={{ fontWeight: 700, height: 22 }} />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{acc.accountName}</TableCell>
                      <TableCell>{acc.groupName || '-'}</TableCell>
                      <TableCell>
                        <Chip
                          label={acc.classification || acc.accountType}
                          size="small"
                          color={
                            acc.classification === 'Asset' ? 'info' :
                            acc.classification === 'Liability' ? 'warning' :
                            acc.classification === 'Revenue' ? 'success' : 'default'
                          }
                          sx={{ height: 22, fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        {acc.currentDebit > 0 ? `₹${acc.currentDebit.toLocaleString('en-IN')}` : '-'}
                      </TableCell>
                      <TableCell align="right">
                        {acc.currentCredit > 0 ? `₹${acc.currentCredit.toLocaleString('en-IN')}` : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* ── TAB 1 & 2: VOUCHERS & DAY BOOK ─────────────────────────────────── */}
      {(tab === 1 || tab === 2) && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell>Voucher #</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Narration</TableCell>
                  <TableCell align="right">Amount (₹)</TableCell>
                  <TableCell align="center">Entries</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell align="center">View</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} />
                    </TableCell>
                  </TableRow>
                ) : vouchers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                      No posted vouchers found in books.
                    </TableCell>
                  </TableRow>
                ) : (
                  vouchers.map(v => (
                    <TableRow key={v.id} hover>
                      <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>
                        {v.voucherNo}
                      </TableCell>
                      <TableCell>{new Date(v.voucherDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Chip label={v.voucherType} size="small" sx={{ height: 22, fontWeight: 600 }} />
                      </TableCell>
                      <TableCell>{v.narration || '-'}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        ₹{v.totalAmount?.toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell align="center">{v.entriesCount || 2} lines</TableCell>
                      <TableCell align="center">
                        <Chip label="Posted" size="small" color="success" sx={{ height: 22, fontWeight: 700 }} />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" color="primary" onClick={() => handleViewVoucher(v.id)}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* ── TAB 3: TRIAL BALANCE ──────────────────────────────────────────── */}
      {tab === 3 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell>Ledger Account</TableCell>
                  <TableCell>Group</TableCell>
                  <TableCell>Classification</TableCell>
                  <TableCell align="right">Debit (₹)</TableCell>
                  <TableCell align="right">Credit (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} />
                    </TableCell>
                  </TableRow>
                ) : trialBalanceRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                      Trial balance is balanced (₹0.00).
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {trialBalanceRows.map(row => (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{row.accountCode}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{row.accountName}</TableCell>
                        <TableCell>{row.groupName || '-'}</TableCell>
                        <TableCell>{row.classification || row.accountType}</TableCell>
                        <TableCell align="right">
                          {row.netDebit > 0 ? `₹${row.netDebit.toLocaleString('en-IN')}` : '-'}
                        </TableCell>
                        <TableCell align="right">
                          {row.netCredit > 0 ? `₹${row.netCredit.toLocaleString('en-IN')}` : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Bottom Line Total Verification */}
                    <TableRow sx={{ bgcolor: '#f1f5f9', '& td': { fontWeight: 900 } }}>
                      <TableCell colSpan={4} align="right">
                        TOTAL TRIAL BALANCE:
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'primary.main', fontSize: '1rem' }}>
                        ₹{trialBalanceRows.reduce((s, r) => s + (parseFloat(r.netDebit) || 0), 0).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'primary.main', fontSize: '1rem' }}>
                        ₹{trialBalanceRows.reduce((s, r) => s + (parseFloat(r.netCredit) || 0), 0).toLocaleString('en-IN')}
                      </TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* ── NEW JOURNAL VOUCHER MODAL WITH DOUBLE-ENTRY CHECKER ────────────── */}
      <Dialog
        open={newJvModalOpen}
        onClose={() => setNewJvModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Post Double-Entry Journal Voucher (JV)</span>
          <IconButton onClick={() => setNewJvModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2.5 }}>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Voucher Date"
                value={jvDate}
                onChange={(e) => setJvDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField
                fullWidth
                size="small"
                label="Narration / Description *"
                placeholder="e.g. Monthly office rent payment via bank transfer"
                value={jvNarration}
                onChange={(e) => setJvNarration(e.target.value)}
              />
            </Grid>
          </Grid>

          <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
            ACCOUNTING ENTRIES (Debit must equal Credit)
          </Typography>

          <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, mb: 2 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell width="40%">Account Title *</TableCell>
                  <TableCell width="25%">Line Narration</TableCell>
                  <TableCell align="right" width="15%">Debit (₹)</TableCell>
                  <TableCell align="right" width="15%">Credit (₹)</TableCell>
                  <TableCell width="5%"></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {jvEntries.map((entry, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <Autocomplete
                        size="small"
                        options={chartOfAccounts}
                        getOptionLabel={(a) => `${a.accountCode} - ${a.accountName} (${a.classification || a.accountType})`}
                        value={chartOfAccounts.find(a => a.id === entry.accountId) || null}
                        onChange={(_, val) => updateJvEntry(idx, 'accountId', val?.id || 0)}
                        renderInput={(params) => <TextField {...params} placeholder="Select ledger account..." />}
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        size="small"
                        placeholder="Narration"
                        value={entry.entryNarration}
                        onChange={(e) => updateJvEntry(idx, 'entryNarration', e.target.value)}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={entry.debitAmount || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          updateJvEntry(idx, 'debitAmount', val);
                          if (val > 0) updateJvEntry(idx, 'creditAmount', 0);
                        }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <TextField
                        size="small"
                        type="number"
                        value={entry.creditAmount || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          updateJvEntry(idx, 'creditAmount', val);
                          if (val > 0) updateJvEntry(idx, 'debitAmount', 0);
                        }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" color="error" onClick={() => removeJvRow(idx)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Bottom line: Sums & validation status */}
                <TableRow sx={{ bgcolor: '#f8fafc', '& td': { fontWeight: 800 } }}>
                  <TableCell colSpan={2} align="right">TOTALS:</TableCell>
                  <TableCell align="right">₹{totalDebit.toFixed(2)}</TableCell>
                  <TableCell align="right">₹{totalCredit.toFixed(2)}</TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>

          <Button startIcon={<Add />} onClick={addJvRow} sx={{ mb: 2 }}>
            Add Entry Row
          </Button>

          {/* Validation Alert */}
          {isBalanced ? (
            <Alert severity="success" icon={<CheckCircle />}>
              Double-entry balanced! Total Debit (₹{totalDebit.toFixed(2)}) equals Total Credit (₹{totalCredit.toFixed(2)}).
            </Alert>
          ) : (
            <Alert severity="error" icon={<Warning />}>
              Imbalanced voucher: Imbalance of ₹{Math.abs(totalDebit - totalCredit).toFixed(2)}. Total Debit must equal Total Credit before posting.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setNewJvModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            size="large"
            onClick={handleSaveJv}
            disabled={!isBalanced || submittingJv}
            sx={{ fontWeight: 700, px: 3 }}
          >
            {submittingJv ? <CircularProgress size={22} color="inherit" /> : 'Post Balanced Voucher'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── VIEW VOUCHER DETAILS MODAL ─────────────────────────────────────── */}
      <Dialog
        open={voucherModalOpen}
        onClose={() => setVoucherModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <Box>
            <Typography variant="h6" fontWeight={800}>
              Voucher #{viewVoucher?.voucherNo}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Date: {viewVoucher ? new Date(viewVoucher.voucherDate).toLocaleDateString() : ''} • Type: {viewVoucher?.voucherType}
            </Typography>
          </Box>
          <IconButton onClick={() => setVoucherModalOpen(false)} size="small">
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {viewVoucher && (
            <>
              <Typography variant="body2" sx={{ mb: 2 }}>
                <strong>Narration:</strong> {viewVoucher.narration || '-'}
              </Typography>
              <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 2 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                    <TableRow>
                      <TableCell>Account</TableCell>
                      <TableCell align="right">Debit (₹)</TableCell>
                      <TableCell align="right">Credit (₹)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(viewVoucher.entries || []).map((e, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700}>{e.accountName}</Typography>
                          <Typography variant="caption" color="text.secondary">{e.accountCode} • {e.entryNarration}</Typography>
                        </TableCell>
                        <TableCell align="right">
                          {e.debitAmount > 0 ? `₹${e.debitAmount.toFixed(2)}` : '-'}
                        </TableCell>
                        <TableCell align="right">
                          {e.creditAmount > 0 ? `₹${e.creditAmount.toFixed(2)}` : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: '#f8fafc', '& td': { fontWeight: 800 } }}>
                      <TableCell>TOTAL</TableCell>
                      <TableCell align="right">₹{viewVoucher.totalAmount?.toFixed(2)}</TableCell>
                      <TableCell align="right">₹{viewVoucher.totalAmount?.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}

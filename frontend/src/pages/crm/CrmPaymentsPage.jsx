import React, { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Typography, Button, Chip, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Tabs, Tab, TextField,
  InputAdornment, CircularProgress, Dialog, DialogContent, DialogActions,
  IconButton, Tooltip, alpha, useTheme
} from '@mui/material';
import {
  Search, CheckCircle, Cancel, AccountBalanceWallet, Receipt,
  VerifiedUser, HourglassTop, Close, OpenInNew, Refresh
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import PageHeader from '../../components/common/PageHeader';
import { crmService } from '../../services/crmServices';

const ADV_STATUS_TABS = ['All', 'Pending', 'Verified', 'Adjusted', 'Rejected'];
const INV_STATUS_TABS = ['All', 'Pending Verification', 'Verified', 'Rejected'];

export default function CrmPaymentsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const accentColor = theme.palette.primary.main;
  const accentGrad = theme.basalt?.gradActive || `linear-gradient(135deg, ${accentColor} 0%, ${alpha(accentColor, 0.85)} 100%)`;

  const [mainTab, setMainTab] = useState(0); // 0 = Advance Payments, 1 = Final / Invoice Payments
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [advances, setAdvances] = useState([]);
  const [invoicePayments, setInvoicePayments] = useState([]);

  // Confirm / Reject modal
  const [confirmState, setConfirmState] = useState({
    open: false,
    kind: 'advance', // 'advance' | 'invoice'
    row: null,
    targetStatus: 'Verified',
    remarks: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [advRes, invRes] = await Promise.all([
        crmService.getAllAdvancePayments(companyId, {}),
        crmService.getAllDealInvoicePayments(companyId, {})
      ]);
      setAdvances(advRes.data?.data || advRes.data || []);
      setInvoicePayments(invRes.data?.data || invRes.data || []);
    } catch (err) {
      console.error('Failed to load payments', err);
      toast.error('Failed to load payment records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [companyId]);

  const handleTabChange = (_, v) => {
    setMainTab(v);
    setStatusFilter('All');
  };

  const filteredAdvances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return advances.filter(a => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (a.receiptNumber || '').toLowerCase().includes(q) ||
        (a.dealCode || '').toLowerCase().includes(q) ||
        (a.dealName || '').toLowerCase().includes(q) ||
        (a.customerName || '').toLowerCase().includes(q) ||
        (a.transactionReference || '').toLowerCase().includes(q)
      );
    });
  }, [advances, statusFilter, search]);

  const filteredInvoicePayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoicePayments.filter(p => {
      const st = p.validationStatus || 'Pending Verification';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        (p.receiptNumber || '').toLowerCase().includes(q) ||
        (p.invoiceNo || '').toLowerCase().includes(q) ||
        (p.dealCode || '').toLowerCase().includes(q) ||
        (p.dealName || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.transactionNumber || '').toLowerCase().includes(q)
      );
    });
  }, [invoicePayments, statusFilter, search]);

  const stats = useMemo(() => {
    const pendingAdv = advances.filter(a => a.status === 'Pending');
    const verifiedAdv = advances.filter(a => a.status === 'Verified' || a.status === 'Adjusted');
    const pendingInv = invoicePayments.filter(p => (p.validationStatus || 'Pending Verification') === 'Pending Verification');
    const verifiedInv = invoicePayments.filter(p => p.validationStatus === 'Verified');
    return {
      pendingAdvCount: pendingAdv.length,
      pendingAdvAmt: pendingAdv.reduce((s, a) => s + Number(a.advanceAmount || 0), 0),
      verifiedAdvAmt: verifiedAdv.reduce((s, a) => s + Number(a.advanceAmount || 0), 0),
      pendingInvCount: pendingInv.length,
      pendingInvAmt: pendingInv.reduce((s, p) => s + Number(p.amount || 0), 0),
      verifiedInvAmt: verifiedInv.reduce((s, p) => s + Number(p.amount || 0), 0),
    };
  }, [advances, invoicePayments]);

  const openConfirmModal = (kind, row, targetStatus) => {
    setConfirmState({
      open: true,
      kind,
      row,
      targetStatus,
      remarks: targetStatus === 'Verified' ? 'Confirmed by Finance' : ''
    });
  };

  const handleConfirmSubmit = async () => {
    const { kind, row, targetStatus, remarks } = confirmState;
    if (!row) return;
    if (targetStatus === 'Rejected' && !remarks.trim()) {
      toast.error('Please enter a reason for rejection');
      return;
    }
    setSubmitting(true);
    try {
      if (kind === 'advance') {
        await crmService.verifyAdvancePayment(companyId, row.id, { status: targetStatus, remarks });
      } else {
        await crmService.verifyInvoicePayment(companyId, row.id, { status: targetStatus, remarks });
      }
      toast.success(`Payment marked as ${targetStatus}`);
      setConfirmState(prev => ({ ...prev, open: false }));
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update payment status');
    } finally {
      setSubmitting(false);
    }
  };

  const statusChipColor = (st) => {
    if (st === 'Verified' || st === 'Adjusted') return 'success';
    if (st === 'Rejected') return 'error';
    return 'warning';
  };

  const statusTabs = mainTab === 0 ? ADV_STATUS_TABS : INV_STATUS_TABS;

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Advance & Final Payments"
        description="Review, confirm, or reject deal advance receipts and final invoice payments"
        actions={
          <Button variant="outlined" startIcon={<Refresh />} onClick={loadData} disabled={loading} sx={{ borderRadius: 999 }}>
            Refresh
          </Button>
        }
      />

      {/* KPI Summary Strip */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
        <Card sx={{ p: 2.25, borderRadius: 1.5, border: `1px solid ${alpha(theme.palette.warning.main, 0.25)}`, bgcolor: alpha(theme.palette.warning.main, 0.04), boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={700} color="warning.dark">PENDING ADVANCES</Typography>
            <HourglassTop fontSize="small" color="warning" />
          </Box>
          <Typography variant="h5" fontWeight={800}>₹{stats.pendingAdvAmt.toLocaleString('en-IN')}</Typography>
          <Typography variant="caption" color="text.secondary">{stats.pendingAdvCount} awaiting confirmation</Typography>
        </Card>

        <Card sx={{ p: 2.25, borderRadius: 1.5, border: `1px solid ${alpha(theme.palette.success.main, 0.25)}`, bgcolor: alpha(theme.palette.success.main, 0.04), boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={700} color="success.dark">CONFIRMED ADVANCES</Typography>
            <VerifiedUser fontSize="small" color="success" />
          </Box>
          <Typography variant="h5" fontWeight={800}>₹{stats.verifiedAdvAmt.toLocaleString('en-IN')}</Typography>
          <Typography variant="caption" color="text.secondary">Verified / Adjusted</Typography>
        </Card>

        <Card sx={{ p: 2.25, borderRadius: 1.5, border: `1px solid ${alpha(theme.palette.info.main, 0.25)}`, bgcolor: alpha(theme.palette.info.main, 0.04), boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={700} color="info.dark">PENDING FINAL PAYMENTS</Typography>
            <Receipt fontSize="small" color="info" />
          </Box>
          <Typography variant="h5" fontWeight={800}>₹{stats.pendingInvAmt.toLocaleString('en-IN')}</Typography>
          <Typography variant="caption" color="text.secondary">{stats.pendingInvCount} awaiting confirmation</Typography>
        </Card>

        <Card sx={{ p: 2.25, borderRadius: 1.5, border: `1px solid ${alpha(accentColor, 0.25)}`, bgcolor: alpha(accentColor, 0.04), boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
            <Typography variant="caption" fontWeight={700} color="primary.main">CONFIRMED FINAL PAYMENTS</Typography>
            <AccountBalanceWallet fontSize="small" color="primary" />
          </Box>
          <Typography variant="h5" fontWeight={800}>₹{stats.verifiedInvAmt.toLocaleString('en-IN')}</Typography>
          <Typography variant="caption" color="text.secondary">Verified invoice settlements</Typography>
        </Card>
      </Box>

      {/* Main Card */}
      <Card sx={{ borderRadius: 1.5, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
        <Box sx={{ px: 2.5, pt: 1.5, borderBottom: `1px solid ${theme.palette.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Tabs value={mainTab} onChange={handleTabChange}>
            <Tab label={`Advance Payments (${advances.length})`} sx={{ fontWeight: 700, textTransform: 'none' }} />
            <Tab label={`Final / Invoice Payments (${invoicePayments.length})`} sx={{ fontWeight: 700, textTransform: 'none' }} />
          </Tabs>

          <TextField
            size="small"
            placeholder="Search receipt #, deal, customer, ref..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            sx={{ width: { xs: '100%', sm: 290 }, mb: { xs: 1.5, sm: 0.75 } }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
            }}
          />
        </Box>

        {/* Status Filter Chips */}
        <Box sx={{ px: 2.5, py: 1.5, display: 'flex', gap: 1, flexWrap: 'wrap', borderBottom: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.primary.main, 0.02) }}>
          {statusTabs.map(st => (
            <Chip
              key={st}
              label={st}
              size="small"
              clickable
              color={statusFilter === st ? 'primary' : 'default'}
              variant={statusFilter === st ? 'filled' : 'outlined'}
              onClick={() => setStatusFilter(st)}
              sx={{ fontWeight: 700 }}
            />
          ))}
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
        ) : mainTab === 0 ? (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(accentColor, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Deal</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Mode & Ref</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Amount (₹)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Available (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredAdvances.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No advance payments found.
                    </TableCell>
                  </TableRow>
                ) : filteredAdvances.map(a => (
                  <TableRow key={a.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{a.receiptNumber}</TableCell>
                    <TableCell>
                      {a.dealId ? (
                        <Button
                          size="small"
                          endIcon={<OpenInNew sx={{ fontSize: 13 }} />}
                          onClick={() => navigate(`/ca/crm/deals/${a.dealId}`)}
                          sx={{ p: 0, textTransform: 'none', fontWeight: 700, justifyContent: 'flex-start' }}
                        >
                          {a.dealCode || `Deal #${a.dealId}`}
                        </Button>
                      ) : '—'}
                      {a.dealName && (
                        <Typography variant="caption" color="text.secondary" display="block" noWrap sx={{ maxWidth: 200 }}>
                          {a.dealName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{a.customerName || '—'}</TableCell>
                    <TableCell>{dayjs(a.paymentDate).format('DD MMM YYYY')}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{a.paymentMode}</Typography>
                      {a.transactionReference && (
                        <Typography variant="caption" color="text.secondary">{a.transactionReference}</Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      ₹{Number(a.advanceAmount || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ₹{Number(a.availableBalance ?? (a.advanceAmount - a.adjustedAmount)).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={a.status} color={statusChipColor(a.status)} sx={{ fontWeight: 700 }} />
                    </TableCell>
                    <TableCell align="right">
                      {a.status === 'Pending' ? (
                        <Box sx={{ display: 'inline-flex', gap: 0.75 }}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            startIcon={<CheckCircle />}
                            onClick={() => openConfirmModal('advance', a, 'Verified')}
                            sx={{ borderRadius: 999, fontWeight: 700, textTransform: 'none' }}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<Cancel />}
                            onClick={() => openConfirmModal('advance', a, 'Rejected')}
                            sx={{ borderRadius: 999, fontWeight: 700, textTransform: 'none' }}
                          >
                            Reject
                          </Button>
                        </Box>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          {a.verifiedByName ? `By ${a.verifiedByName}` : 'Processed'}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(accentColor, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Deal</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Customer</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Mode & Ref</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Amount (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredInvoicePayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                      No final / invoice payments found.
                    </TableCell>
                  </TableRow>
                ) : filteredInvoicePayments.map(p => {
                  const st = p.validationStatus || 'Pending Verification';
                  const isPending = st === 'Pending Verification' || st === 'Pending';
                  return (
                    <TableRow key={p.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{p.receiptNumber || `PAY-${p.id}`}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{p.invoiceNo || `INV-${p.invoiceId}`}</TableCell>
                      <TableCell>
                        {p.dealId ? (
                          <Button
                            size="small"
                            endIcon={<OpenInNew sx={{ fontSize: 13 }} />}
                            onClick={() => navigate(`/ca/crm/deals/${p.dealId}`)}
                            sx={{ p: 0, textTransform: 'none', fontWeight: 700 }}
                          >
                            {p.dealCode || `Deal #${p.dealId}`}
                          </Button>
                        ) : '—'}
                      </TableCell>
                      <TableCell>{p.customerName || '—'}</TableCell>
                      <TableCell>{dayjs(p.createdAt).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{p.paymentMode}</Typography>
                        {p.transactionNumber && (
                          <Typography variant="caption" color="text.secondary">{p.transactionNumber}</Typography>
                        )}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={st} color={statusChipColor(st)} sx={{ fontWeight: 700 }} />
                      </TableCell>
                      <TableCell align="right">
                        {isPending ? (
                          <Box sx={{ display: 'inline-flex', gap: 0.75 }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<CheckCircle />}
                              onClick={() => openConfirmModal('invoice', p, 'Verified')}
                              sx={{ borderRadius: 999, fontWeight: 700, textTransform: 'none' }}
                            >
                              Confirm
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<Cancel />}
                              onClick={() => openConfirmModal('invoice', p, 'Rejected')}
                              sx={{ borderRadius: 999, fontWeight: 700, textTransform: 'none' }}
                            >
                              Reject
                            </Button>
                          </Box>
                        ) : (
                          <Typography variant="caption" color="text.secondary">Processed</Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Confirm / Reject Dialog */}
      <Dialog
        open={confirmState.open}
        onClose={() => !submitting && setConfirmState(prev => ({ ...prev, open: false }))}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}
      >
        <Box sx={{ background: accentGrad, px: 3, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700 }}>
            {confirmState.targetStatus === 'Verified' ? 'Confirm Payment' : 'Reject Payment'}
          </Typography>
          <IconButton onClick={() => setConfirmState(prev => ({ ...prev, open: false }))} disabled={submitting} sx={{ color: 'rgba(255,255,255,0.85)' }}>
            <Close />
          </IconButton>
        </Box>
        <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="body2">
            {confirmState.targetStatus === 'Verified' ? 'Confirm' : 'Reject'} payment{' '}
            <strong>{confirmState.row?.receiptNumber || ''}</strong> of{' '}
            <strong>
              ₹{Number(confirmState.kind === 'advance' ? confirmState.row?.advanceAmount : confirmState.row?.amount || 0).toLocaleString('en-IN')}
            </strong>?
          </Typography>
          <TextField
            label={confirmState.targetStatus === 'Rejected' ? 'Rejection Reason *' : 'Remarks (Optional)'}
            size="small"
            multiline
            rows={2}
            fullWidth
            value={confirmState.remarks}
            onChange={e => setConfirmState(prev => ({ ...prev, remarks: e.target.value }))}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button variant="outlined" sx={{ borderRadius: 999 }} onClick={() => setConfirmState(prev => ({ ...prev, open: false }))} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color={confirmState.targetStatus === 'Verified' ? 'success' : 'error'}
            sx={{ borderRadius: 999 }}
            onClick={handleConfirmSubmit}
            disabled={submitting}
          >
            {submitting ? 'Saving...' : confirmState.targetStatus === 'Verified' ? 'Confirm Payment' : 'Reject Payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

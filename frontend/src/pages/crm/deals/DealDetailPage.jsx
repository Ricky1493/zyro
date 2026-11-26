import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Button, IconButton,
  Chip, Divider, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Select, FormControl,
  InputLabel, Tabs, Tab, alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Edit, Delete, MonetizationOn, TrendingUp, Speed,
  Event, Business, Person, Phone, Email, LocationOn, Description,
  CheckCircle, Cancel, History, Add, Send, Receipt, Payment, AccountBalanceWallet, OpenInNew,
  ArrowForward, Replay
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import { billingService } from '../../../services/billingServices';
import DealModal from './DealModal';
import CentralFollowUpPanel from '../../../components/crm/CentralFollowUpPanel';
import DocumentChecklistPanel from '../../../components/crm/DocumentChecklistPanel';
import DealFinancialSummaryPanel from '../../../components/crm/DealFinancialSummaryPanel';

export default function DealDetailPage() {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [deal, setDeal] = useState(null);
  const [pipelines, setPipelines] = useState([]);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [linkedQuotes, setLinkedQuotes] = useState([]);
  const [linkedInvoices, setLinkedInvoices] = useState([]);
  const [advancePayments, setAdvancePayments] = useState([]);
  const [dealTab, setDealTab] = useState(0);
  const [financialSummary, setFinancialSummary] = useState(null);
  const [dealProducts, setDealProducts] = useState([]);
  const [accountContacts, setAccountContacts] = useState([]);
  const [prodOpen, setProdOpen] = useState(false);
  const [prodForm, setProdForm] = useState({ itemName: '', sku: '', expectedQuantity: 1, unit: 'Nos', targetPrice: 0, notes: '' });

  // Advance Payment Modal
  const [advanceModalOpen, setAdvanceModalOpen] = useState(false);
  const [advanceForm, setAdvanceForm] = useState({
    amount: '',
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: 'Bank Transfer (NEFT/RTGS)',
    referenceNumber: '',
    notes: 'Advance booking deposit'
  });

  // Stage change modal
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState('');
  const [stageRemarks, setStageRemarks] = useState('');

  // Structured Loss Reason Modal
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [lossReason, setLossReason] = useState('Competitor Price Lower');

  // Synced Notes & Timeline from linked Lead
  const [leadNotes, setLeadNotes] = useState([]);
  const [leadTimeline, setLeadTimeline] = useState([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadDeal = async () => {
    setLoading(true);
    try {
      const [dealRes, pipeRes] = await Promise.all([
        crmService.getDealById(companyId, id),
        crmService.getPipelines(companyId).catch(() => ({ data: { data: [] } }))
      ]);
      const dealObj = dealRes.data?.data || null;
      setDeal(dealObj);
      setPipelines(pipeRes.data?.data || []);
      if (dealObj) {
        setSelectedStageId(dealObj.stageId);
      }

      // Load linked quotations
      crmService.getQuotations(companyId, { dealId: id })
        .then(res => {
          const d = res.data?.data || res.data || [];
          setLinkedQuotes(Array.isArray(d) ? d : (d.items || []));
        })
        .catch(() => setLinkedQuotes([]));

      // Load linked deal invoices (with fallback by customer name if invoice was created directly)
      billingService.getCrmDealInvoices(companyId, { dealId: id })
        .then(async (res) => {
          const d = res.data?.data || {};
          let list = d.items || [];
          if (list.length === 0 && dealObj?.customerName) {
            try {
              const salesRes = await billingService.getSalesInvoices(companyId, {
                search: dealObj.customerName,
                page: 1,
                pageSize: 20
              });
              const allSales = salesRes.data?.data?.items || [];
              const targetName = dealObj.customerName.trim().toLowerCase();
              list = allSales.filter(
                (inv) =>
                  inv.dealId === Number(id) ||
                  (inv.customerName && inv.customerName.trim().toLowerCase() === targetName)
              );
            } catch {
              // ignore fallback error
            }
          }
          setLinkedInvoices(list);
        })
        .catch(() => setLinkedInvoices([]));

      // Load Deal Financial Summary, Products, and Account Contacts
      crmService.getDealFinancialSummary(companyId, id)
        .then(res => {
          const fs = res.data?.data || res.data || null;
          setFinancialSummary(fs);
          const list = fs?.advancePayments || fs?.advances || [];
          setAdvancePayments(list.filter(a => a.status !== 'Rejected'));
        })
        .catch(() => {});
      crmService.getDealProducts(companyId, id)
        .then(res => setDealProducts(res.data?.data || res.data || []))
        .catch(() => setDealProducts([]));
      if (dealObj?.customerId) {
        crmService.getAccountContacts(companyId, dealObj.customerId)
          .then(res => setAccountContacts(res.data?.data || res.data || []))
          .catch(() => setAccountContacts([]));
      }
      if (dealObj?.leadId) {
        crmService.getLeadById(companyId, dealObj.leadId)
          .then(res => {
            setLeadNotes(res.data?.data?.notes || []);
            setLeadTimeline(res.data?.data?.timeline || []);
          })
          .catch(() => {
            setLeadNotes([]);
            setLeadTimeline([]);
          });
      } else {
        setLeadNotes([]);
        setLeadTimeline([]);
      }

      // Clear stale localStorage advance cache; real advances come from financialSummary.advances
      localStorage.removeItem(`deal_advances_${id}`);
    } catch (err) {
      console.error('loadDeal error:', err);
      toast.error(err?.response?.data?.message || err?.message || 'Failed to load deal details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAdvancePayment = async () => {
    if (!advanceForm.amount || Number(advanceForm.amount) <= 0) {
      toast.error('Please enter a valid advance payment amount');
      return;
    }
    try {
      const acceptedQ = linkedQuotes.find(q => q.status === 'Accepted');
      await crmService.recordAdvancePayment(companyId, id, {
        customerId: deal.customerId,
        quotationId: acceptedQ?.id || null,
        paymentDate: advanceForm.paymentDate,
        expectedAmount: Number(advanceForm.amount),
        advanceAmount: Number(advanceForm.amount),
        paymentMode: advanceForm.paymentMode,
        transactionReference: advanceForm.referenceNumber || null,
        remarks: advanceForm.notes || null
      });
      toast.success(`Advance payment of ₹${Number(advanceForm.amount).toLocaleString('en-IN')} recorded!`);
      setAdvanceModalOpen(false);
      setAdvanceForm({
        amount: '',
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMode: 'Bank Transfer (NEFT/RTGS)',
        referenceNumber: '',
        notes: 'Advance booking deposit'
      });
      loadDeal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record advance payment');
    }
  };

  useEffect(() => {
    loadDeal();
  }, [id, companyId]);

  const handleStageMove = async () => {
    if (!selectedStageId) return;
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: Number(selectedStageId),
        remarks: stageRemarks || 'Stage updated from deal 360 view'
      });
      toast.success('Deal stage moved successfully! 🎯');
      setStageModalOpen(false);
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to move stage');
    }
  };

  const handleMarkWon = async () => {
    const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
    const wonStage = currentPipe?.stages?.find(s => s.isWon);
    if (!wonStage) {
      toast.error('Won stage not defined for this pipeline');
      return;
    }
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: wonStage.id,
        status: 'Won',
        remarks: 'Deal closed won!'
      });
      toast.success('🎉 Deal Marked as Won!');
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark won');
    }
  };

  const handleAdvanceStage = async () => {
    const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
    const orderedStages = [...(currentPipe?.stages || [])]
      .filter(s => !s.isLost)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    const currentIdx = orderedStages.findIndex(s => s.id === deal.stageId);
    if (currentIdx === -1 || currentIdx >= orderedStages.length - 1) return;
    const nextStage = orderedStages[currentIdx + 1];
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: nextStage.id,
        status: nextStage.isWon ? 'Won' : 'Open',
        remarks: `Advanced to ${nextStage.stageName}`
      });
      toast.success(nextStage.isWon ? '🎉 Deal Won!' : `Moved to ${nextStage.stageName}`);
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to advance stage');
    }
  };

  const handleMarkLost = async () => {
    const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
    const lostStage = currentPipe?.stages?.find(s => s.isLost);
    if (!lostStage) {
      toast.error('Lost stage not defined for this pipeline');
      return;
    }
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: lostStage.id,
        status: 'Lost',
        lossReason,
        remarks: `Marked Lost: ${lossReason}`
      });
      toast.success('Deal marked as Lost');
      setLossModalOpen(false);
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark deal as lost');
    }
  };

  const handleReopenDeal = async () => {
    const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
    const firstOpenStage = [...(currentPipe?.stages || [])]
      .filter(s => !s.isWon && !s.isLost)
      .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0))[0];
    if (!firstOpenStage) return;
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: firstOpenStage.id,
        status: 'Open',
        remarks: `Deal reopened to ${firstOpenStage.stageName}`
      });
      toast.success(`Deal reopened in ${firstOpenStage.stageName}`);
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to reopen deal');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!deal) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6">Deal not found</Typography>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/crm/deals/kanban')} sx={{ mt: 2 }}>
          Back to Kanban
        </Button>
      </Box>
    );
  }

  const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
  const totalAdvancePaid = advancePayments.reduce((sum, p) => sum + Number(p.advanceAmount ?? p.amount ?? 0), 0);
  const outstandingBalance = Math.max(0, Number(deal.dealValue || 0) - totalAdvancePaid);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title={deal.dealName}
        subtitle={`${deal.dealCode} • Pipeline: ${deal.pipelineName || 'Standard'} • Created ${deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : ''}`}
        action={
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/crm/deals/kanban')}
              size="small"
              sx={{ borderRadius: 1 }}
            >
              Back to Kanban
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<Payment />}
              onClick={() => setAdvanceModalOpen(true)}
              size="small"
              sx={{ borderRadius: 1 }}
            >
              Record Advance
            </Button>
            <Button
              variant="outlined"
              startIcon={<Edit />}
              onClick={() => setEditModalOpen(true)}
              size="small"
              sx={{ borderRadius: 1 }}
            >
              Edit Deal
            </Button>
            {deal.status === 'Open' && (
              <>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Cancel />}
                  onClick={() => setLossModalOpen(true)}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Mark Lost
                </Button>
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => setStageModalOpen(true)}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Move Stage
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  endIcon={<ArrowForward />}
                  onClick={handleAdvanceStage}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Next Stage
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<CheckCircle />}
                  onClick={handleMarkWon}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Mark Won
                </Button>
              </>
            )}
            {deal.status === 'Won' && (
              <Button
                variant="contained"
                color="success"
                startIcon={<Receipt />}
                onClick={() => navigate(`/ca/billing/sales/new?dealId=${deal.id}&customerId=${deal.customerId || ''}`)}
                size="small"
                sx={{ borderRadius: 1, fontWeight: 700 }}
              >
                Generate Invoice
              </Button>
            )}
            {deal.status === 'Lost' && (
              <Button
                variant="contained"
                color="warning"
                startIcon={<Replay />}
                onClick={handleReopenDeal}
                size="small"
                sx={{ borderRadius: 1, fontWeight: 700 }}
              >
                Reopen Deal
              </Button>
            )}
          </Box>
        }
      />

      {/* Basalt-inspired Visual Milestone Connector Trail */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 1.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase' }}>
            Pipeline Milestone Progression
          </Typography>
          <Typography variant="caption" fontWeight={700} color="primary.main">
            Current Odds: {deal.winProbability || 10}%
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', py: 1 }}>
          {(currentPipe?.stages || []).filter(s => !s.isLost).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)).map((st, idx, arr) => {
            const currentOrder = currentPipe?.stages?.find(s => s.id === deal.stageId)?.displayOrder || 0;
            const isCurrent = st.id === deal.stageId;
            const isPassed = deal.status === 'Won' ? true : st.displayOrder < currentOrder;
            const reachedEntry = (deal.stageHistory || []).find(h => h.toStageId === st.id || h.stageName === st.stageName);
            const nodeColor = isCurrent ? (st.stageColor || '#2563EB') : isPassed ? '#10B981' : '#cbd5e1';

            return (
              <Box key={st.id} sx={{ flex: 1, minWidth: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                {/* Connector Line */}
                {idx < arr.length - 1 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 15,
                      left: '50%',
                      width: '100%',
                      height: 3,
                      bgcolor: isPassed ? '#10B981' : '#e2e8f0',
                      zIndex: 0,
                      transition: 'background-color 0.3s ease'
                    }}
                  />
                )}
                {/* Milestone Circle */}
                <Box
                  onClick={() => { setSelectedStageId(st.id); setStageModalOpen(true); }}
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    bgcolor: isPassed || isCurrent ? nodeColor : '#fff',
                    border: '2.5px solid',
                    borderColor: nodeColor,
                    color: isPassed || isCurrent ? '#fff' : 'text.secondary',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                    zIndex: 1,
                    cursor: 'pointer',
                    boxShadow: isCurrent ? `0 0 0 4px ${alpha(nodeColor, 0.2)}` : 'none',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {isPassed && !isCurrent ? <CheckCircle sx={{ fontSize: 18 }} /> : idx + 1}
                </Box>
                {/* Stage Label */}
                <Typography
                  variant="caption"
                  sx={{
                    mt: 1,
                    fontWeight: isCurrent ? 800 : 600,
                    color: isCurrent ? nodeColor : isPassed ? '#059669' : 'text.secondary',
                    textAlign: 'center'
                  }}
                >
                  {st.stageName}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                  {st.winProbability}% Win
                </Typography>
                {reachedEntry?.changedAt && (
                  <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.64rem' }}>
                    {new Date(reachedEntry.changedAt).toLocaleDateString()}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Box>
      </Paper>

      {/* Financial Metric Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.15), borderRadius: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>CONTRACT DEAL VALUE</Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: theme.palette.primary.main, mt: 0.5 }}>
              ₹{(deal.dealValue || 0).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" color="text.secondary">Nominal opportunity total</Typography>
          </Card>
        </Grid>
        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#10B981', 0.04), border: '1px solid', borderColor: alpha('#10B981', 0.15), borderRadius: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>ADVANCE COLLECTED</Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#059669', mt: 0.5 }}>
              ₹{totalAdvancePaid.toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" sx={{ color: outstandingBalance > 0 ? 'warning.main' : 'success.main', fontWeight: 700 }}>
              Balance: ₹{outstandingBalance.toLocaleString('en-IN')}
            </Typography>
          </Card>
        </Grid>
        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#F59E0B', 0.04), border: '1px solid', borderColor: alpha('#F59E0B', 0.15), borderRadius: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>EXPECTED CLOSE</Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: '#D97706', mt: 0.8 }}>
              {deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : 'N/A'}
            </Typography>
            <Typography variant="caption" color="text.secondary">Forecast closing date</Typography>
          </Card>
        </Grid>
        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha(deal.status === 'Won' ? '#10B981' : deal.status === 'Lost' ? '#EF4444' : '#2563EB', 0.04), border: '1px solid', borderColor: alpha(deal.status === 'Won' ? '#10B981' : deal.status === 'Lost' ? '#EF4444' : '#2563EB', 0.15), borderRadius: 1 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>DEAL STATUS</Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: deal.status === 'Won' ? '#059669' : deal.status === 'Lost' ? '#DC2626' : theme.palette.primary.main, mt: 0.8 }}>
              {deal.status.toUpperCase()}
            </Typography>
            <Typography variant="caption" color="text.secondary">{deal.lossReason || 'Current pipeline phase'}</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* 11-Tab Lead-to-Cash Navigation */}
      <Paper sx={{ mb: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
        <Tabs value={dealTab} onChange={(_, v) => setDealTab(v)} variant="scrollable" scrollButtons="auto" sx={{ px: 1 }}>
          <Tab label="Overview" />
          <Tab label="Activities" />
          <Tab label="Follow-ups" />
          <Tab label={`Products (${dealProducts.length})`} />
          <Tab label={`Quotations (${linkedQuotes.length})`} />
          <Tab label="Documents" />
          <Tab label={`Invoices (${linkedInvoices.length})`} />
          <Tab label="Payments" />
          <Tab label="Financial Summary" />
          <Tab label={`Contacts (${accountContacts.length})`} />
          <Tab label="History" />
          <Tab label={`Notes (${leadNotes.length})`} />
        </Tabs>
      </Paper>

      {dealTab === 2 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <CentralFollowUpPanel companyId={companyId} entityType="Deal" entityId={id} customerId={deal.customerId} />
        </Paper>
      )}

      {dealTab === 3 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="subtitle1" fontWeight={800}>Expected Deal Products & Quantities ({dealProducts.length})</Typography>
            <Button size="small" variant="contained" startIcon={<Add />} onClick={() => setProdOpen(true)} sx={{ borderRadius: 999 }}>Add Product</Button>
          </Box>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Item / Product</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Expected Qty</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Target Price (₹)</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dealProducts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center">No expected products added to this deal yet.</TableCell></TableRow>
                ) : dealProducts.map(p => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{p.itemName}</TableCell>
                    <TableCell>{p.sku || '—'}</TableCell>
                    <TableCell align="right">{p.expectedQuantity} {p.unit}</TableCell>
                    <TableCell align="right">₹{Number(p.targetPrice || 0).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right">
                      {p.id > 0 ? (
                        <IconButton size="small" color="error" onClick={async () => { await crmService.deleteDealProduct(companyId, id, p.id); loadDeal(); }}>
                          <Delete fontSize="small" />
                        </IconButton>
                      ) : (
                        <Chip label={p.notes || 'Auto-linked'} size="small" variant="outlined" color="primary" sx={{ fontSize: '0.68rem' }} />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Dialog open={prodOpen} onClose={() => setProdOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ fontWeight: 800 }}>Add Expected Deal Product</DialogTitle>
            <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField label="Product / Item Name *" size="small" fullWidth value={prodForm.itemName} onChange={e => setProdForm(p => ({ ...p, itemName: e.target.value }))} />
              <TextField label="SKU" size="small" fullWidth value={prodForm.sku} onChange={e => setProdForm(p => ({ ...p, sku: e.target.value }))} />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Expected Qty" type="number" size="small" value={prodForm.expectedQuantity} onChange={e => setProdForm(p => ({ ...p, expectedQuantity: e.target.value }))} />
                <TextField label="Target Price (₹)" type="number" size="small" value={prodForm.targetPrice} onChange={e => setProdForm(p => ({ ...p, targetPrice: e.target.value }))} />
              </Box>
            </DialogContent>
            <DialogActions sx={{ p: 2 }}>
              <Button onClick={() => setProdOpen(false)}>Cancel</Button>
              <Button variant="contained" onClick={async () => {
                if (!prodForm.itemName.trim()) { toast.error('Item name required'); return; }
                await crmService.saveDealProduct(companyId, id, { ...prodForm, expectedQuantity: Number(prodForm.expectedQuantity) || 1, targetPrice: Number(prodForm.targetPrice) || 0 });
                toast.success('Product added');
                setProdOpen(false);
                setProdForm({ itemName: '', sku: '', expectedQuantity: 1, unit: 'Nos', targetPrice: 0, notes: '' });
                loadDeal();
              }}>Save</Button>
            </DialogActions>
          </Dialog>
        </Paper>
      )}

      {dealTab === 5 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <DocumentChecklistPanel companyId={companyId} entityType="Deal" entityId={id} customerId={deal.customerId} />
        </Paper>
      )}

      {dealTab === 7 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <DealFinancialSummaryPanel
            companyId={companyId}
            deal={deal}
            financialSummary={financialSummary}
            linkedQuotes={linkedQuotes}
            linkedInvoices={linkedInvoices}
            mode="payments"
            onRefresh={loadDeal}
          />
        </Paper>
      )}

      {dealTab === 8 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <DealFinancialSummaryPanel
            companyId={companyId}
            deal={deal}
            financialSummary={financialSummary}
            linkedQuotes={linkedQuotes}
            linkedInvoices={linkedInvoices}
            mode="summary"
            onRefresh={loadDeal}
          />
        </Paper>
      )}

      {dealTab === 9 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2 }}>Account Contacts ({accountContacts.length})</Typography>
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Designation</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Mobile</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {accountContacts.length === 0 ? (
                  <TableRow><TableCell colSpan={5} align="center">No contacts on this account.</TableCell></TableRow>
                ) : accountContacts.map(c => (
                  <TableRow key={c.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{c.fullName}</TableCell>
                    <TableCell>{c.designation || '—'}</TableCell>
                    <TableCell>{c.mobile || '—'}</TableCell>
                    <TableCell>{c.email || '—'}</TableCell>
                    <TableCell>{c.isPrimary ? <Chip label="Primary" size="small" color="primary" /> : 'Contact'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {dealTab === 11 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1 }}>
            Deal & Lead Notes ({leadNotes.length})
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
            {deal.leadId
              ? 'Synced with the originating Lead — notes added here or on the Lead appear in both places.'
              : 'No linked Lead on this deal.'}
          </Typography>
          {deal.leadId && (
            <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5 }}>
              <TextField
                size="small"
                fullWidth
                placeholder="Add a note synced with this deal & lead..."
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
              />
              <Button
                variant="contained"
                disabled={savingNote || !newNoteText.trim()}
                onClick={async () => {
                  setSavingNote(true);
                  try {
                    await crmService.addLeadNote(companyId, deal.leadId, { noteText: newNoteText.trim(), isPinned: false });
                    setNewNoteText('');
                    toast.success('Note added');
                    const res = await crmService.getLeadById(companyId, deal.leadId);
                    setLeadNotes(res.data?.data?.notes || []);
                  } catch {
                    toast.error('Failed to add note');
                  } finally {
                    setSavingNote(false);
                  }
                }}
              >
                {savingNote ? 'Saving...' : 'Add Note'}
              </Button>
            </Box>
          )}
          {leadNotes.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No notes recorded yet.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {leadNotes.map((n) => (
                <Paper key={n.id} variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" fontWeight={700} color="primary.main">
                      {n.createdByName || 'Team Member'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                    </Typography>
                  </Box>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {n.noteText}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {dealTab === 1 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1 }}>
            Activities & Timeline ({leadTimeline.length + (deal.stageHistory?.length || 0)})
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
            Synced activities from the originating Lead and Deal pipeline progression.
          </Typography>
          {leadTimeline.length === 0 && (!deal.stageHistory || deal.stageHistory.length === 0) ? (
            <Typography variant="body2" color="text.secondary">
              No activities recorded yet.
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {(deal.stageHistory || []).map((h, idx) => (
                <Paper key={`st-${idx}`} variant="outlined" sx={{ p: 2, borderRadius: 1.5, borderLeft: `4px solid ${theme.palette.primary.main}` }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Chip label="Stage Transition" size="small" color="primary" variant="outlined" sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                    <Typography variant="caption" color="text.secondary">
                      {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''} • {h.changedByName || 'System'}
                    </Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={700}>
                    {h.fromStageName ? `${h.fromStageName} ➔ ` : ''}{h.toStageName}
                  </Typography>
                  {h.remarks && <Typography variant="caption" color="text.secondary">{h.remarks}</Typography>}
                </Paper>
              ))}
              {leadTimeline.map((t, idx) => (
                <Paper key={`tl-${t.id || idx}`} variant="outlined" sx={{ p: 2, borderRadius: 1.5, borderLeft: '4px solid #10B981' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Chip label={t.activityType || t.eventType || 'Lead Activity'} size="small" color="success" variant="outlined" sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                    <Typography variant="caption" color="text.secondary">
                      {t.createdAt ? new Date(t.createdAt).toLocaleString() : ''} {t.performedByName ? `• ${t.performedByName}` : ''}
                    </Typography>
                  </Box>
                  <Typography variant="body2" fontWeight={600}>
                    {t.description || t.remarks || t.title || 'Activity logged'}
                  </Typography>
                </Paper>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {dealTab === 10 && (
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1 }}>
          <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <History color="primary" /> Deal History & Audit Trail
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
            Created {deal.createdAt ? new Date(deal.createdAt).toLocaleString() : '—'}
            {deal.leadId ? ` • Converted from Lead #${deal.leadId}` : ''}
            {deal.wonOrderId ? ` • Won Order #${deal.wonOrderId}` : ''}
          </Typography>
          {deal.stageHistory && deal.stageHistory.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {deal.stageHistory.map((h, idx) => (
                <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 1.5, borderLeft: `4px solid ${theme.palette.primary.main}` }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''} • By {h.changedByName || 'System'}
                  </Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                    {h.fromStageName ? `${h.fromStageName} ➔ ` : ''}{h.toStageName}
                  </Typography>
                  {h.remarks && (
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                      Note: {h.remarks}
                    </Typography>
                  )}
                </Paper>
              ))}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No stage transitions recorded yet.
            </Typography>
          )}
        </Paper>
      )}

      {/* Main Grid: Overview (0), Quotations (4), Invoices (6) */}
      {[0, 4, 6].includes(dealTab) && (
      <Grid container spacing={3}>
        {/* Left Col: Account & Line items */}
        <Grid xs={12} md={7}>
          {/* Account Profile Card */}
          <Paper sx={{ p: 2.5, mb: 3, borderRadius: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Business color="primary" /> Customer Account & Contact Details
            </Typography>

            <Grid container spacing={2}>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Company / Customer Name</Typography>
                <Typography variant="body1" fontWeight={700}>{deal.customerName || 'N/A'}</Typography>
              </Grid>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Primary Contact Person</Typography>
                <Typography variant="body1" fontWeight={700}>{deal.contactName || 'Account Contact'}</Typography>
              </Grid>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Phone / Mobile</Typography>
                <Typography variant="body2">{deal.contactMobile || deal.customerMobile || 'N/A'}</Typography>
              </Grid>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Email Address</Typography>
                <Typography variant="body2">{deal.contactEmail || deal.customerEmail || 'N/A'}</Typography>
              </Grid>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Lead Acquisition Source</Typography>
                <Chip label={deal.leadSourceId || 'Manual'} size="small" sx={{ mt: 0.5, fontWeight: 700 }} />
              </Grid>
              <Grid xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Assigned Sales Representative</Typography>
                <Typography variant="body1" fontWeight={600}>{deal.dealOwnerName || 'Unassigned'}</Typography>
              </Grid>
            </Grid>
          </Paper>

          {/* Linked Proposals & Quotations Section */}
          <Paper sx={{ p: 2.5, mb: 3, borderRadius: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Receipt color="primary" /> Commercial Proposals & Quotations ({linkedQuotes.length})
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<Add />}
                onClick={() => navigate(`/ca/crm/quotes/new?dealId=${deal.id}&customerId=${deal.customerId}`)}
                sx={{ borderRadius: 1, textTransform: 'none' }}
              >
                + Create Quotation
              </Button>
            </Box>

            {linkedQuotes.length > 0 ? (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Quote #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Revision</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Grand Total</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {linkedQuotes.map((q) => (
                      <TableRow key={q.id} hover>
                        <TableCell sx={{ fontWeight: 800 }}>{q.quoteNumber}</TableCell>
                        <TableCell>Rev {q.revisionNumber || 1}</TableCell>
                        <TableCell>{new Date(q.createdAt || Date.now()).toLocaleDateString()}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>
                          ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={q.status || 'Draft'}
                            size="small"
                            color={q.status === 'Accepted' ? 'success' : q.status === 'Sent' ? 'info' : q.status === 'PendingApproval' ? 'warning' : 'default'}
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            endIcon={<OpenInNew sx={{ fontSize: 13 }} />}
                            onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                            sx={{ fontSize: '0.72rem', py: 0.2, textTransform: 'none' }}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 2, textAlign: 'center', bgcolor: alpha(theme.palette.primary.main, 0.03), borderRadius: 1, border: `1px dashed ${theme.palette.divider}` }}>
                <Typography variant="body2" color="text.secondary">
                  No quotation has been generated for this deal yet.
                </Typography>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => navigate(`/ca/crm/quotes/new?dealId=${deal.id}&customerId=${deal.customerId}`)}
                  sx={{ mt: 1, borderRadius: 1, textTransform: 'none' }}
                >
                  Create Quotation
                </Button>
              </Box>
            )}
          </Paper>

          {/* Advance Payments & Commercial Settlement */}
          <Paper sx={{ p: 2.5, borderRadius: 1 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <AccountBalanceWallet color="success" /> Advance Payments & Settlement ({advancePayments.length})
              </Typography>
              <Button
                size="small"
                variant="outlined"
                color="success"
                startIcon={<Payment />}
                onClick={() => setAdvanceModalOpen(true)}
                sx={{ borderRadius: 1, textTransform: 'none' }}
              >
                + Record Advance
              </Button>
            </Box>

            {advancePayments.length > 0 ? (
              <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha('#10B981', 0.05) }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Mode</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Reference / UTR</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Amount (₹)</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Notes</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {advancePayments.map((adv) => (
                      <TableRow key={adv.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{adv.receiptNumber || `ADV-${adv.id}`}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{adv.paymentDate ? new Date(adv.paymentDate).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>
                          <Chip label={adv.paymentMode} size="small" variant="outlined" sx={{ fontSize: '0.68rem', fontWeight: 600 }} />
                        </TableCell>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{adv.transactionReference || adv.referenceNumber || '—'}</TableCell>
                        <TableCell>
                          <Chip
                            label={adv.status || 'Pending'}
                            size="small"
                            color={adv.status === 'Verified' || adv.status === 'Adjusted' ? 'success' : 'warning'}
                            sx={{ fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#059669' }}>
                          ₹{Number(adv.advanceAmount ?? adv.amount ?? 0).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>{adv.remarks || adv.notes || '—'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Box sx={{ p: 2, textAlign: 'center', bgcolor: alpha('#10B981', 0.03), borderRadius: 1, border: `1px dashed ${alpha('#10B981', 0.2)}` }}>
                <Typography variant="body2" color="text.secondary">
                  No advance payments recorded yet. Remaining outstanding: ₹{outstandingBalance.toLocaleString('en-IN')}.
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  startIcon={<Payment />}
                  onClick={() => setAdvanceModalOpen(true)}
                  sx={{ mt: 1, borderRadius: 1, textTransform: 'none' }}
                >
                  Record First Advance
                </Button>
              </Box>
            )}
          </Paper>

          {/* Deal Linked Invoices & Settlement */}
          <Paper sx={{ p: 3, borderRadius: 1, mt: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Receipt color="primary" />
                Deal Invoices ({linkedInvoices.length})
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => navigate('/ca/crm/deal-invoices')}
                  sx={{ borderRadius: 1, textTransform: 'none' }}
                >
                  All Deal Invoices
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => navigate(`/ca/billing/sales/new?dealId=${id}&customerId=${deal.customerId || ''}`)}
                  sx={{ borderRadius: 1, textTransform: 'none' }}
                >
                  Create Invoice
                </Button>
              </Box>
            </Box>

            {linkedInvoices.length > 0 ? (
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ bgcolor: '#f8fafc' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Total</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Balance</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Payment</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Validation</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Link / Print</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {linkedInvoices.map((inv) => (
                      <TableRow key={inv.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{inv.invoiceNo}</TableCell>
                        <TableCell align="right">₹{Number(inv.grandTotal || 0).toLocaleString('en-IN')}</TableCell>
                        <TableCell align="right" sx={{ color: Number(inv.balanceAmount ?? inv.grandTotal) > 0 ? 'error.main' : 'success.main', fontWeight: 700 }}>
                          ₹{Number(inv.balanceAmount ?? (inv.paymentStatus === 'Paid' ? 0 : inv.grandTotal) ?? 0).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            variant={inv.status === 'Draft' ? 'outlined' : 'filled'}
                            label={inv.status || 'Posted'}
                            color={
                              inv.status === 'Cancelled' ? 'error' :
                              inv.status === 'Draft' ? 'warning' :
                              inv.status === 'Sent' ? 'info' : 'default'
                            }
                            sx={{ fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={inv.paymentStatus} color={inv.paymentStatus === 'Paid' ? 'success' : inv.paymentStatus === 'Partial' ? 'warning' : 'error'} sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                        </TableCell>
                        <TableCell>
                          <Chip size="small" variant="outlined" label={inv.validationStatus || 'Pending Verification'} color={inv.validationStatus === 'Verified' ? 'success' : 'warning'} sx={{ fontSize: '0.68rem', fontWeight: 700 }} />
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                            {inv.publicToken ? (
                              <IconButton size="small" title="Open Client Invoice Link & Print" onClick={() => window.open(`/invoice/${inv.publicToken}`, '_blank')}>
                                <OpenInNew fontSize="small" />
                              </IconButton>
                            ) : (
                              <IconButton size="small" title="View in Sales Invoices" onClick={() => navigate('/ca/billing/sales')}>
                                <OpenInNew fontSize="small" />
                              </IconButton>
                            )}
                            <IconButton
                              size="small"
                              color="error"
                              title="Delete Invoice"
                              onClick={async () => {
                                if (!window.confirm(`Delete invoice #${inv.invoiceNo}?`)) return;
                                try {
                                  await billingService.deleteSalesInvoice(companyId, inv.id);
                                  toast.success(`Invoice #${inv.invoiceNo} deleted`);
                                  loadDeal();
                                } catch (err) {
                                  toast.error(err.response?.data?.message || 'Failed to delete invoice');
                                }
                              }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No invoices created for this deal yet. Click "Create Invoice" to auto-fill products from the approved quotation.
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Right Col: Timeline & Audit History */}
        <Grid xs={12} md={5}>
          <Paper sx={{ p: 2.5, borderRadius: 1 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <History color="primary" /> Stage Progression Audit Trail
            </Typography>

            {deal.stageHistory && deal.stageHistory.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {deal.stageHistory.map((h, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: 1,
                      bgcolor: alpha(theme.palette.primary.main, 0.03),
                      borderLeft: '4px solid',
                      borderColor: theme.palette.primary.main
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                      {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''} • By {h.changedByName || 'System'}
                    </Typography>
                    <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                      {h.fromStageName ? `${h.fromStageName} ➔ ` : ''}{h.toStageName}
                    </Typography>
                    {h.remarks && (
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                        Note: {h.remarks}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No stage history recorded yet.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>
      )}

      {/* Stage Move Dialog */}
      <Dialog open={stageModalOpen} onClose={() => setStageModalOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Move Deal Stage</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth size="small" sx={{ mb: 2, mt: 1 }}>
            <InputLabel>Target Stage</InputLabel>
            <Select
              value={selectedStageId}
              label="Target Stage"
              onChange={(e) => setSelectedStageId(e.target.value)}
            >
              {(currentPipe?.stages || []).map(s => (
                <MenuItem key={s.id} value={s.id}>
                  {s.stageName} ({s.winProbability}%)
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Transition Notes / Remarks"
            multiline
            rows={3}
            fullWidth
            size="small"
            value={stageRemarks}
            onChange={(e) => setStageRemarks(e.target.value)}
            placeholder="e.g. Sent revised price proposal, client approved specs..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setStageModalOpen(false)} variant="outlined" sx={{ borderRadius: 1 }}>Cancel</Button>
          <Button variant="contained" onClick={handleStageMove} sx={{ borderRadius: 1 }}>Confirm Move</Button>
        </DialogActions>
      </Dialog>

      {/* Record Advance Payment Dialog */}
      <Dialog open={advanceModalOpen} onClose={() => setAdvanceModalOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Record Advance Payment</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Record commercial client advance for <strong>{deal.dealName}</strong>. Total contract: ₹{(deal.dealValue || 0).toLocaleString('en-IN')}.
          </Typography>
          <TextField
            label="Advance Amount (₹) *"
            type="number"
            fullWidth
            size="small"
            required
            value={advanceForm.amount}
            onChange={(e) => setAdvanceForm({ ...advanceForm, amount: e.target.value })}
            sx={{ mb: 2 }}
          />
          <TextField
            label="Payment Date *"
            type="date"
            fullWidth
            size="small"
            InputLabelProps={{ shrink: true }}
            value={advanceForm.paymentDate}
            onChange={(e) => setAdvanceForm({ ...advanceForm, paymentDate: e.target.value })}
            sx={{ mb: 2 }}
          />
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>Payment Mode</InputLabel>
            <Select
              value={advanceForm.paymentMode}
              label="Payment Mode"
              onChange={(e) => setAdvanceForm({ ...advanceForm, paymentMode: e.target.value })}
            >
              <MenuItem value="Bank Transfer (NEFT/RTGS)">Bank Transfer (NEFT/RTGS)</MenuItem>
              <MenuItem value="UPI / Online">UPI / Instant Online</MenuItem>
              <MenuItem value="Cheque / DD">Cheque / Demand Draft</MenuItem>
              <MenuItem value="Cash Deposit">Cash Deposit</MenuItem>
              <MenuItem value="Credit/Debit Card">Credit/Debit Card</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Transaction Ref / Cheque No / UTR"
            fullWidth
            size="small"
            value={advanceForm.referenceNumber}
            onChange={(e) => setAdvanceForm({ ...advanceForm, referenceNumber: e.target.value })}
            placeholder="e.g. UTR-982341908 or CHQ-002145"
            sx={{ mb: 2 }}
          />
          <TextField
            label="Commercial Remarks / Notes"
            multiline
            rows={2}
            fullWidth
            size="small"
            value={advanceForm.notes}
            onChange={(e) => setAdvanceForm({ ...advanceForm, notes: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAdvanceModalOpen(false)} variant="outlined" sx={{ borderRadius: 1 }}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleSaveAdvancePayment} sx={{ borderRadius: 1 }}>
            Confirm Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* Structured Loss Reason Modal */}
      <Dialog open={lossModalOpen} onClose={() => setLossModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Mark Deal as Lost</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select the primary reason this opportunity was lost so we can track win/loss analytics.
          </Typography>
          <FormControl fullWidth size="small">
            <InputLabel>Loss Reason</InputLabel>
            <Select value={lossReason} label="Loss Reason" onChange={(e) => setLossReason(e.target.value)}>
              <MenuItem value="Competitor Price Lower">Competitor Price Lower</MenuItem>
              <MenuItem value="Product Specifications Mismatch">Product Specifications Mismatch</MenuItem>
              <MenuItem value="Budget Cancelled / Delayed">Budget Cancelled / Delayed</MenuItem>
              <MenuItem value="Customer Went Unresponsive">Customer Went Unresponsive</MenuItem>
              <MenuItem value="Decided to Stay with Existing Supplier">Decided to Stay with Existing Supplier</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setLossModalOpen(false)} variant="outlined">Cancel</Button>
          <Button onClick={handleMarkLost} variant="contained" color="error">Confirm Lost</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Deal Modal */}
      <DealModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSuccess={loadDeal}
        companyId={companyId}
        deal={deal}
        pipelines={pipelines}
        initialPipelineId={deal.pipelineId}
      />
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Button, IconButton,
  Chip, Divider, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Select, FormControl,
  InputLabel, Tabs, Tab, Autocomplete, Avatar, Tooltip, alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Edit, Delete, MonetizationOn, TrendingUp, Speed,
  Event, Business, Person, Phone, Email, LocationOn, Description,
  CheckCircle, Cancel, History, Add, Send, Receipt, Payment, AccountBalanceWallet, OpenInNew,
  ArrowForward, Replay, Inventory2, StickyNote2, NoteAdd, DeleteOutlined, Close
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import { catalogService } from '../../../services/catalogServices';
import { billingService } from '../../../services/billingServices';
import { getFullAssetUrl } from '../../../services/api';
import { useAppTheme } from '../../../contexts/ThemeContext';
import DealModal from './DealModal';
import CentralFollowUpPanel from '../../../components/crm/CentralFollowUpPanel';
import DocumentChecklistPanel from '../../../components/crm/DocumentChecklistPanel';
import DealFinancialSummaryPanel from '../../../components/crm/DealFinancialSummaryPanel';

export default function DealDetailPage() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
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
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [accountContacts, setAccountContacts] = useState([]);
  const [prodOpen, setProdOpen] = useState(false);
  const [prodForm, setProdForm] = useState({ productId: null, itemName: '', sku: '', imageUrl: '', expectedQuantity: 1, unit: 'Nos', targetPrice: 0, notes: '' });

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
      if (catalogProducts.length === 0) {
        setProductsLoading(true);
        catalogService.getProducts(companyId, { page: 1, pageSize: 200 })
          .then(res => {
            const list = res.data?.data?.items || res.data?.data || res.data?.items || res.data || [];
            setCatalogProducts(Array.isArray(list) ? list : []);
          })
          .catch(() => {})
          .finally(() => setProductsLoading(false));
      }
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
  const palette = chartSeries?.length ? chartSeries : ['#dc2b3f', '#e8772e', '#f0a63a', '#1ca878', '#3b82f6'];
  const statusColor = deal.status === 'Won' ? '#1ca878' : deal.status === 'Lost' ? '#dc2b3f' : (palette[0] || theme.palette.primary.main);
  const winProb = Number(deal.winProbability || 10);
  const weightedVal = Math.round(Number(deal.dealValue || 0) * (winProb / 100));
  const closeDateObj = deal.expectedCloseDate ? dayjs(deal.expectedCloseDate) : null;
  const daysToClose = closeDateObj ? closeDateObj.diff(dayjs().startOf('day'), 'day') : null;
  const dealInitials = (deal.customerName || deal.dealName || 'DL').split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const ownerInitials = (deal.dealOwnerName || 'UN').split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2.5, md: 3 } }}>
      {/* ── Basalt Hero Header (.basalt-hero-detail.dv-head) ── */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', lg: 'flex-end' },
          gap: 2.5,
          mb: 3,
        }}
      >
        <Box>
          <Button
            startIcon={<ArrowBack fontSize="small" />}
            onClick={() => navigate('/ca/crm/deals/list')}
            size="small"
            sx={{ mb: 1.5, px: 1, color: 'text.secondary', fontWeight: 600, '&:hover': { bgcolor: 'action.hover' } }}
          >
            Back to Deals
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25 }}>
            <Box
              sx={{
                width: { xs: 56, sm: 66 },
                height: { xs: 56, sm: 66 },
                borderRadius: '16px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: alpha(statusColor, 0.14),
                color: statusColor,
                border: `2px solid ${alpha(statusColor, 0.25)}`,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 800 }}>
                {dealInitials}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                {deal.dealName}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4, fontWeight: 500 }}>
                {[deal.customerName || 'Direct Account', deal.dealCode, deal.pipelineName || 'Standard Pipeline'].filter(Boolean).join(' • ')}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.7,
                    px: 1.25,
                    py: 0.3,
                    borderRadius: '999px',
                    bgcolor: alpha(statusColor, 0.14),
                    color: statusColor,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                  }}
                >
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: statusColor }} />
                  {deal.stageName || deal.status}
                </Box>
                <Chip
                  label={deal.status}
                  size="small"
                  color={deal.status === 'Won' ? 'success' : deal.status === 'Lost' ? 'error' : 'default'}
                  sx={{ height: 24, fontWeight: 700, fontSize: '0.72rem', borderRadius: '999px' }}
                />
                <Chip
                  label={`${winProb}% Odds`}
                  size="small"
                  variant="outlined"
                  className="basalt-mono"
                  sx={{ height: 24, fontWeight: 700, fontSize: '0.72rem', borderRadius: '999px' }}
                />
              </Box>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button
            variant="outlined"
            startIcon={<Payment />}
            onClick={() => setAdvanceModalOpen(true)}
            size="small"
            sx={{ borderRadius: '10px' }}
          >
            Record Advance
          </Button>
          <Button
            variant="outlined"
            startIcon={<Edit />}
            onClick={() => setEditModalOpen(true)}
            size="small"
            sx={{ borderRadius: '10px' }}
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
                sx={{ borderRadius: '10px' }}
              >
                Mark Lost
              </Button>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setStageModalOpen(true)}
                size="small"
                sx={{ borderRadius: '10px' }}
              >
                Move Stage
              </Button>
              <Button
                variant="contained"
                color="primary"
                endIcon={<ArrowForward />}
                onClick={handleAdvanceStage}
                size="small"
                sx={{ borderRadius: '10px', fontWeight: 700 }}
              >
                Next Stage
              </Button>
              <Button
                variant="contained"
                color="success"
                startIcon={<CheckCircle />}
                onClick={handleMarkWon}
                size="small"
                sx={{ borderRadius: '10px', fontWeight: 700 }}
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
              sx={{ borderRadius: '10px', fontWeight: 700 }}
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
              sx={{ borderRadius: '10px', fontWeight: 700 }}
            >
              Reopen Deal
            </Button>
          )}
        </Box>
      </Box>

      {/* ── Basalt "Where it stands" Full-Width Standing Card (.dv-card-stand) ── */}
      <Card sx={{ p: 3, mb: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
        <Box sx={{ mb: 2.5 }}>
          <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Where it stands</Typography>
          <Typography variant="body2" color="text.secondary">
            Contract worth, expected close, forecast confidence, and pipeline stage progress.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: '1.3fr 1fr 1fr 1fr' },
            gap: 2.5,
            pb: 3,
            mb: 3,
            borderBottom: `1px solid ${theme.palette.divider}`,
            alignItems: 'center',
          }}
        >
          {/* 1. Worth */}
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
              Worth
            </Typography>
            <Typography sx={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15, mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
              ₹{Number(deal.dealValue || 0).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.4 }}>
              Weighted: <strong>₹{weightedVal.toLocaleString('en-IN')}</strong> • Advance paid: <strong>₹{totalAdvancePaid.toLocaleString('en-IN')}</strong>
            </Typography>
          </Box>

          {/* 2. Closes (Mini Calendar Tile) */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 48,
                height: 52,
                borderRadius: '12px',
                border: `1px solid ${theme.palette.divider}`,
                overflow: 'hidden',
                textAlign: 'center',
                flexShrink: 0,
              }}
            >
              <Box sx={{ bgcolor: alpha(palette[2] || '#f0a63a', 0.18), color: palette[2] || '#d97706', fontSize: '0.65rem', fontWeight: 800, py: 0.25, textTransform: 'uppercase' }}>
                {closeDateObj ? closeDateObj.format('MMM') : 'N/A'}
              </Box>
              <Typography sx={{ fontSize: '1.1rem', fontWeight: 800, lineHeight: 1.7 }} className="basalt-mono">
                {closeDateObj ? closeDateObj.format('DD') : '—'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Closes</Typography>
              <Typography variant="body2" fontWeight={700} className="basalt-mono">
                {closeDateObj ? closeDateObj.format('DD MMM YYYY') : 'Not set'}
              </Typography>
              <Typography variant="caption" color={daysToClose !== null && daysToClose < 0 && deal.status === 'Open' ? 'error.main' : 'text.secondary'}>
                {daysToClose === null
                  ? 'No close date'
                  : daysToClose < 0
                    ? `${Math.abs(daysToClose)}d past due`
                    : daysToClose === 0
                      ? 'Closes today'
                      : `In ${daysToClose} days`}
              </Typography>
            </Box>
          </Box>

          {/* 3. In the forecast (SVG Ring) */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ position: 'relative', width: 54, height: 54, flexShrink: 0 }}>
              <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="60" cy="60" r="50" fill="none" stroke={theme.palette.divider} strokeWidth="10" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  stroke={statusColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray={`${winProb} 100`}
                />
              </svg>
              <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Typography variant="caption" className="basalt-mono" fontWeight={800}>
                  {winProb}%
                </Typography>
              </Box>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>In the forecast</Typography>
              <Typography variant="body2" fontWeight={700}>
                {winProb >= 70 ? 'Commit' : winProb >= 40 ? 'Best case' : 'Pipeline'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Stage confidence
              </Typography>
            </Box>
          </Box>

          {/* 4. Owner */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                bgcolor: alpha(palette[1] || theme.palette.primary.main, 0.16),
                color: palette[1] || theme.palette.primary.main,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '0.85rem',
                flexShrink: 0,
              }}
            >
              {ownerInitials}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>Owner</Typography>
              <Typography variant="body2" fontWeight={700} noWrap>
                {deal.dealOwnerName || 'Unassigned'}
              </Typography>
              <Typography variant="caption" color="text.secondary">Account manager</Typography>
            </Box>
          </Box>
        </Box>

        {/* Stage Journey Track (.dv-steps) */}
        <Box sx={{ display: 'flex', alignItems: 'flex-start', overflowX: 'auto', py: 0.5 }}>
          {(currentPipe?.stages || []).filter(s => !s.isLost).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)).map((st, idx, arr) => {
            const currentOrder = currentPipe?.stages?.find(s => s.id === deal.stageId)?.displayOrder || 0;
            const isCurrent = st.id === deal.stageId;
            const isPassed = deal.status === 'Won' ? true : st.displayOrder < currentOrder;
            const reachedEntry = (deal.stageHistory || []).find(h => h.toStageId === st.id || h.stageName === st.stageName);
            const nodeColor = isCurrent ? (st.stageColor || statusColor) : isPassed ? (palette[3] || '#1ca878') : theme.palette.divider;

            return (
              <Box key={st.id} sx={{ flex: 1, minWidth: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                {idx < arr.length - 1 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 16,
                      left: '50%',
                      width: '100%',
                      height: 4,
                      borderRadius: 4,
                      bgcolor: isPassed ? (palette[3] || '#1ca878') : theme.palette.divider,
                      zIndex: 0,
                    }}
                  />
                )}
                <Box
                  onClick={() => { setSelectedStageId(st.id); setStageModalOpen(true); }}
                  sx={{
                    width: isCurrent ? 36 : 32,
                    height: isCurrent ? 36 : 32,
                    borderRadius: '50%',
                    bgcolor: isPassed || isCurrent ? nodeColor : 'background.paper',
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
                    boxShadow: isCurrent ? `0 0 0 5px ${alpha(nodeColor, 0.18)}` : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isPassed && !isCurrent ? <CheckCircle sx={{ fontSize: 18 }} /> : idx + 1}
                </Box>
                <Typography
                  variant="caption"
                  sx={{
                    mt: 1,
                    fontWeight: isCurrent ? 800 : 600,
                    color: isCurrent ? nodeColor : isPassed ? (palette[3] || '#1ca878') : 'text.secondary',
                    textAlign: 'center',
                  }}
                >
                  {st.stageName}
                </Typography>
                <Typography variant="caption" className="basalt-mono" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
                  {st.winProbability}% Win
                </Typography>
                {reachedEntry?.changedAt && (
                  <Typography variant="caption" className="basalt-mono" color="text.disabled" sx={{ fontSize: '0.64rem' }}>
                    {dayjs(reachedEntry.changedAt).format('MMM D')}
                  </Typography>
                )}
              </Box>
            );
          })}
        </Box>
      </Card>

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
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          variant="rounded"
                          src={p.imageUrl ? getFullAssetUrl(p.imageUrl) : undefined}
                          sx={{
                            width: 40, height: 40, flexShrink: 0,
                            bgcolor: alpha(theme.palette.primary.main, 0.08),
                            color: 'primary.main',
                            border: `1px solid ${theme.palette.divider}`
                          }}
                        >
                          <Inventory2 sx={{ fontSize: 18 }} />
                        </Avatar>
                        <Typography variant="body2" fontWeight={700}>{p.itemName}</Typography>
                      </Box>
                    </TableCell>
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
          <Dialog
            open={prodOpen}
            onClose={() => setProdOpen(false)}
            maxWidth="sm"
            fullWidth
            PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}
          >
            <Box
              sx={{
                background: theme.basalt?.gradActive || `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${alpha(theme.palette.primary.main, 0.85)} 100%)`,
                px: 3, py: 2,
                display: 'flex', alignItems: 'center', justifyContent: 'space-between'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Inventory2 sx={{ color: '#fff', fontSize: 20 }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }}>
                    Add Expected Deal Product
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                    Search catalog products or enter a custom line item
                  </Typography>
                </Box>
              </Box>
              <IconButton onClick={() => setProdOpen(false)} sx={{ color: 'rgba(255,255,255,0.85)' }}>
                <Close />
              </IconButton>
            </Box>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2.25, p: 3 }}>
              <Autocomplete
                freeSolo
                size="small"
                options={catalogProducts}
                loading={productsLoading}
                inputValue={prodForm.itemName}
                onInputChange={(_, newInputValue, reason) => {
                  if (reason === 'input' || reason === 'clear') {
                    setProdForm(p => ({
                      ...p,
                      itemName: newInputValue,
                      ...(reason === 'clear' ? { productId: null, sku: '', imageUrl: '', targetPrice: 0 } : {})
                    }));
                  }
                }}
                onChange={(_, val) => {
                  if (!val) return;
                  if (typeof val === 'string') {
                    setProdForm(p => ({ ...p, productId: null, itemName: val, imageUrl: '' }));
                  } else {
                    setProdForm(p => ({
                      ...p,
                      productId: val.id || null,
                      itemName: val.productName || '',
                      sku: val.sku || '',
                      imageUrl: val.imageUrl || '',
                      targetPrice: Number(val.sellingPrice || val.price || 0)
                    }));
                  }
                }}
                getOptionLabel={(option) => {
                  if (!option) return '';
                  if (typeof option === 'string') return option;
                  return `${option.productName || ''}${option.sku ? ` [${option.sku}]` : ''}`;
                }}
                filterOptions={(options, { inputValue }) => {
                  const q = (inputValue || '').trim().toLowerCase();
                  if (!q) return options;
                  return options.filter(o =>
                    (o.productName || '').toLowerCase().includes(q) ||
                    (o.sku || '').toLowerCase().includes(q)
                  );
                }}
                renderOption={(props, option) => {
                  const { key, ...restProps } = props;
                  return (
                    <Box component="li" key={key || option.id} {...restProps} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', py: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar
                          variant="rounded"
                          src={option.imageUrl ? getFullAssetUrl(option.imageUrl) : undefined}
                          sx={{ width: 34, height: 34, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main' }}
                        >
                          <Inventory2 sx={{ fontSize: 18 }} />
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={700}>{option.productName}</Typography>
                          <Typography variant="caption" color="text.secondary">SKU: {option.sku || 'N/A'}</Typography>
                        </Box>
                      </Box>
                      <Typography variant="body2" fontWeight={800} color="primary.main">
                        ₹{Number(option.sellingPrice || option.price || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  );
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search Catalog Product / Item Name *"
                    placeholder="Type product name or SKU to search..."
                  />
                )}
              />
              <TextField label="SKU" size="small" fullWidth value={prodForm.sku} onChange={e => setProdForm(p => ({ ...p, sku: e.target.value }))} />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
                <TextField label="Expected Qty" type="number" size="small" value={prodForm.expectedQuantity} onChange={e => setProdForm(p => ({ ...p, expectedQuantity: e.target.value }))} />
                <TextField label="Target Price (₹)" type="number" size="small" value={prodForm.targetPrice} onChange={e => setProdForm(p => ({ ...p, targetPrice: e.target.value }))} />
              </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
              <Button variant="outlined" sx={{ borderRadius: 999 }} onClick={() => setProdOpen(false)}>Cancel</Button>
              <Button variant="contained" sx={{ borderRadius: 999 }} onClick={async () => {
                if (!prodForm.itemName.trim()) { toast.error('Item name required'); return; }
                await crmService.saveDealProduct(companyId, id, {
                  productId: prodForm.productId || null,
                  itemName: prodForm.itemName.trim(),
                  sku: prodForm.sku,
                  expectedQuantity: Number(prodForm.expectedQuantity) || 1,
                  unit: prodForm.unit || 'Nos',
                  targetPrice: Number(prodForm.targetPrice) || 0,
                  notes: prodForm.notes || ''
                });
                toast.success('Product added');
                setProdOpen(false);
                setProdForm({ productId: null, itemName: '', sku: '', imageUrl: '', expectedQuantity: 1, unit: 'Nos', targetPrice: 0, notes: '' });
                loadDeal();
              }}>Save Product</Button>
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
        <Card sx={{ p: 3, mb: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
                <StickyNote2 sx={{ color: 'warning.main' }} /> Notes ({leadNotes.length})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {deal.leadId
                  ? 'Synced with originating Lead — notes appear in both places'
                  : 'No linked Lead on this deal'}
              </Typography>
            </Box>
            {deal.leadId && (
              <>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Write a note about this deal… (e.g. discussed pricing, requested sample, follow up pending)"
                  variant="outlined"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  disabled={savingNote}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
                />
                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.5, gap: 1 }}>
                  {newNoteText.trim() && (
                    <Button variant="outlined" onClick={() => setNewNoteText('')} sx={{ borderRadius: 999 }} disabled={savingNote}>
                      Clear
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    startIcon={savingNote ? <CircularProgress size={16} color="inherit" /> : <NoteAdd />}
                    disabled={savingNote || !newNoteText.trim()}
                    sx={{ borderRadius: 999 }}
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
                    {savingNote ? 'Adding…' : 'Add Note'}
                  </Button>
                </Box>
              </>
            )}
          </Box>

          <Divider sx={{ mb: 3 }} />

          {leadNotes.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <StickyNote2 sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="body2" color="text.secondary">
                No notes added yet. Add your first note above.
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {leadNotes.map((n) => (
                <Card
                  key={n.id}
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderRadius: 1,
                    border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
                    bgcolor: alpha(theme.palette.warning.main, 0.03),
                    transition: 'box-shadow 0.2s ease',
                    '&:hover': { boxShadow: `0 4px 16px ${alpha(theme.palette.warning.main, 0.12)}` }
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.7, mb: 1.5, whiteSpace: 'pre-wrap' }}>
                    {n.note || n.noteText}
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{
                        width: 24, height: 24, borderRadius: '4px',
                        bgcolor: alpha(theme.palette.primary.main, 0.12),
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <Person sx={{ fontSize: 13, color: 'primary.main' }} />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {n.createdByName || 'Unknown'}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">•</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {n.createdAt ? dayjs(n.createdAt).format('MMM D, YYYY [at] h:mm A') : ''}
                      </Typography>
                    </Box>
                    {deal.leadId && (
                      <Tooltip title="Delete note">
                        <IconButton
                          size="small"
                          onClick={async () => {
                            try {
                              await crmService.deleteLeadNote(companyId, deal.leadId, n.id);
                              toast.success('Note deleted');
                              const res = await crmService.getLeadById(companyId, deal.leadId);
                              setLeadNotes(res.data?.data?.notes || []);
                            } catch {
                              toast.error('Failed to delete note');
                            }
                          }}
                          sx={{
                            color: 'text.disabled',
                            '&:hover': { color: 'error.main', bgcolor: alpha(theme.palette.error.main, 0.08) }
                          }}
                        >
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Card>
              ))}
            </Box>
          )}
        </Card>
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

      {/* Tab 0: Basalt Bento Overview (matching deal-details.html) */}
      {dealTab === 0 && (
        <Grid container spacing={2.5} sx={{ mb: 3 }}>
          {/* Row 1 Left: Next steps (.dv-card-next) */}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card sx={{ p: 3, height: '100%', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 700, mb: 0.35 }}>Next steps</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Scheduled follow-ups and action items to advance this deal.
              </Typography>
              <CentralFollowUpPanel companyId={companyId} entityType="Deal" entityId={id} customerId={deal.customerId} />
            </Card>
          </Grid>

          {/* Row 1 Right: People (.dv-card-people) */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 700, mb: 0.35 }}>People</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Who decides, who pays and who looks after it.
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1 }}>
                {/* Primary / Account Contact */}
                <Box sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="body2" fontWeight={700}>
                    {deal.contactName || deal.customerName || 'Primary Contact'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {deal.customerName || 'Customer Account'} • Primary
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1.5, mt: 0.75, flexWrap: 'wrap' }}>
                    {(deal.contactMobile || deal.customerMobile) && (
                      <Typography
                        component="a"
                        href={`tel:${deal.contactMobile || deal.customerMobile}`}
                        variant="caption"
                        className="basalt-mono"
                        sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                      >
                        {deal.contactMobile || deal.customerMobile}
                      </Typography>
                    )}
                    {(deal.contactEmail || deal.customerEmail) && (
                      <Typography
                        component="a"
                        href={`mailto:${deal.contactEmail || deal.customerEmail}`}
                        variant="caption"
                        sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                      >
                        {deal.contactEmail || deal.customerEmail}
                      </Typography>
                    )}
                  </Box>
                </Box>

                {/* Additional Stakeholders */}
                {accountContacts.slice(0, 2).map((c) => (
                  <Box key={c.id} sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}` }}>
                    <Typography variant="body2" fontWeight={700}>{c.name || c.contactName}</Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {c.designation || c.role || 'Stakeholder'}
                    </Typography>
                  </Box>
                ))}

                {/* Deal Owner */}
                <Box sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}`, bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <Typography variant="body2" fontWeight={700}>{deal.dealOwnerName || 'Unassigned'}</Typography>
                  <Typography variant="caption" color="text.secondary">Account manager (Our owner)</Typography>
                </Box>
              </Box>
              {deal.customerId && (
                <Button
                  size="small"
                  endIcon={<OpenInNew fontSize="small" />}
                  onClick={() => navigate(`/ca/commerce/customers/${deal.customerId}`)}
                  sx={{ mt: 2, alignSelf: 'flex-start', fontWeight: 700 }}
                >
                  Open Customer 360
                </Button>
              )}
            </Card>
          </Grid>

          {/* Row 2 Left: What it covers (.dv-card-covers) */}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <Box>
                  <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>What it covers</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Products, quantities, and commercial quotations linked to this deal.
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => setDealTab(3)} sx={{ borderRadius: '9px' }}>
                    Manage Products
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate(`/ca/crm/quotes/new?dealId=${deal.id}&customerId=${deal.customerId}`)}
                    sx={{ borderRadius: '9px', fontWeight: 700 }}
                  >
                    Create Quotation
                  </Button>
                </Box>
              </Box>

              {/* Expected Deal Products */}
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.6, mb: 1 }}>
                Expected Products ({dealProducts.length})
              </Typography>
              {dealProducts.length > 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2.5 }}>
                  {dealProducts.slice(0, 4).map((p) => (
                    <Box
                      key={p.id}
                      sx={{
                        p: 1.35,
                        borderRadius: '12px',
                        border: `1px solid ${theme.palette.divider}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1.5,
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                        <Box
                          sx={{
                            width: 40,
                            height: 40,
                            borderRadius: '10px',
                            border: `1px solid ${theme.palette.divider}`,
                            bgcolor: 'background.default',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {p.imageUrl ? (
                            <Box component="img" src={getFullAssetUrl(p.imageUrl)} alt={p.itemName} sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.35 }} />
                          ) : (
                            <Receipt sx={{ fontSize: 18, color: 'text.disabled' }} />
                          )}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>{p.itemName}</Typography>
                          <Typography variant="caption" className="basalt-mono" color="text.secondary">
                            {p.sku || 'No SKU'} • Qty: {p.expectedQuantity} {p.unit || 'Nos'}
                          </Typography>
                        </Box>
                      </Box>
                      <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                        ₹{Number(p.targetPrice || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                  No expected products added yet.
                </Typography>
              )}

              {/* Linked Quotations */}
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.6, mb: 1 }}>
                Quotations ({linkedQuotes.length})
              </Typography>
              {linkedQuotes.length > 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {linkedQuotes.slice(0, 3).map((q) => (
                    <Box
                      key={q.id}
                      onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                      sx={{
                        p: 1.35,
                        borderRadius: '12px',
                        border: `1px solid ${theme.palette.divider}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <Box>
                        <Typography variant="body2" fontWeight={700} color="primary.main">
                          {q.quoteNumber} (Rev {q.revisionNumber || 1})
                        </Typography>
                        <Typography variant="caption" className="basalt-mono" color="text.secondary">
                          {q.status || 'Draft'} • {q.createdAt ? dayjs(q.createdAt).format('DD MMM YYYY') : ''}
                        </Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                        ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No commercial quotation issued yet.
                </Typography>
              )}
            </Card>
          </Grid>

          {/* Row 2 Right: Details (.dv-card-details) */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography sx={{ fontSize: '1.125rem', fontWeight: 700 }}>Details</Typography>
                <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => setEditModalOpen(true)} sx={{ borderRadius: '9px' }}>
                  Edit
                </Button>
              </Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '115px 1fr', rowGap: 1.2, columnGap: 1.5 }}>
                <Typography variant="caption" color="text.secondary">Deal Code</Typography>
                <Typography variant="body2" className="basalt-mono" fontWeight={600}>{deal.dealCode || '—'}</Typography>

                <Typography variant="caption" color="text.secondary">Pipeline</Typography>
                <Typography variant="body2" fontWeight={600}>{deal.pipelineName || 'Standard'}</Typography>

                <Typography variant="caption" color="text.secondary">Expected Close</Typography>
                <Typography variant="body2" className="basalt-mono" fontWeight={600}>
                  {closeDateObj ? closeDateObj.format('DD MMM YYYY') : '—'}
                </Typography>

                <Typography variant="caption" color="text.secondary">Lead Source</Typography>
                <Typography variant="body2" fontWeight={600}>{deal.leadSourceId || 'Manual'}</Typography>

                <Typography variant="caption" color="text.secondary">Created</Typography>
                <Typography variant="body2" className="basalt-mono" fontWeight={600}>
                  {deal.createdAt ? dayjs(deal.createdAt).format('DD MMM YYYY') : '—'}
                </Typography>
              </Box>
              {deal.notes && (
                <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px solid ${theme.palette.divider}` }}>
                  <Typography variant="caption" color="text.secondary" display="block">Notes</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>{deal.notes}</Typography>
                </Box>
              )}
            </Card>
          </Grid>

          {/* Row 3 Left: Activity (.dv-card-activity) */}
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card sx={{ p: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 700, mb: 0.35 }}>Activity</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Stage transitions, notes and timeline events, newest first.
              </Typography>
              {deal.leadId && (
                <Box sx={{ display: 'flex', gap: 1.25, mb: 2.5 }}>
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Add a note synced with this deal & lead..."
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    disabled={savingNote || !newNoteText.trim()}
                    onClick={async () => {
                      setSavingNote(true);
                      try {
                        await crmService.addLeadNote(companyId, deal.leadId, { note: newNoteText.trim() });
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
                    sx={{ borderRadius: '9px', px: 2, flexShrink: 0 }}
                  >
                    {savingNote ? 'Saving...' : 'Add note'}
                  </Button>
                </Box>
              )}
              {(deal.stageHistory?.length || 0) + leadTimeline.length + leadNotes.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  No activity recorded yet.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  {(deal.stageHistory || []).slice(0, 3).map((h, idx) => (
                    <Box key={`ov-st-${idx}`} sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}` }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.35 }}>
                        <Typography variant="body2" fontWeight={700}>
                          {h.fromStageName ? `${h.fromStageName} → ` : ''}{h.toStageName}
                        </Typography>
                        <Typography variant="caption" className="basalt-mono" color="text.secondary">
                          {h.createdAt ? dayjs(h.createdAt).format('MMM D, h:mm A') : ''}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        Stage transition • {h.changedByName || 'System'}{h.remarks ? ` — ${h.remarks}` : ''}
                      </Typography>
                    </Box>
                  ))}
                  {leadNotes.slice(0, 3).map((n) => (
                    <Box key={`ov-nt-${n.id}`} sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}` }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.35 }}>
                        <Typography variant="body2" fontWeight={700}>{n.createdByName || 'Team Note'}</Typography>
                        <Typography variant="caption" className="basalt-mono" color="text.secondary">
                          {n.createdAt ? dayjs(n.createdAt).format('MMM D, h:mm A') : ''}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">{n.note || n.noteText}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </Card>
          </Grid>

          {/* Row 3 Right: Files (.dv-card-files) */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
              <Typography sx={{ fontSize: '1.125rem', fontWeight: 700, mb: 0.35 }}>Files &amp; Settlement</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Documents checklist, advance payments &amp; invoices.
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mb: 2 }}>
                <Box sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}`, display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Advance collected</Typography>
                  <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    ₹{totalAdvancePaid.toLocaleString('en-IN')}
                  </Typography>
                </Box>
                <Box sx={{ p: 1.5, borderRadius: '12px', border: `1px solid ${theme.palette.divider}`, display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Linked invoices</Typography>
                  <Typography variant="body2" className="basalt-mono" fontWeight={800}>
                    {linkedInvoices.length}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ mt: 'auto', display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button fullWidth variant="outlined" size="small" onClick={() => setDealTab(5)} sx={{ borderRadius: '9px' }}>
                  Manage Documents
                </Button>
              </Box>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Quotations (4) & Invoices (6) */}
      {[4, 6].includes(dealTab) && (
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
                  <TableHead sx={{ bgcolor: 'action.hover' }}>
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

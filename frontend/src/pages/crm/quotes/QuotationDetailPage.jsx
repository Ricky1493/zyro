import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Chip, Alert,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Grid, Divider, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Tooltip, FormControl, InputLabel, Select, MenuItem,
  useTheme, alpha
} from '@mui/material';
import {
  ArrowBack, Print, Share, WhatsApp, ContentCopy, History, CheckCircle,
  Add, OpenInNew, Receipt, VerifiedUser, Check
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import CentralFollowUpPanel from '../../../components/crm/CentralFollowUpPanel';
import DocumentChecklistPanel from '../../../components/crm/DocumentChecklistPanel';
import { companyService } from '../../../services/apiServices';
import { getFullAssetUrl } from '../../../services/api';

function numberToWordsINR(num) {
  if (!num || isNaN(num) || num <= 0) return 'Zero Rupees Only';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const inWords = (n) => {
    if (n < 20) return a[n];
    const digit = n % 10;
    return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
  };

  const parseSection = (val, label) => {
    if (val === 0) return '';
    let str = '';
    if (val > 99) {
      str += a[Math.floor(val / 100)] + ' Hundred ';
      val %= 100;
    }
    if (val > 0) {
      str += inWords(val) + ' ';
    }
    return str + (label ? label + ' ' : '');
  };

  let whole = Math.floor(num);
  let paise = Math.round((num - whole) * 100);

  let res = '';
  const crore = Math.floor(whole / 10000000);
  whole %= 10000000;
  if (crore > 0) res += parseSection(crore, 'Crore');

  const lakh = Math.floor(whole / 100000);
  whole %= 100000;
  if (lakh > 0) res += parseSection(lakh, 'Lakh');

  const thousand = Math.floor(whole / 1000);
  whole %= 1000;
  if (thousand > 0) res += parseSection(thousand, 'Thousand');

  if (whole > 0) res += parseSection(whole, '');

  res = res.trim() + ' Rupees';
  if (paise > 0) {
    res += ' and ' + inWords(paise) + ' Paise';
  }
  return res.trim() + ' Only';
}

export default function QuotationDetailPage() {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);
  const [companyInfo, setCompanyInfo] = useState(null);
  const [revisions, setRevisions] = useState([]);
  const [workflow, setWorkflow] = useState({ reviews: [], communications: [] });

  // Revise Dialog
  const [reviseModalOpen, setReviseModalOpen] = useState(false);
  const [revising, setRevising] = useState(false);
  const [reviseDiscountPercent, setReviseDiscountPercent] = useState(10);
  const [reviseNotes, setReviseNotes] = useState('Revised quote offering commercial enterprise discount.');

  // Review Dialog
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ reviewStatus: 'Approved', comments: '' });
  const [reviewing, setReviewing] = useState(false);

  // Send / Communication Dialog
  const [sendOpen, setSendOpen] = useState(false);
  const [isNegotiationLog, setIsNegotiationLog] = useState(false);
  const [commForm, setCommForm] = useState({
    channel: 'Email',
    recipient: '',
    subject: '',
    messageSummary: '',
    customerResponse: '',
    negotiationRemarks: '',
    markAsNegotiation: false
  });
  const [sending, setSending] = useState(false);

  // Compare Revisions Dialog
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareRevId, setCompareRevId] = useState('');

  const loadQuote = async () => {
    setLoading(true);
    try {
      const res = await crmService.getQuotationById(companyId, id);
      const data = res.data?.data || res.data || null;
      setQuote(data);

      const targetCompanyId = data?.companyId || companyId;
      if (targetCompanyId) {
        try {
          const compRes = await companyService.getById(targetCompanyId);
          const comp = compRes.data?.data || compRes.data || null;
          if (comp) setCompanyInfo(comp);
        } catch (e) {
          console.warn('Company detail fallback:', e);
        }
      }

      if (data?.id) {
        const [revRes, wfRes] = await Promise.all([
          crmService.getQuotationRevisions(companyId, data.id),
          crmService.getQuoteWorkflow(companyId, data.id).catch(() => ({ data: { data: { reviews: [], communications: [] } } }))
        ]);
        const revList = revRes.data?.data || revRes.data || [];
        setRevisions(Array.isArray(revList) ? revList : []);
        setWorkflow(wfRes.data?.data || { reviews: [], communications: [] });
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load quotation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuote();
  }, [companyId, id]);

  const copyPublicLink = () => {
    if (!quote?.publicToken) return;
    const url = `${window.location.origin}/quote/${quote.publicToken}`;
    navigator.clipboard.writeText(url);
    toast.success('Public Proposal link copied to clipboard! 📋');
  };

  const shareWhatsApp = () => {
    if (!quote) return;
    const url = `${window.location.origin}/quote/${quote.publicToken}`;
    const text = encodeURIComponent(
      `Hello! Please review commercial quotation #${quote.quoteNumber} (Rev ${quote.revisionNumber}) for ₹${Number(quote.grandTotal).toLocaleString('en-IN')}.\nReview & Accept online: ${url}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleCreateRevision = async () => {
    setRevising(true);
    try {
      const disc = Number(reviseDiscountPercent) || 0;
      const revisedItems = (quote.items || []).map(it => ({
        ...it,
        discountPercent: disc
      }));
      const payload = {
        validUntil: quote.validUntil || new Date(Date.now() + 30 * 86400000).toISOString(),
        termsConditions: quote.termsConditions,
        paymentTerms: quote.paymentTerms,
        deliveryTerms: quote.deliveryTerms,
        warrantyTerms: quote.warrantyTerms,
        additionalDiscount: quote.additionalDiscount || 0,
        shippingCharges: quote.shippingCharges || 0,
        otherCharges: quote.otherCharges || 0,
        items: revisedItems,
        revisionReason: reviseNotes,
        revisionRemarks: reviseNotes
      };
      const res = await crmService.reviseQuotation(companyId, quote.id, payload);
      const newQuoteId = res.data?.data?.id || res.data?.id || res.data?.data;
      toast.success('New revision created successfully!');
      setReviseModalOpen(false);
      navigate(`/ca/crm/quotes/${newQuoteId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create revision');
    } finally {
      setRevising(false);
    }
  };

  const handleSubmitForReview = async () => {
    try {
      await crmService.submitQuoteForReview(companyId, quote.id);
      toast.success('Quotation submitted for internal review');
      loadQuote();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit for review');
    }
  };

  const handleReviewSubmit = async () => {
    setReviewing(true);
    try {
      await crmService.reviewQuotation(companyId, quote.id, reviewForm);
      toast.success(`Quotation marked as ${reviewForm.reviewStatus}`);
      setReviewOpen(false);
      loadQuote();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Review failed');
    } finally {
      setReviewing(false);
    }
  };

  const openSendModal = (negotiationOnly = false) => {
    setIsNegotiationLog(negotiationOnly);
    setCommForm({
      channel: 'Email',
      recipient: quote.customerEmail || quote.customerMobile || '',
      subject: `Commercial Proposal #${quote.quoteNumber} (Rev ${quote.revisionNumber})`,
      messageSummary: negotiationOnly ? '' : `Shared commercial proposal #${quote.quoteNumber} for review.`,
      customerResponse: '',
      negotiationRemarks: '',
      markAsNegotiation: negotiationOnly
    });
    setSendOpen(true);
  };

  const handleSendOrLogComm = async () => {
    setSending(true);
    try {
      if (isNegotiationLog) {
        await crmService.recordQuoteCommunication(companyId, quote.id, commForm);
        toast.success('Customer communication logged');
      } else {
        await crmService.sendQuotation(companyId, quote.id, commForm);
        toast.success('Quotation sent and locked');
      }
      setSendOpen(false);
      loadQuote();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSending(false);
    }
  };

  const handleApproveDiscount = async () => {
    try {
      await crmService.updateQuotationStatus(companyId, quote.id, {
        status: 'Approved',
        notes: 'Commercial discount approved by Senior Management'
      });
      toast.success('Commercial discount approved successfully! 🎯');
      loadQuote();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve discount');
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 6, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading proposal details...</Typography>
      </Box>
    );
  }

  if (!quote) {
    return (
      <Box sx={{ p: 6, textAlign: 'center' }}>
        <Typography variant="h6">Quotation not found.</Typography>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/crm/quotes')} sx={{ mt: 2 }}>
          Back to Quotations
        </Button>
      </Box>
    );
  }

  const compName = quote?.companyName?.trim() || companyInfo?.companyName?.trim() || user?.companyName?.trim() || user?.company_name?.trim() || 'Gabriel India';
  const compLogo = quote?.companyLogo || companyInfo?.logoUrl || user?.companyLogo || user?.company_logo;
  const compAddress = quote?.companyAddress || companyInfo?.address || user?.companyAddress;
  const compGstin = quote?.companyGstin || companyInfo?.gstin || user?.gstin || '07AABCG1234F1Z5';
  const compEmail = quote?.companyEmail || companyInfo?.email || user?.companyEmail;
  const compMobile = quote?.companyMobile || companyInfo?.mobile || user?.companyMobile;
  const compWebsite = quote?.companyWebsite || companyInfo?.websiteUrl;

  const creatorName = quote?.createdByName || user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Ritesh Gautam';
  const creatorDesignation = quote?.creatorDesignation || user?.designation || user?.roleName || 'Company Admin';
  const creatorDepartment = quote?.creatorDepartment || user?.department || 'Administration';
  const creatorEmail = quote?.creatorEmail || user?.email || 'ritesh@way2webworld.com';
  const creatorMobile = quote?.creatorMobile || user?.mobile || companyInfo?.mobile || '7505363673';

  return (
    <Box sx={{ p: { xs: 1.5, md: 2.5 } }}>
      {/* Print Specific CSS */}
      <style>{`
        @media print {
          body, html {
            background: #fff !important;
            padding: 0 !important;
            margin: 0 !important;
            font-size: 11px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          nav, aside, header, .no-print, .MuiDrawer-root, .MuiAppBar-root {
            display: none !important;
          }
          #printable-quotation {
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
          }
          @page {
            size: A4 portrait;
            margin: 8mm 10mm;
          }
          .print-two-col {
            display: flex !important;
            flex-direction: row !important;
            gap: 16px !important;
            width: 100% !important;
          }
          .print-col-half {
            flex: 1 !important;
            width: 50% !important;
          }
          .print-col-terms {
            flex: 1.25 !important;
            width: 56% !important;
          }
          .print-col-summary {
            flex: 1 !important;
            width: 44% !important;
          }
          .print-avoid-break {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
        }
      `}</style>

      <Box className="no-print">
        <PageHeader
          title={`Quotation ${quote.quoteNumber} (Rev ${quote.revisionNumber})`}
          subtitle={`Associated Deal #${quote.dealId} • Status: ${quote.status}`}
          action={
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                startIcon={<ArrowBack />}
                onClick={() => navigate('/ca/crm/quotes')}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                Back
              </Button>
              <Button
                variant="outlined"
                color="success"
                startIcon={<WhatsApp />}
                onClick={shareWhatsApp}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                WhatsApp
              </Button>
              <Button
                variant="outlined"
                startIcon={<ContentCopy />}
                onClick={copyPublicLink}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                Copy Link
              </Button>
              <Button
                variant="contained"
                color="warning"
                startIcon={<History />}
                onClick={() => setReviseModalOpen(true)}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                Create Revision
              </Button>
              {(quote.status === 'Draft' || quote.status === 'Changes Required') && (
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={handleSubmitForReview}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Submit for Review
                </Button>
              )}
              {(quote.status === 'Pending Review' || quote.status === 'PendingApproval') && (
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={<Check />}
                  onClick={() => setReviewOpen(true)}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Review / Approve
                </Button>
              )}
              {(quote.status === 'Draft' || quote.status === 'Approved') && (
                <Button
                  variant="contained"
                  color="info"
                  onClick={() => openSendModal(false)}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Send to Client
                </Button>
              )}
              {['Sent', 'Viewed', 'Negotiation'].includes(quote.status) && (
                <Button
                  variant="outlined"
                  color="info"
                  onClick={() => openSendModal(true)}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Log Negotiation
                </Button>
              )}
              {revisions.length > 1 && (
                <Button
                  variant="outlined"
                  onClick={() => {
                    const other = revisions.find(r => r.id !== quote.id);
                    setCompareRevId(other ? other.id : '');
                    setCompareOpen(true);
                  }}
                  size="small"
                  sx={{ borderRadius: 1 }}
                >
                  Compare Revisions
                </Button>
              )}
              <Button
                variant="contained"
                color="success"
                startIcon={<Receipt />}
                onClick={() => navigate(`/ca/billing/sales/new?quoteId=${quote.id}&dealId=${quote.dealId || ''}&customerId=${quote.customerId || ''}`)}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                Generate Invoice
              </Button>
              <Button
                variant="contained"
                startIcon={<Print />}
                onClick={() => window.print()}
                size="small"
                sx={{ borderRadius: 1 }}
              >
                Print / PDF
              </Button>
            </Box>
          }
        />
      </Box>

      {/* High Discount Warning & Approval */}
      {Number(quote.discountPercent) > 15 && quote.status !== 'Approved' && quote.status !== 'Accepted' && (
        <Alert
          severity="warning"
          className="no-print"
          sx={{ mb: 3, fontWeight: 700 }}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<Check />}
              variant="outlined"
              onClick={handleApproveDiscount}
              sx={{ borderRadius: 1 }}
            >
              Approve Discount
            </Button>
          }
        >
          Special Commercial Discount ({quote.discountPercent}%) exceeds standard 15% sales rep limit. Senior Manager / Director Approval Required.
        </Alert>
      )}

      {/* Proposal Acceptance / Order Won Banner */}
      {quote.status === 'Accepted' && (
        <Alert
          severity="success"
          icon={<CheckCircle fontSize="inherit" />}
          className="no-print"
          sx={{ mb: 3, fontWeight: 700 }}
        >
          Customer Digitally Accepted This Proposal! Converted into Confirmed Sales Order. Deal Won!
        </Alert>
      )}

      {/* Main Printable Proposal Card */}
      <Card id="printable-quotation" sx={{ p: { xs: 2, md: 3.5 }, mb: 3, borderRadius: 1.5, border: '1px solid #e2e8f0' }}>
        {/* Header Block */}
        <Box sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: { xs: 'wrap', md: 'nowrap' },
          gap: 2.5,
          pb: 2.5,
          borderBottom: '2.5px solid',
          borderColor: 'primary.main'
        }}>
          {/* Company Identity */}
          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2.5, flex: 1, minWidth: 0 }}>
            {compLogo && (
              <Box
                component="img"
                src={getFullAssetUrl(compLogo)}
                alt={compName || 'Company Logo'}
                sx={{
                  maxHeight: 70,
                  maxWidth: 160,
                  objectFit: 'contain',
                  borderRadius: 1,
                  bgcolor: '#fff',
                  p: 0.5,
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                }}
              />
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" fontWeight={900} color="primary.main" sx={{ letterSpacing: -0.5, lineHeight: 1.15 }}>
                COMMERCIAL PROPOSAL
              </Typography>
              <Typography variant="h6" fontWeight={800} color="text.primary" sx={{ mt: 0.5 }}>
                {compName}
              </Typography>
              {compAddress && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3, lineHeight: 1.4 }}>
                  {compAddress}
                </Typography>
              )}
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 0.8, alignItems: 'center' }}>
                {compGstin && (
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.dark', bgcolor: alpha(theme.palette.primary.main, 0.08), px: 1, py: 0.25, borderRadius: 0.5 }}>
                    GSTIN: {compGstin}
                  </Typography>
                )}
                {compEmail && (
                  <Typography variant="caption" color="text.secondary">
                    Email: {compEmail}
                  </Typography>
                )}
                {compMobile && (
                  <Typography variant="caption" color="text.secondary">
                    Phone: {compMobile}
                  </Typography>
                )}
                {compWebsite && (
                  <Typography variant="caption" color="text.secondary">
                    Web: {compWebsite}
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>

          {/* Proposal Reference Metadata Badge Panel */}
          <Box sx={{
            bgcolor: alpha(theme.palette.primary.main, 0.03),
            p: 1.5,
            borderRadius: 1,
            border: '1px solid #e2e8f0',
            minWidth: { xs: '100%', sm: 260 },
            textAlign: { xs: 'left', sm: 'right' }
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, gap: 1, mb: 0.8, pb: 0.5, borderBottom: '1px solid #e2e8f0' }}>
              <Typography variant="h6" fontWeight={900} color="primary.main">{quote.quoteNumber}</Typography>
              <Chip label={`Rev ${quote.revisionNumber}`} color="primary" size="small" sx={{ fontWeight: 800, height: 22 }} />
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 0.2 }}>
              <Typography variant="caption" color="text.secondary">Issue Date:</Typography>
              <Typography variant="caption" fontWeight={700}>{new Date(quote.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 0.2 }}>
              <Typography variant="caption" color="text.secondary">Valid Until:</Typography>
              <Typography variant="caption" color="error.main" fontWeight={800}>{quote.validUntil ? new Date(quote.validUntil).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '30 Days'}</Typography>
            </Box>
            {quote.dealCode && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, py: 0.2 }}>
                <Typography variant="caption" color="text.secondary">Deal Ref:</Typography>
                <Typography variant="caption" fontWeight={700}>{quote.dealCode}</Typography>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, pt: 0.6, mt: 0.4, borderTop: '1px dashed #cbd5e1' }}>
              <Typography variant="caption" color="text.secondary">Status:</Typography>
              <Chip
                label={quote.status || 'Draft'}
                size="small"
                variant="outlined"
                color={quote.status === 'Accepted' ? 'success' : quote.status === 'Approved' ? 'primary' : 'default'}
                sx={{ fontWeight: 700, height: 20 }}
              />
            </Box>
          </Box>
        </Box>

        {/* Customer & Prepared By Info Grid (Full Width Side-by-Side Panels) */}
        <Box className="print-two-col print-avoid-break" sx={{ display: 'flex', gap: 2, py: 2, borderBottom: '1px solid', borderColor: 'divider', width: '100%', flexDirection: { xs: 'column', sm: 'row' } }}>
          <Box className="print-col-half" sx={{
            flex: 1,
            minWidth: 0,
            p: 2,
            borderRadius: 1,
            bgcolor: 'action.hover',
            border: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Prepared For (Client Account):
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5, color: 'text.primary' }}>
                {quote.customerName || `Customer Account #${quote.customerId || 'Direct Client'}`}
              </Typography>
              {quote.contactPerson && (
                <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mt: 0.2 }}>
                  Attention: {quote.contactPerson}
                </Typography>
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.2 }}>
                Deal: <strong>{quote.dealName || `Deal #${quote.dealId}`}</strong> {quote.dealCode ? `(${quote.dealCode})` : ''}
              </Typography>
            </Box>
            <Box sx={{ mt: 1.5, pt: 1, borderTop: '1px dashed #cbd5e1' }}>
              {(quote.customerMobile || quote.customerEmail) && (
                <Box sx={{ mb: 0.3 }}>
                  <Typography variant="caption" color="text.secondary" component="div">
                    Contact: <strong>{quote.customerMobile || 'N/A'}</strong> {quote.customerEmail ? `• ${quote.customerEmail}` : ''}
                  </Typography>
                </Box>
              )}
              {quote.customerGstin && (
                <Box>
                  <Typography variant="caption" color="text.secondary" component="div">
                    Tax ID (GSTIN): <strong>{quote.customerGstin}</strong>
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>

          <Box className="print-col-half" sx={{
            flex: 1,
            minWidth: 0,
            p: 2,
            borderRadius: 1,
            bgcolor: 'action.hover',
            border: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Prepared By (Issuing Representative):
              </Typography>
              <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5, color: 'text.primary' }}>
                {creatorName}
              </Typography>
              <Typography variant="body2" fontWeight={700} color="primary.main" sx={{ mt: 0.2 }}>
                {creatorDesignation}{creatorDepartment ? ` • ${creatorDepartment}` : ''}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.2 }}>
                Organization: <strong>{compName}</strong>
              </Typography>
            </Box>
            <Box sx={{ mt: 1.5, pt: 1, borderTop: '1px dashed #cbd5e1' }}>
              {(creatorEmail || creatorMobile) && (
                <Box sx={{ mb: 0.3 }}>
                  <Typography variant="caption" color="text.secondary" component="div">
                    Direct Contact: <strong>{creatorEmail || ''}</strong> {creatorEmail && creatorMobile ? '• ' : ''}<strong>{creatorMobile || ''}</strong>
                  </Typography>
                </Box>
              )}
              <Box>
                <Typography variant="caption" color="text.secondary" component="div">
                  Branch / Hub: <strong>{compAddress ? compAddress.split(',')[0] : 'Headquarters'}</strong>
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* Itemized Table */}
        <TableContainer sx={{ my: 2.5, border: '1px solid #e2e8f0', borderRadius: 1 }}>
          <Table sx={{ minWidth: '100%' }}>
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.06) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 800, width: '5%', py: 1.5 }} align="center">#</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '38%', py: 1.5 }}>Item Description & Specifications</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '15%', py: 1.5 }} align="center">SKU Code</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '8%', py: 1.5 }} align="right">Qty</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '12%', py: 1.5 }} align="right">Unit Price (₹)</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '8%', py: 1.5 }} align="right">Disc %</TableCell>
                <TableCell sx={{ fontWeight: 800, width: '14%', py: 1.5 }} align="right">Line Total (₹)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(quote.items || []).map((item, idx) => {
                const itemName = item.productName || item.itemName || item.item_name || item.sku || 'Product Item';
                return (
                  <TableRow key={item.id || idx} sx={{ '&:nth-of-type(even)': { bgcolor: '#fbfcfd' } }}>
                    <TableCell align="center" sx={{ color: 'text.secondary', fontWeight: 600 }}>{idx + 1}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="text.primary">
                        {itemName}
                      </Typography>
                      {item.description && (
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.3, lineHeight: 1.3 }}>
                          {item.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={item.sku || 'GEN'} size="small" variant="outlined" sx={{ fontWeight: 700, fontSize: '0.75rem' }} />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>{item.quantity}</TableCell>
                    <TableCell align="right">₹{Number(item.unitPrice).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right" sx={{ color: item.discountPercent > 0 ? 'error.main' : 'text.secondary', fontWeight: item.discountPercent > 0 ? 700 : 400 }}>
                      {item.discountPercent}%
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800, color: 'text.primary' }}>
                      ₹{Number(item.lineTotal).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Bottom Section: Terms & Conditions on Left, Financial Summary on Right */}
        <Box className="print-two-col print-avoid-break" sx={{ display: 'flex', gap: 2, width: '100%', flexDirection: { xs: 'column', md: 'row' }, my: 2 }}>
          {/* Left Column: Commercial Terms, Dispatch & Remittance */}
          <Box className="print-col-terms" sx={{
            flex: { xs: '1 1 100%', md: '1.25 1 0' },
            minWidth: 0,
            p: 2,
            bgcolor: 'action.hover',
            borderRadius: 1,
            border: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <Box>
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Commercial Terms & Delivery Conditions
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 1, lineHeight: 1.5, color: 'text.primary' }}>
                {quote.termsAndConditions || '1. Payment terms: 50% advance along with purchase order confirmation, balance 50% prior to dispatch.'}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.8, lineHeight: 1.4, color: 'text.secondary', fontSize: '0.8125rem' }}>
                2. Delivery & Transit: Dispatch within 3-5 business days upon advance realization. Standard transit insurance included.
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.8, lineHeight: 1.4, color: 'text.secondary', fontSize: '0.8125rem' }}>
                3. Warranty: Standard manufacturer OEM warranty applies against manufacturing defects.
              </Typography>
            </Box>
            <Box sx={{ mt: 2, pt: 1, borderTop: '1px dashed #cbd5e1' }}>
              <Box sx={{ mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary" component="div">
                  Remittance / Bank Reference: <strong>Electronic NEFT/RTGS Transfer</strong>
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" component="div">
                  For inquiries or adjustments, please quote proposal <strong>{quote.quoteNumber}</strong>.
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Right Column: Complete Financial Ledger & Amount in Words */}
          <Box className="print-col-summary" sx={{
            flex: { xs: '1 1 100%', md: '1 1 0' },
            minWidth: 0,
            p: 2,
            bgcolor: alpha(theme.palette.primary.main, 0.04),
            borderRadius: 1,
            border: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}>
            <Box>
              <Typography variant="caption" fontWeight={800} color="text.secondary" component="div" sx={{ letterSpacing: 0.8, textTransform: 'uppercase', mb: 1 }}>
                Financial Breakdown & Taxes
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">Gross Subtotal:</Typography>
                <Typography variant="body2" fontWeight={700}>₹{Number(quote.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">Discount Applied ({quote.discountPercent || 0}%):</Typography>
                <Typography variant="body2" color="error.main" fontWeight={700}>-₹{Number(quote.discountAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">Taxable Net Amount:</Typography>
                <Typography variant="body2" fontWeight={700}>₹{Number((quote.subtotal || 0) - (quote.discountAmount || 0)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">GST Taxes (18%):</Typography>
                <Typography variant="body2" fontWeight={700}>+₹{Number(quote.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Typography>
              </Box>
              <Divider sx={{ my: 1, borderColor: '#cbd5e1' }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
                <Typography variant="h5" fontWeight={900} color="primary.main">
                  ₹{Number(quote.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Box>
            <Box sx={{ mt: 1.5, pt: 1, borderTop: '1px dashed #cbd5e1' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700} component="div" sx={{ mb: 0.25 }}>
                Amount in Words:
              </Typography>
              <Typography variant="caption" color="text.primary" fontWeight={600} component="div" sx={{ fontStyle: 'italic' }}>
                {numberToWordsINR(Number(quote.grandTotal || 0))}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Signature & Sign-off Block for Print & Formal Authorization */}
        <Box className="print-two-col print-avoid-break" sx={{
          mt: 2.5,
          pt: 2,
          borderTop: '2px dashed #cbd5e1',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          width: '100%',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 2.5
        }}>
          <Box className="print-col-half" sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={800} component="div">
                CLIENT ACCEPTANCE & CONFIRMATION
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" component="div">
                I hereby accept this commercial proposal and approve the specifications and terms.
              </Typography>
            </Box>
            <Box sx={{ width: '100%', maxWidth: 260, height: 36, borderBottom: '1.5px solid #64748b', mt: 2 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', maxWidth: 260, mt: 0.4 }}>
              <Typography variant="caption" color="text.secondary">Authorized Client Signature</Typography>
              <Typography variant="caption" color="text.secondary">Date & Official Stamp</Typography>
            </Box>
          </Box>

          <Box className="print-col-half" sx={{ flex: 1, minWidth: 0, textAlign: { xs: 'left', sm: 'right' } }}>
            <Box sx={{ mb: 0.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={800} component="div">
                FOR {compName.toUpperCase()}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" component="div">
                Authorized Commercial Directorate
              </Typography>
            </Box>
            <Box sx={{ width: '100%', maxWidth: 260, height: 36, borderBottom: '1.5px solid #64748b', mt: 2, ml: { sm: 'auto' } }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', maxWidth: 260, mt: 0.4, ml: { sm: 'auto' } }}>
              <Typography variant="caption" color="text.secondary">Authorized Signatory</Typography>
              <Typography variant="caption" color="text.secondary">Corporate Seal</Typography>
            </Box>
          </Box>
        </Box>
      </Card>

      {/* Revision History Card */}
      {revisions.length > 1 && (
        <Card className="no-print" sx={{ p: 3, borderRadius: 1 }}>
          <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
            Proposal Revision History
          </Typography>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Revision</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Total Value</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Discount %</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {revisions.map(r => (
                  <TableRow key={r.id} hover selected={r.id === quote.id}>
                    <TableCell sx={{ fontWeight: 800 }}>Rev {r.revisionNumber}</TableCell>
                    <TableCell>₹{Number(r.grandTotal).toLocaleString('en-IN')}</TableCell>
                    <TableCell>{r.discountPercent}%</TableCell>
                    <TableCell><Chip label={r.status} size="small" /></TableCell>
                    <TableCell>{new Date(r.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell align="right">
                      {r.id !== quote.id && (
                        <Button size="small" onClick={() => navigate(`/ca/crm/quotes/${r.id}`)}>
                          View
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Revise Modal */}
      <Dialog open={reviseModalOpen} onClose={() => setReviseModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Create New Proposal Revision (Rev {quote.revisionNumber + 1})
        </DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This will clone Proposal #{quote.quoteNumber} as a new revision (Rev {quote.revisionNumber + 1}) with adjusted discounts and commercial parameters while maintaining an audit trail.
          </Typography>
          <TextField
            fullWidth
            type="number"
            label="Adjusted Overall Discount %"
            value={reviseDiscountPercent}
            onChange={(e) => setReviseDiscountPercent(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Revision Notes / Justification"
            value={reviseNotes}
            onChange={(e) => setReviseNotes(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setReviseModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateRevision} disabled={revising}>
            {revising ? 'Cloning Revision...' : 'Generate Revision'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Review & Communication History + Follow-Ups + Documents (No Print) */}
      <Box className="no-print" sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {(workflow.reviews?.length > 0 || workflow.communications?.length > 0) && (
          <Card sx={{ p: 3, borderRadius: 1 }}>
            <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
              Internal Review & Customer Communication History
            </Typography>
            {workflow.reviews?.length > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <Typography variant="caption" fontWeight={800} color="text.secondary">INTERNAL REVIEWS & APPROVALS</Typography>
                {workflow.reviews.map(r => (
                  <Box key={r.id} sx={{ p: 1.5, mt: 1, borderRadius: 1, border: '1px solid #e2e8f0' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Chip label={r.reviewStatus} size="small" color={r.reviewStatus === 'Approved' ? 'success' : r.reviewStatus === 'Rejected' ? 'error' : 'warning'} />
                      <Typography variant="caption" color="text.secondary">{r.reviewerName} • {new Date(r.reviewedAt).toLocaleString()}</Typography>
                    </Box>
                    {r.comments && <Typography variant="body2" sx={{ mt: 0.5 }}>{r.comments}</Typography>}
                  </Box>
                ))}
              </Box>
            )}
            {workflow.communications?.length > 0 && (
              <Box>
                <Typography variant="caption" fontWeight={800} color="text.secondary">CUSTOMER COMMUNICATIONS</Typography>
                {workflow.communications.map(c => (
                  <Box key={c.id} sx={{ p: 1.5, mt: 1, borderRadius: 1, border: '1px solid #e2e8f0' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" fontWeight={700}>{c.channel} → {c.recipient || 'Client'}</Typography>
                      <Typography variant="caption" color="text.secondary">{c.sentByName} • {new Date(c.sentAt).toLocaleString()}</Typography>
                    </Box>
                    {c.messageSummary && <Typography variant="body2" sx={{ mt: 0.5 }}>{c.messageSummary}</Typography>}
                    {c.customerResponse && <Typography variant="caption" color="primary.main" display="block">Response: {c.customerResponse} {c.negotiationRemarks ? `— ${c.negotiationRemarks}` : ''}</Typography>}
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        )}

        <Card sx={{ p: 3, borderRadius: 1 }}>
          <CentralFollowUpPanel companyId={companyId} entityType="Quotation" entityId={quote.id} customerId={quote.customerId} />
        </Card>

        <Card sx={{ p: 3, borderRadius: 1 }}>
          <DocumentChecklistPanel companyId={companyId} entityType="Quotation" entityId={quote.id} customerId={quote.customerId} />
        </Card>
      </Box>

      {/* Review Quotation Dialog */}
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Internal Quotation Review</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Review Decision</InputLabel>
            <Select value={reviewForm.reviewStatus} label="Review Decision" onChange={e => setReviewForm(p => ({ ...p, reviewStatus: e.target.value }))}>
              <MenuItem value="Approved">Approved (Ready for Customer)</MenuItem>
              <MenuItem value="Changes Required">Changes Required</MenuItem>
              <MenuItem value="Rejected">Rejected</MenuItem>
            </Select>
          </FormControl>
          <TextField label="Reviewer Comments" multiline rows={3} fullWidth value={reviewForm.comments} onChange={e => setReviewForm(p => ({ ...p, comments: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setReviewOpen(false)} disabled={reviewing}>Cancel</Button>
          <Button variant="contained" onClick={handleReviewSubmit} disabled={reviewing}>
            {reviewing ? 'Saving...' : 'Submit Review'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Send / Log Communication Dialog */}
      <Dialog open={sendOpen} onClose={() => setSendOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {isNegotiationLog ? 'Log Customer Negotiation / Response' : 'Send Quotation to Customer'}
        </DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Channel</InputLabel>
              <Select value={commForm.channel} label="Channel" onChange={e => setCommForm(p => ({ ...p, channel: e.target.value }))}>
                <MenuItem value="Email">Email</MenuItem>
                <MenuItem value="WhatsApp">WhatsApp</MenuItem>
                <MenuItem value="Phone">Phone</MenuItem>
                <MenuItem value="Meeting">Meeting</MenuItem>
              </Select>
            </FormControl>
            <TextField label="Recipient" size="small" value={commForm.recipient} onChange={e => setCommForm(p => ({ ...p, recipient: e.target.value }))} />
          </Box>
          <TextField label="Subject" size="small" fullWidth value={commForm.subject} onChange={e => setCommForm(p => ({ ...p, subject: e.target.value }))} />
          <TextField label="Message Summary" size="small" multiline rows={2} fullWidth value={commForm.messageSummary} onChange={e => setCommForm(p => ({ ...p, messageSummary: e.target.value }))} />
          {isNegotiationLog && (
            <>
              <TextField label="Customer Response" size="small" fullWidth value={commForm.customerResponse} onChange={e => setCommForm(p => ({ ...p, customerResponse: e.target.value }))} />
              <TextField label="Negotiation Remarks" size="small" multiline rows={2} fullWidth value={commForm.negotiationRemarks} onChange={e => setCommForm(p => ({ ...p, negotiationRemarks: e.target.value }))} />
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSendOpen(false)} disabled={sending}>Cancel</Button>
          <Button variant="contained" onClick={handleSendOrLogComm} disabled={sending}>
            {sending ? 'Saving...' : isNegotiationLog ? 'Save Log' : 'Mark Sent & Log'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Compare Revisions Dialog */}
      <Dialog open={compareOpen} onClose={() => setCompareOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Compare Proposal Revisions</DialogTitle>
        <DialogContent dividers>
          <FormControl size="small" sx={{ minWidth: 260, mb: 2 }}>
            <InputLabel>Compare Current (Rev {quote.revisionNumber}) With</InputLabel>
            <Select
              value={compareRevId}
              label={`Compare Current (Rev ${quote.revisionNumber}) With`}
              onChange={e => setCompareRevId(e.target.value)}
            >
              {revisions.filter(r => r.id !== quote.id).map(r => (
                <MenuItem key={r.id} value={r.id}>
                  Rev {r.revisionNumber} — ₹{Number(r.grandTotal).toLocaleString('en-IN')} ({r.status})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {(() => {
            const other = revisions.find(r => r.id === compareRevId);
            if (!other) return <Typography color="text.secondary">Select a revision to compare.</Typography>;
            return (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800 }}>Metric</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Current (Rev {quote.revisionNumber})</TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>Compared (Rev {other.revisionNumber})</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow><TableCell>Status</TableCell><TableCell>{quote.status}</TableCell><TableCell>{other.status}</TableCell></TableRow>
                    <TableRow><TableCell>Subtotal</TableCell><TableCell>₹{Number(quote.subtotal).toLocaleString('en-IN')}</TableCell><TableCell>₹{Number(other.subtotal).toLocaleString('en-IN')}</TableCell></TableRow>
                    <TableRow><TableCell>Discount</TableCell><TableCell>₹{Number(quote.discountAmount).toLocaleString('en-IN')}</TableCell><TableCell>₹{Number(other.discountAmount).toLocaleString('en-IN')}</TableCell></TableRow>
                    <TableRow><TableCell>Tax</TableCell><TableCell>₹{Number(quote.taxAmount).toLocaleString('en-IN')}</TableCell><TableCell>₹{Number(other.taxAmount).toLocaleString('en-IN')}</TableCell></TableRow>
                    <TableRow><TableCell sx={{ fontWeight: 800 }}>Grand Total</TableCell><TableCell sx={{ fontWeight: 800 }}>₹{Number(quote.grandTotal).toLocaleString('en-IN')}</TableCell><TableCell sx={{ fontWeight: 800 }}>₹{Number(other.grandTotal).toLocaleString('en-IN')}</TableCell></TableRow>
                    <TableRow><TableCell>Revision Reason</TableCell><TableCell>{quote.revisionReason || '—'}</TableCell><TableCell>{other.revisionReason || '—'}</TableCell></TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            );
          })()}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCompareOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Grid, Divider, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Tooltip, useTheme, alpha
} from '@mui/material';
import {
  ArrowBack, Print, Share, WhatsApp, ContentCopy, History, CheckCircle,
  Add, OpenInNew, Receipt, VerifiedUser
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';

export default function QuotationDetailPage() {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);
  const [revisions, setRevisions] = useState([]);

  // Revise Dialog
  const [reviseModalOpen, setReviseModalOpen] = useState(false);
  const [revising, setRevising] = useState(false);
  const [reviseDiscountPercent, setReviseDiscountPercent] = useState(10);
  const [reviseNotes, setReviseNotes] = useState('Revised quote offering commercial enterprise discount.');

  const loadQuote = async () => {
    setLoading(true);
    try {
      const res = await crmService.getQuotationById(companyId, id);
      const data = res.data?.data || res.data || null;
      setQuote(data);

      if (data?.id) {
        const revRes = await crmService.getQuotationRevisions(companyId, data.id);
        const revList = revRes.data?.data || revRes.data || [];
        setRevisions(Array.isArray(revList) ? revList : []);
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
      const payload = {
        discountPercent: Number(reviseDiscountPercent),
        notes: reviseNotes
      };
      const res = await crmService.reviseQuotation(companyId, quote.id, payload);
      const newQuoteId = res.data?.data || res.data;
      toast.success('New revision created successfully! 🚀');
      setReviseModalOpen(false);
      navigate(`/ca/crm/quotes/${newQuoteId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create revision');
    } finally {
      setRevising(false);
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

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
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
            >
              Back
            </Button>
            <Button
              variant="outlined"
              color="success"
              startIcon={<WhatsApp />}
              onClick={shareWhatsApp}
              size="small"
            >
              WhatsApp
            </Button>
            <Button
              variant="outlined"
              startIcon={<ContentCopy />}
              onClick={copyPublicLink}
              size="small"
            >
              Copy Link
            </Button>
            <Button
              variant="contained"
              color="warning"
              startIcon={<History />}
              onClick={() => setReviseModalOpen(true)}
              size="small"
            >
              Create Revision
            </Button>
            <Button
              variant="contained"
              startIcon={<Print />}
              onClick={() => window.print()}
              size="small"
            >
              Print
            </Button>
          </Box>
        }
      />

      {/* Proposal Acceptance / Order Won Banner */}
      {quote.status === 'Accepted' && (
        <Alert
          severity="success"
          icon={<CheckCircle fontSize="inherit" />}
          sx={{ mb: 3, fontWeight: 700 }}
        >
          Customer Digitally Accepted This Proposal! Converted into Confirmed Sales Order. Deal Won!
        </Alert>
      )}

      {/* Main Printable Proposal Card */}
      <Card sx={{ p: { xs: 2, md: 4 }, mb: 3, borderRadius: 2 }}>
        {/* Header Block */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2, pb: 3, borderBottom: 2, borderColor: 'primary.main' }}>
          <Box>
            <Typography variant="h4" fontWeight={900} color="primary.main">
              COMMERCIAL PROPOSAL
            </Typography>
            <Typography variant="subtitle1" fontWeight={700} color="text.secondary">
              {quote.companyName?.trim() || user?.companyName?.trim() || user?.company_name?.trim() || 'Way2WebWorld'}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h6" fontWeight={800}>{quote.quoteNumber}</Typography>
            <Chip label={`Revision ${quote.revisionNumber}`} color="primary" size="small" sx={{ fontWeight: 800, mt: 0.5 }} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Date: {new Date(quote.createdAt || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
            </Typography>
            <Typography variant="body2" color="error.main" fontWeight={700}>
              Valid Until: {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '30 Days'}
            </Typography>
          </Box>
        </Box>

        {/* Customer & Deal Info */}
        <Grid container spacing={3} sx={{ py: 3, borderBottom: 1, borderColor: 'divider' }}>
          <Grid item xs={12} sm={6}>
            <Typography variant="caption" color="text.secondary" fontWeight={800}>PREPARED FOR (ACCOUNT):</Typography>
            <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
              {quote.customerName || `Customer Account #${quote.customerId || 'Direct Client'}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Deal: {quote.dealName || `Deal #${quote.dealId}`} {quote.dealCode ? `(${quote.dealCode})` : ''}
            </Typography>
            {quote.customerMobile && (
              <Typography variant="caption" color="text.secondary" display="block">
                Phone: {quote.customerMobile} {quote.customerEmail ? `• ${quote.customerEmail}` : ''}
              </Typography>
            )}
          </Grid>
          <Grid item xs={12} sm={6} sx={{ textAlign: { sm: 'right' } }}>
            <Typography variant="caption" color="text.secondary" fontWeight={800}>PREPARED BY:</Typography>
            <Typography variant="h6" fontWeight={800} sx={{ mt: 0.5 }}>
              {quote.createdByName || user?.fullName || 'Sales Executive'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {quote.companyName?.trim() || user?.companyName?.trim() || user?.company_name?.trim() || 'Way2WebWorld'}
            </Typography>
          </Grid>
        </Grid>

        {/* Itemized Table */}
        <TableContainer sx={{ my: 3 }}>
          <Table>
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.05) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 800 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>Item Description</TableCell>
                <TableCell sx={{ fontWeight: 800 }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 800 }} align="right">Qty</TableCell>
                <TableCell sx={{ fontWeight: 800 }} align="right">Unit Price (₹)</TableCell>
                <TableCell sx={{ fontWeight: 800 }} align="right">Disc %</TableCell>
                <TableCell sx={{ fontWeight: 800 }} align="right">Line Total (₹)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(quote.items || []).map((item, idx) => (
                <TableRow key={item.id || idx}>
                  <TableCell>{idx + 1}</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>{item.productName}</TableCell>
                  <TableCell><Chip label={item.sku || 'GEN'} size="small" variant="outlined" /></TableCell>
                  <TableCell align="right">{item.quantity}</TableCell>
                  <TableCell align="right">₹{Number(item.unitPrice).toLocaleString('en-IN')}</TableCell>
                  <TableCell align="right">{item.discountPercent}%</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800 }}>
                    ₹{Number(item.lineTotal).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Financial Summary */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
          <Box sx={{ width: 340, p: 2, bgcolor: alpha(theme.palette.primary.main, 0.03), borderRadius: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Gross Subtotal:</Typography>
              <Typography variant="body2" fontWeight={700}>₹{Number(quote.subtotal || 0).toLocaleString('en-IN')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Discount Applied ({quote.discountPercent || 0}%):</Typography>
              <Typography variant="body2" color="error.main" fontWeight={700}>-₹{Number(quote.discountAmount || 0).toLocaleString('en-IN')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">GST Taxes:</Typography>
              <Typography variant="body2" fontWeight={700}>+₹{Number(quote.taxAmount || 0).toLocaleString('en-IN')}</Typography>
            </Box>
            <Divider sx={{ my: 1 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
              <Typography variant="h5" fontWeight={900} color="primary.main">
                ₹{Number(quote.grandTotal || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* Terms & Notes */}
        <Box sx={{ p: 2, bgcolor: '#f9fafb', borderRadius: 2 }}>
          <Typography variant="caption" fontWeight={800} color="text.secondary">TERMS & CONDITIONS:</Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
            {quote.termsAndConditions || 'Payment terms: 50% advance, balance before dispatch.'}
          </Typography>
        </Box>
      </Card>

      {/* Revision History Card */}
      {revisions.length > 1 && (
        <Card sx={{ p: 3, borderRadius: 2 }}>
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
    </Box>
  );
}

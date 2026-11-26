import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, TextField, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
  Grid, Divider, CircularProgress, Alert, Paper, Container,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import {
  CheckCircle, Verified, Security, AssignmentTurnedIn, Print,
  Storefront, MonetizationOn, Cancel
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { crmService } from '../../../services/crmServices';
import { getFullAssetUrl } from '../../../services/api';

export default function PublicQuoteAcceptance() {
  const { publicToken } = useParams();

  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);

  // Digital Acceptance / Rejection Form
  const [signerName, setSignerName] = useState('');
  const [signerTitle, setSignerTitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState(null);
  const [rejectedResult, setRejectedResult] = useState(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  useEffect(() => {
    loadPublicQuote();
  }, [publicToken]);

  const loadPublicQuote = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await crmService.getPublicQuotation(publicToken);
      const data = res.data?.data || res.data;
      if (!data) throw new Error('Proposal not found or link expired');
      setQuote(data);
      if (data.status === 'Accepted') {
        setOrderResult({
          message: 'This proposal was digitally accepted and confirmed.',
          orderNumber: 'CONFIRMED'
        });
      } else if (data.status === 'Rejected') {
        setRejectedResult({
          message: 'This proposal was rejected.',
          rejectionReason: data.rejectionReason,
          rejectedByName: data.rejectedByName
        });
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Proposal could not be loaded');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptProposal = async () => {
    if (!signerName.trim()) {
      toast.error('Please enter your full name for digital signature');
      return;
    }
    if (!signerTitle.trim()) {
      toast.error('Please enter your professional designation/title');
      return;
    }

    setSubmitting(true);
    try {
      const res = await crmService.acceptPublicQuotation(publicToken, {
        signerName,
        signerTitle,
        signatureData: `DIGITAL_SIGNATURE:${signerName}|${signerTitle}|${new Date().toISOString()}`
      });
      const data = res.data?.data || res.data || {};
      setOrderResult(data);
      toast.success('Proposal accepted successfully! Sales order generated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to accept proposal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectProposal = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Please enter a reason for rejecting this proposal');
      return;
    }
    setRejecting(true);
    try {
      const res = await crmService.rejectPublicQuotation(publicToken, {
        signerName: signerName.trim() || undefined,
        rejectionReason: rejectionReason.trim()
      });
      const data = res.data?.data || res.data || {};
      setRejectedResult({
        message: data.message || 'Proposal rejected.',
        rejectionReason: data.rejectionReason || rejectionReason.trim(),
        rejectedByName: signerName.trim() || 'Client'
      });
      setRejectOpen(false);
      toast.success('Rejection recorded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject proposal');
    } finally {
      setRejecting(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress size={48} />
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          Loading official proposal document...
        </Typography>
      </Container>
    );
  }

  if (error || !quote) {
    return (
      <Container maxWidth="sm" sx={{ py: 10 }}>
        <Alert severity="error" sx={{ p: 3, borderRadius: 1 }}>
          <Typography variant="h6" fontWeight={800}>Proposal Unavailable</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>{error || 'The requested quotation link is invalid or expired.'}</Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <Box sx={{ bgcolor: '#f3f4f6', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg" sx={{ width: '100%', px: { xs: 2, md: 3 } }}>
        {/* Top Header Card */}
        <Paper elevation={0} sx={{ p: 4, mb: 3, borderRadius: 1, border: '1px solid #e5e7eb' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
              {quote.companyLogo && (
                <Box
                  component="img"
                  src={getFullAssetUrl(quote.companyLogo)}
                  alt={quote.companyName || 'Company Logo'}
                  sx={{
                    maxHeight: 60,
                    maxWidth: 150,
                    objectFit: 'contain',
                    borderRadius: 1,
                    bgcolor: '#fff',
                    p: 0.5,
                    border: '1px solid #e2e8f0'
                  }}
                />
              )}
              <Box>
                <Chip label="OFFICIAL COMMERCIAL PROPOSAL" color="primary" size="small" sx={{ fontWeight: 800, mb: 1 }} />
                <Typography variant="h4" fontWeight={900} color="text.primary">
                  {quote.companyName || 'Gabriel India'}
                </Typography>
                {quote.companyAddress && (
                  <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 450, mt: 0.2 }}>
                    {quote.companyAddress}
                  </Typography>
                )}
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Verified Vendor Portal • Quotation #{quote.quoteNumber} (Rev {quote.revisionNumber})
                </Typography>
              </Box>
            </Box>
            <Box sx={{ textAlign: { sm: 'right' } }}>
              <Typography variant="h5" fontWeight={900} color="primary.main">
                ₹{Number(quote.grandTotal).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </Typography>
              <Typography variant="caption" color="error.main" fontWeight={700} display="block">
                Valid Until: {quote.validUntil ? new Date(quote.validUntil).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '30 Days'}
              </Typography>
              <Button startIcon={<Print />} size="small" onClick={() => window.print()} sx={{ mt: 1 }}>
                Print Proposal
              </Button>
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Line Items Table */}
          <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
            Itemized Goods & Services
          </Typography>
          <TableContainer sx={{ border: '1px solid #e5e7eb', borderRadius: 1 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f9fafb' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 800 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>Description</TableCell>
                  <TableCell sx={{ fontWeight: 800 }}>SKU</TableCell>
                  <TableCell sx={{ fontWeight: 800 }} align="right">Qty</TableCell>
                  <TableCell sx={{ fontWeight: 800 }} align="right">Rate (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 800 }} align="right">Amount (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(quote.items || []).map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>
                      <Typography variant="body2" fontWeight={700}>
                        {item.productName || item.itemName || item.item_name || item.sku || 'Product Item'}
                      </Typography>
                      {item.description && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {item.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell><Chip label={item.sku || 'N/A'} size="small" variant="outlined" /></TableCell>
                    <TableCell align="right">{item.quantity}</TableCell>
                    <TableCell align="right">₹{Number(item.unitPrice).toLocaleString('en-IN')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>
                      ₹{Number(item.lineTotal).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Pricing Summary */}
          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
            <Box sx={{ width: 300, p: 2, bgcolor: '#f9fafb', borderRadius: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">Subtotal:</Typography>
                <Typography variant="body2" fontWeight={700}>₹{Number(quote.subtotal).toLocaleString('en-IN')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">Discount ({quote.discountPercent}%):</Typography>
                <Typography variant="body2" color="error.main" fontWeight={700}>-₹{Number(quote.discountAmount).toLocaleString('en-IN')}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.8 }}>
                <Typography variant="body2" color="text.secondary">GST Tax:</Typography>
                <Typography variant="body2" fontWeight={700}>+₹{Number(quote.taxAmount).toLocaleString('en-IN')}</Typography>
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="h6" fontWeight={800}>Grand Total:</Typography>
                <Typography variant="h6" fontWeight={900} color="primary.main">
                  ₹{Number(quote.grandTotal).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Terms */}
          <Box sx={{ mt: 3, p: 2, bgcolor: '#f9fafb', borderRadius: 1 }}>
            <Typography variant="caption" fontWeight={800} color="text.secondary">COMMERCIAL TERMS & POLICIES</Typography>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5, color: 'text.secondary' }}>
              {quote.termsAndConditions || 'Payment: Net 30 days upon delivery. Warranty as per manufacturer standard.'}
            </Typography>
          </Box>
        </Paper>

        {/* Digital Signature & Acceptance / Rejection Portal Card */}
        {orderResult ? (
          <Paper elevation={0} sx={{ p: 4, borderRadius: 1, bgcolor: '#ecfdf5', border: '1px solid #10b981', textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 60, color: '#059669', mb: 1 }} />
            <Typography variant="h4" fontWeight={900} color="#065f46">
              Quotation Accepted!
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, color: '#047857' }}>
              {orderResult.message || 'Your digital acceptance has been confirmed.'}
            </Typography>
            {orderResult.orderNumber && (
              <Chip
                label={`Sales Order: ${orderResult.orderNumber}`}
                color="success"
                sx={{ mt: 2, py: 2, px: 1, fontSize: '1rem', fontWeight: 800 }}
              />
            )}
            <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
              A copy of the confirmed sales order and quotation agreement has been registered in the system.
            </Typography>
          </Paper>
        ) : rejectedResult ? (
          <Paper elevation={0} sx={{ p: 4, borderRadius: 1, bgcolor: '#fef2f2', border: '1px solid #ef4444', textAlign: 'center' }}>
            <Cancel sx={{ fontSize: 60, color: '#dc2626', mb: 1 }} />
            <Typography variant="h4" fontWeight={900} color="#991b1b">
              Quotation Rejected
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, color: '#b91c1c' }}>
              {rejectedResult.message || 'This proposal was rejected by the client.'}
            </Typography>
            {rejectedResult.rejectionReason && (
              <Box sx={{ mt: 2, p: 2, mx: 'auto', maxWidth: 540, bgcolor: '#fff', borderRadius: 1, border: '1px solid #fecaca', textAlign: 'left' }}>
                <Typography variant="caption" fontWeight={800} color="error.main">
                  REJECTION REASON {rejectedResult.rejectedByName ? `(${rejectedResult.rejectedByName})` : ''}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: 'text.primary' }}>
                  {rejectedResult.rejectionReason}
                </Typography>
              </Box>
            )}
          </Paper>
        ) : (
          <Paper elevation={0} sx={{ p: 4, borderRadius: 1, border: '1px solid #e5e7eb' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Security color="primary" />
              <Typography variant="h6" fontWeight={800}>
                Digital Acceptance & Order Confirmation
              </Typography>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              By signing below and clicking Accept, you confirm authorization to approve this quotation and initiate the sales order. Or you may reject the proposal with a reason.
            </Typography>

            <Grid container spacing={2}>
              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Authorized Signer Full Name"
                  placeholder="e.g. Rahul Sharma"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                />
              </Grid>
              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  size="small"
                  label="Professional Designation / Title"
                  placeholder="e.g. VP Procurement / Director"
                  value={signerTitle}
                  onChange={(e) => setSignerTitle(e.target.value)}
                />
              </Grid>
              <Grid xs={12} sm={8}>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  startIcon={<AssignmentTurnedIn />}
                  onClick={handleAcceptProposal}
                  disabled={submitting}
                  sx={{ py: 1.5, fontWeight: 800, fontSize: '1rem', bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}
                >
                  {submitting ? 'Confirming Acceptance...' : `Accept Proposal & Confirm Order (₹${Number(quote.grandTotal).toLocaleString('en-IN')})`}
                </Button>
              </Grid>
              <Grid xs={12} sm={4}>
                <Button
                  fullWidth
                  variant="outlined"
                  color="error"
                  size="large"
                  startIcon={<Cancel />}
                  onClick={() => setRejectOpen(true)}
                  disabled={submitting}
                  sx={{ py: 1.5, fontWeight: 800, fontSize: '1rem' }}
                >
                  Reject Proposal
                </Button>
              </Grid>
            </Grid>
          </Paper>
        )}

        {/* Rejection Reason Dialog */}
        <Dialog open={rejectOpen} onClose={() => !rejecting && setRejectOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 800 }}>Reject Commercial Proposal</DialogTitle>
          <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Please share your reason for rejecting Quotation #{quote.quoteNumber} so our sales team can revise or assist you.
            </Typography>
            <TextField
              label="Your Name (Optional)"
              size="small"
              fullWidth
              value={signerName}
              onChange={(e) => setSignerName(e.target.value)}
            />
            <TextField
              label="Rejection Reason *"
              multiline
              rows={3}
              fullWidth
              size="small"
              placeholder="e.g. Pricing exceeds budget / Delivery timeline too long / Specification mismatch"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setRejectOpen(false)} disabled={rejecting}>Cancel</Button>
            <Button variant="contained" color="error" onClick={handleRejectProposal} disabled={rejecting}>
              {rejecting ? 'Submitting...' : 'Confirm Rejection'}
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
}

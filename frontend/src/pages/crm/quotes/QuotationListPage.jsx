import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
  TextField, MenuItem, Select, FormControl, InputLabel, CircularProgress,
  Tooltip, Grid, alpha, useTheme
} from '@mui/material';
import {
  Add, Refresh, Search, Receipt, Visibility, Edit, Link, CheckCircle,
  History, Send, ContentCopy, OpenInNew
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';

const STATUS_CONFIG = {
  'Draft':     { color: 'default', label: 'Draft' },
  'Sent':      { color: 'info', label: 'Sent to Client' },
  'Approved':  { color: 'primary', label: 'Internally Approved' },
  'Accepted':  { color: 'success', label: 'Client Accepted (Won)' },
  'Rejected':  { color: 'error', label: 'Rejected' },
  'Expired':   { color: 'warning', label: 'Expired' }
};

export default function QuotationListPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [quotes, setQuotes] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const res = await crmService.getQuotations(companyId, {
        status: statusFilter,
        search
      });
      const data = res.data?.data || res.data || {};
      const list = Array.isArray(data) ? data : (data?.items || []);
      setQuotes(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load quotations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes();
  }, [companyId, statusFilter]);

  const copyPublicLink = (token) => {
    const url = `${window.location.origin}/quote/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Public Proposal link copied to clipboard! 📋');
  };

  const totalValue = quotes.reduce((acc, q) => acc + Number(q.grandTotal || 0), 0);
  const acceptedValue = quotes.filter(q => q.status === 'Accepted').reduce((acc, q) => acc + Number(q.grandTotal || 0), 0);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="CPQ Quotations & Proposals"
        subtitle="Manage configure-price-quote proposals, tiered revisions, discount governance & client acceptance"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => navigate('/ca/crm/quotes/new')}
              size="small"
            >
              Create Quotation
            </Button>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadQuotes}
              size="small"
            >
              Refresh
            </Button>
          </Box>
        }
      />

      {/* KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.05), border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}` }}>
            <Typography variant="caption" color="primary.main" fontWeight={800}>TOTAL PROPOSALS</Typography>
            <Typography variant="h4" fontWeight={900} color="primary.main" sx={{ mt: 0.5 }}>
              {quotes.length}
            </Typography>
            <Typography variant="caption" color="text.secondary">₹{totalValue.toLocaleString('en-IN')} total proposal value</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ p: 2, bgcolor: alpha('#10b981', 0.05), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" color="#059669" fontWeight={800}>ACCEPTED & CONVERTED</Typography>
            <Typography variant="h4" fontWeight={900} color="#059669" sx={{ mt: 0.5 }}>
              {quotes.filter(q => q.status === 'Accepted').length}
            </Typography>
            <Typography variant="caption" color="text.secondary">₹{acceptedValue.toLocaleString('en-IN')} confirmed orders</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card sx={{ p: 2, bgcolor: alpha('#f59e0b', 0.05), border: '1px solid', borderColor: alpha('#f59e0b', 0.2) }}>
            <Typography variant="caption" color="#d97706" fontWeight={800}>PENDING PROPOSALS</Typography>
            <Typography variant="h4" fontWeight={900} color="#d97706" sx={{ mt: 0.5 }}>
              {quotes.filter(q => q.status === 'Sent' || q.status === 'Draft').length}
            </Typography>
            <Typography variant="caption" color="text.secondary">Awaiting customer approval</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Table Card */}
      <Card sx={{ borderRadius: 2 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                label="Status"
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="Draft">Draft</MenuItem>
                <MenuItem value="Sent">Sent</MenuItem>
                <MenuItem value="Accepted">Accepted</MenuItem>
                <MenuItem value="Rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
            <TextField
              size="small"
              placeholder="Search quote # or deal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadQuotes(); }}
              sx={{ width: 220 }}
            />
            <Button variant="contained" size="small" onClick={loadQuotes}>Filter</Button>
          </Box>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading quotations...</Typography>
          </Box>
        ) : quotes.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Receipt sx={{ fontSize: 48, color: 'text.secondary', mb: 1, opacity: 0.5 }} />
            <Typography variant="h6" fontWeight={700}>No Quotations Created Yet</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Generate itemized CPQ quotations with version tracking & approval rules.</Typography>
            <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/crm/quotes/new')}>
              Create First Quotation
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Quote Number & Rev</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Deal & Opportunity</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Grand Total</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Discount %</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Valid Until</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {quotes.map(q => {
                  const cfg = STATUS_CONFIG[q.status] || { color: 'default', label: q.status };
                  return (
                    <TableRow key={q.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={800} color="primary.main">
                          {q.quoteNumber}
                        </Typography>
                        <Chip
                          label={`Rev ${q.revisionNumber || 1}`}
                          size="small"
                          sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, mt: 0.3 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{q.dealTitle || `Deal #${q.dealId}`}</Typography>
                        <Typography variant="caption" color="text.secondary">Account #{q.customerId || 'Direct'}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={800}>
                          ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Subtotal: ₹{Number(q.subtotal || 0).toLocaleString('en-IN')}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${q.discountPercent || 0}%`}
                          size="small"
                          color={q.discountPercent > 25 ? 'error' : q.discountPercent > 10 ? 'warning' : 'default'}
                          sx={{ fontWeight: 800 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip label={cfg.label} size="small" color={cfg.color} sx={{ fontWeight: 700 }} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {q.validUntil ? new Date(q.validUntil).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '30 Days'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                          <Tooltip title="View Proposal Details">
                            <IconButton size="small" color="primary" onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}>
                              <Visibility fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {q.publicToken && (
                            <Tooltip title="Copy Public Acceptance Link">
                              <IconButton size="small" color="secondary" onClick={() => copyPublicLink(q.publicToken)}>
                                <ContentCopy fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Create Revision">
                            <IconButton size="small" color="warning" onClick={() => navigate(`/ca/crm/quotes/${q.id}?action=revise`)}>
                              <History fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
}

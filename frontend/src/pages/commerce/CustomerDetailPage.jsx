import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCustomerDetails } from '../../redux/slices/commerceCustomerSlice';
import { crmService } from '../../services/crmServices';
import {
  Box, Typography, Paper, Grid, Divider, Button, Chip, Tabs, Tab,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Checkbox, FormControlLabel, alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Edit, Person, LocationOn, Add, Handshake, Receipt,
  Description, EventNote, Contacts, TrendingUp, AccountBalanceWallet
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import DealModal from '../crm/deals/DealModal';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const { customerDetail, customerDetailLoading } = useSelector(state => state.commerceCustomer);

  const [tab, setTab] = useState(0);
  const [crmHistory, setCrmHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Quick Deal Modal from Account Details
  const [dealModalOpen, setDealModalOpen] = useState(false);

  // Add Contact Dialog
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [savingContact, setSavingContact] = useState(false);
  const [contactForm, setContactForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    designation: '',
    department: '',
    isPrimary: false
  });

  const loadCrmHistory = () => {
    if (!companyId || !id) return;
    setHistoryLoading(true);
    crmService.getCustomerCrmHistory(companyId, id)
      .then(res => setCrmHistory(res.data?.data || res.data || null))
      .catch(err => console.error('Failed to load customer CRM history', err))
      .finally(() => setHistoryLoading(false));
  };

  useEffect(() => {
    if (companyId && id) {
      dispatch(fetchCustomerDetails({ companyId, id }));
      loadCrmHistory();
    }
  }, [dispatch, companyId, id]);

  const handleSaveContact = async () => {
    if (!contactForm.fullName.trim() || !contactForm.mobile.trim()) {
      toast.error('Full Name and Mobile are required');
      return;
    }
    setSavingContact(true);
    try {
      await crmService.saveAccountContact(companyId, id, {
        customerId: Number(id),
        ...contactForm
      });
      toast.success('Contact added to Account');
      setContactDialogOpen(false);
      setContactForm({ fullName: '', mobile: '', email: '', designation: '', department: '', isPrimary: false });
      loadCrmHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save contact');
    } finally {
      setSavingContact(false);
    }
  };

  if (customerDetailLoading) {
    return (
      <Box sx={{ p: 5, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }
  if (!customerDetail?.customer) return <Box p={3}>Customer not found</Box>;

  const { customer, addresses = [] } = customerDetail;
  const h = crmHistory || {};
  const contacts = h.contacts || [];
  const leads = h.leads || [];
  const deals = h.deals || [];
  const followUps = h.followUps || [];
  const quotations = h.quotations || [];
  const documents = h.documents || [];
  const invoices = h.invoices || [];
  const payments = h.payments || [];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, width: '100%', boxSizing: 'border-box' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/commerce/customers')} sx={{ borderRadius: 999 }}>
            Back
          </Button>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              {customer.customerName || customer.companyName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Account Code: {customer.customerCode} • Account 360° Profile & Transaction History
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<Handshake />}
            onClick={() => {
              const qs = new URLSearchParams({
                customerId: String(id),
                companyName: customer?.companyName || customer?.customerName || '',
                leadName: customer?.primaryContactName || customer?.customerName || '',
                mobile: customer?.mobile || '',
                email: customer?.email || ''
              });
              navigate(`/ca/crm/leads/new?${qs.toString()}`);
            }}
            sx={{ borderRadius: 999, fontWeight: 700 }}
          >
            New Deal
          </Button>
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={() => setContactDialogOpen(true)}
            sx={{ borderRadius: 999 }}
          >
            Add Contact
          </Button>
          <Button
            variant="outlined"
            startIcon={<Edit />}
            onClick={() => navigate(`/ca/commerce/customers/${id}/edit`)}
            sx={{ borderRadius: 999 }}
          >
            Edit Account
          </Button>
        </Box>
      </Box>

      {/* Account 360 KPI Strip */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 3 }}>
        {[
          { label: 'Won Deal Value', value: h.totalWonDealValue || 0, color: theme.palette.success.main, icon: <Handshake /> },
          { label: 'Total Invoiced', value: h.totalInvoicedAmount || 0, color: theme.palette.primary.main, icon: <Receipt /> },
          { label: 'Payments Collected', value: h.totalPaidAmount || 0, color: theme.palette.info.main, icon: <AccountBalanceWallet /> },
          { label: 'Outstanding Receivables', value: h.outstandingReceivables || 0, color: (h.outstandingReceivables || 0) > 0 ? theme.palette.error.main : theme.palette.success.main, icon: <TrendingUp /> }
        ].map((kpi) => (
          <Paper key={kpi.label} sx={{ p: 2, borderRadius: 2, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary">{kpi.label}</Typography>
              <Box sx={{ color: kpi.color }}>{kpi.icon}</Box>
            </Box>
            <Typography variant="h6" fontWeight={900} sx={{ mt: 0.5, color: kpi.color }}>
              ₹{Number(kpi.value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Tabs */}
      <Paper sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label="Overview & Addresses" />
          <Tab label={`Contacts (${contacts.length})`} />
          <Tab label={`Leads (${leads.length})`} />
          <Tab label={`Deals (${deals.length})`} />
          <Tab label={`Follow-ups (${followUps.length})`} />
          <Tab label={`Quotations (${quotations.length})`} />
          <Tab label={`Documents (${documents.length})`} />
          <Tab label={`Invoices & Payments (${invoices.length})`} />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {historyLoading && tab > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={28} />
            </Box>
          )}

          {/* TAB 0: OVERVIEW & ADDRESSES */}
          {tab === 0 && (
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Paper variant="outlined" sx={{ p: 3, height: '100%', borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <Person sx={{ fontSize: 36, color: 'primary.main' }} />
                    <Box>
                      <Typography variant="h6" fontWeight={800}>{customer.customerName}</Typography>
                      <Typography variant="body2" color="text.secondary">{customer.customerCode}</Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={customer.status || 'Active'}
                    color={customer.status === 'Active' ? 'success' : 'default'}
                    size="small"
                    sx={{ mb: 2 }}
                  />
                  <Divider sx={{ mb: 2 }} />
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={700}>Contact Info</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}><b>Mobile:</b> {customer.mobile || 'N/A'}</Typography>
                  {customer.alternateMobile && <Typography variant="body2"><b>Alt Mobile:</b> {customer.alternateMobile}</Typography>}
                  <Typography variant="body2"><b>Email:</b> {customer.email || 'N/A'}</Typography>
                  <Typography variant="body2"><b>Primary Contact:</b> {customer.contactPerson || 'N/A'}</Typography>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" color="text.secondary" fontWeight={700}>Business & Tax</Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}><b>Company:</b> {customer.companyName || customer.customerName || 'N/A'}</Typography>
                  <Typography variant="body2"><b>GSTIN:</b> {customer.gstNumber || 'N/A'}</Typography>
                  <Typography variant="body2"><b>PAN:</b> {customer.panNumber || 'N/A'}</Typography>
                </Paper>
              </Grid>

              <Grid item xs={12} md={8}>
                <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800 }}>
                      <LocationOn color="primary" /> Addresses ({addresses.length})
                    </Typography>
                  </Box>
                  <Divider sx={{ mb: 2 }} />
                  {addresses.length === 0 ? (
                    <Typography color="text.secondary">No addresses found.</Typography>
                  ) : (
                    <Grid container spacing={2}>
                      {addresses.map(addr => (
                        <Grid item xs={12} md={6} key={addr.id}>
                          <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.5 }}>
                            <Box display="flex" justifyContent="space-between" mb={1}>
                              <Typography variant="subtitle2" fontWeight={800}>{addr.addressType}</Typography>
                              <Box>
                                {addr.isDefaultBilling && <Chip label="Billing" size="small" color="primary" sx={{ mr: 0.5, fontSize: '10px' }} />}
                                {addr.isDefaultShipping && <Chip label="Shipping" size="small" color="secondary" sx={{ fontSize: '10px' }} />}
                              </Box>
                            </Box>
                            <Typography variant="body2">{addr.addressLine1}</Typography>
                            {addr.addressLine2 && <Typography variant="body2">{addr.addressLine2}</Typography>}
                            <Typography variant="body2">{addr.city}, {addr.state} {addr.pincode}</Typography>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                              Contact: {addr.contactPerson} ({addr.mobile})
                            </Typography>
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  )}
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* TAB 1: CONTACTS */}
          {tab === 1 && !historyLoading && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={800}>Account Stakeholders & Contacts</Typography>
                <Button size="small" variant="contained" startIcon={<Add />} onClick={() => setContactDialogOpen(true)} sx={{ borderRadius: 999 }}>
                  Add Contact
                </Button>
              </Box>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Designation</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Department</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Mobile</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {contacts.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center">No contacts recorded yet.</TableCell></TableRow>
                    ) : contacts.map(c => (
                      <TableRow key={c.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{c.fullName}</TableCell>
                        <TableCell>{c.designation || '—'}</TableCell>
                        <TableCell>{c.department || '—'}</TableCell>
                        <TableCell>{c.mobile || '—'}</TableCell>
                        <TableCell>{c.email || '—'}</TableCell>
                        <TableCell>{c.isPrimary ? <Chip label="Primary" size="small" color="primary" /> : 'Contact'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* TAB 2: LEADS */}
          {tab === 2 && !historyLoading && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Lead #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Lead Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Source</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Owner</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Created</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {leads.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center">No historical leads linked to this account.</TableCell></TableRow>
                  ) : leads.map(l => (
                    <TableRow key={l.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{l.leadCode}</TableCell>
                      <TableCell>{l.leadName}</TableCell>
                      <TableCell>{l.source || '—'}</TableCell>
                      <TableCell><Chip label={l.status} size="small" /></TableCell>
                      <TableCell>{l.assignedToName || 'Unassigned'}</TableCell>
                      <TableCell>{l.createdAt ? new Date(l.createdAt).toLocaleDateString() : '—'}</TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => navigate(`/ca/crm/leads/${l.id}`)}>View</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 3: DEALS */}
          {tab === 3 && !historyLoading && (
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={800}>Opportunities & Deals</Typography>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<Add />}
                  onClick={() => {
                    const qs = new URLSearchParams({
                      customerId: String(id),
                      companyName: customer?.companyName || customer?.customerName || '',
                      leadName: customer?.primaryContactName || customer?.customerName || '',
                      mobile: customer?.mobile || '',
                      email: customer?.email || ''
                    });
                    navigate(`/ca/crm/leads/new?${qs.toString()}`);
                  }}
                  sx={{ borderRadius: 999 }}
                >
                  Create Deal
                </Button>
              </Box>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Deal #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Deal Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Stage</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Value (₹)</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Owner</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {deals.length === 0 ? (
                      <TableRow><TableCell colSpan={7} align="center">No deals linked to this account yet.</TableCell></TableRow>
                    ) : deals.map(d => (
                      <TableRow key={d.id} hover>
                        <TableCell sx={{ fontWeight: 700 }}>{d.dealCode}</TableCell>
                        <TableCell>{d.dealName}</TableCell>
                        <TableCell>{d.stageName || '—'}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>₹{Number(d.dealValue || 0).toLocaleString('en-IN')}</TableCell>
                        <TableCell>
                          <Chip label={d.status} size="small" color={d.status === 'Won' ? 'success' : d.status === 'Lost' ? 'error' : 'info'} />
                        </TableCell>
                        <TableCell>{d.ownerName || '—'}</TableCell>
                        <TableCell align="right">
                          <Button size="small" onClick={() => navigate(`/ca/crm/deals/${d.id}`)}>Open 360°</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* TAB 4: FOLLOW-UPS */}
          {tab === 4 && !historyLoading && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Lead</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Scheduled / Next</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Outcome</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Remarks</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {followUps.length === 0 ? (
                    <TableRow><TableCell colSpan={5} align="center">No follow-ups recorded.</TableCell></TableRow>
                  ) : followUps.map(f => (
                    <TableRow key={f.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{f.leadName || f.leadCode}</TableCell>
                      <TableCell>{f.followUpType}</TableCell>
                      <TableCell>{f.nextFollowUpDate ? new Date(f.nextFollowUpDate).toLocaleString() : new Date(f.followUpDate).toLocaleString()}</TableCell>
                      <TableCell><Chip label={f.outcomeStatus || 'Pending'} size="small" /></TableCell>
                      <TableCell>{f.remarks || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 5: QUOTATIONS */}
          {tab === 5 && !historyLoading && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Quote #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Revision</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Deal</TableCell>
                    <TableCell sx={{ fontWeight: 700 }} align="right">Grand Total</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {quotations.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center">No quotations issued yet.</TableCell></TableRow>
                  ) : quotations.map(q => (
                    <TableRow key={q.id} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{q.quoteNumber}</TableCell>
                      <TableCell>Rev {q.revisionNumber || 1}</TableCell>
                      <TableCell>{q.dealName || `Deal #${q.dealId}`}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell><Chip label={q.status} size="small" color={q.status === 'Accepted' ? 'success' : 'default'} /></TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}>View</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 6: DOCUMENTS */}
          {tab === 6 && !historyLoading && (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>File Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Uploaded On</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {documents.length === 0 ? (
                    <TableRow><TableCell colSpan={4} align="center">No documents uploaded.</TableCell></TableRow>
                  ) : documents.map(doc => (
                    <TableRow key={doc.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{doc.fileName}</TableCell>
                      <TableCell>{doc.fileType || 'File'}</TableCell>
                      <TableCell>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '—'}</TableCell>
                      <TableCell align="right">
                        <Button size="small" href={doc.fileUrl} target="_blank" rel="noreferrer">Open</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 7: INVOICES & PAYMENTS */}
          {tab === 7 && !historyLoading && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>Invoices ({invoices.length})</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Total</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Paid</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Balance</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Payment Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {invoices.length === 0 ? (
                        <TableRow><TableCell colSpan={7} align="center">No invoices created for this account.</TableCell></TableRow>
                      ) : invoices.map(inv => (
                        <TableRow key={inv.id} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{inv.invoiceNo}</TableCell>
                          <TableCell>{inv.invoiceType}</TableCell>
                          <TableCell>{inv.invoiceDate ? new Date(inv.invoiceDate).toLocaleDateString() : '—'}</TableCell>
                          <TableCell align="right">₹{Number(inv.grandTotal || 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell align="right" sx={{ color: 'success.main', fontWeight: 700 }}>₹{Number(inv.paidAmount || 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell align="right" sx={{ color: Number(inv.balanceAmount || 0) > 0 ? 'error.main' : 'success.main', fontWeight: 700 }}>
                            ₹{Number(inv.balanceAmount || 0).toLocaleString('en-IN')}
                          </TableCell>
                          <TableCell><Chip label={inv.paymentStatus || inv.status} size="small" color={inv.paymentStatus === 'Paid' ? 'success' : 'warning'} /></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>

              <Box>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>Payment Receipts ({payments.length})</Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Invoice #</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Amount</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Mode</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Transaction Ref</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Validation</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {payments.length === 0 ? (
                        <TableRow><TableCell colSpan={6} align="center">No payment receipts recorded.</TableCell></TableRow>
                      ) : payments.map(p => (
                        <TableRow key={p.id} hover>
                          <TableCell sx={{ fontWeight: 700 }}>{p.invoiceNo}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: 'success.main' }}>₹{Number(p.amount || 0).toLocaleString('en-IN')}</TableCell>
                          <TableCell>{p.paymentMode}</TableCell>
                          <TableCell>{p.transactionNumber || '—'}</TableCell>
                          <TableCell><Chip label={p.validationStatus} size="small" color={p.validationStatus === 'Verified' ? 'success' : 'warning'} /></TableCell>
                          <TableCell>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            </Box>
          )}
        </Box>
      </Paper>

      {/* Add Contact Dialog */}
      <Dialog open={contactDialogOpen} onClose={() => setContactDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Add Account Contact</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2.5 }}>
          <TextField label="Full Name *" size="small" fullWidth value={contactForm.fullName} onChange={e => setContactForm(p => ({ ...p, fullName: e.target.value }))} />
          <TextField label="Mobile *" size="small" fullWidth value={contactForm.mobile} onChange={e => setContactForm(p => ({ ...p, mobile: e.target.value }))} />
          <TextField label="Email" size="small" fullWidth value={contactForm.email} onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))} />
          <TextField label="Designation" size="small" fullWidth value={contactForm.designation} onChange={e => setContactForm(p => ({ ...p, designation: e.target.value }))} />
          <TextField label="Department" size="small" fullWidth value={contactForm.department} onChange={e => setContactForm(p => ({ ...p, department: e.target.value }))} />
          <FormControlLabel
            control={<Checkbox checked={contactForm.isPrimary} onChange={e => setContactForm(p => ({ ...p, isPrimary: e.target.checked }))} />}
            label="Set as Primary Account Contact"
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setContactDialogOpen(false)} disabled={savingContact}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveContact} disabled={savingContact}>
            {savingContact ? 'Saving...' : 'Save Contact'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Create Deal Modal pre-linked to this Customer Account */}
      <DealModal
        open={dealModalOpen}
        onClose={() => setDealModalOpen(false)}
        companyId={companyId}
        deal={{ customerId: Number(id), dealName: `${customer.customerName || customer.companyName} - New Deal` }}
        onSuccess={() => { setDealModalOpen(false); loadCrmHistory(); }}
      />
    </Box>
  );
}

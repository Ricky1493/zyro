import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, Select, FormControl,
  InputLabel, Typography, Box, IconButton, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper, Chip, alpha, useTheme, CircularProgress
} from '@mui/material';
import { Add, Delete, Close, MonetizationOn, Business, Person, Timeline, Receipt, OpenInNew } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { crmService } from '../../../services/crmServices';
import api from '../../../services/api';

const LEAD_SOURCES = [
  'IndiaMART', 'TradeIndia', 'Meta Ads', 'Google Ads',
  'Website Direct', 'Referral', 'Cold Call', 'Exhibition / Expo', 'Manual'
];

export default function DealModal({
  open,
  onClose,
  onSuccess,
  companyId,
  deal = null,
  pipelines = [],
  initialPipelineId = null,
  initialStageId = null,
  employees = []
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const isEdit = Boolean(deal?.id);

  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [linkedQuotes, setLinkedQuotes] = useState([]);
  const [quotesLoading, setQuotesLoading] = useState(false);

  const [form, setForm] = useState({
    dealName: '',
    customerId: '',
    contactId: '',
    pipelineId: initialPipelineId || pipelines[0]?.id || 1,
    stageId: initialStageId || pipelines[0]?.stages?.[0]?.id || 1,
    dealValue: 0,
    winProbability: 10,
    expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    dealOwnerId: '',
    leadSourceId: 'Manual',
    remarks: '',
    status: 'Open',
    lossReason: ''
  });

  // Load linked quotations when deal is opened
  useEffect(() => {
    if (open && deal?.id) {
      setQuotesLoading(true);
      crmService.getQuotations(companyId, { dealId: deal.id })
        .then(res => {
          const d = res.data?.data || res.data || [];
          setLinkedQuotes(Array.isArray(d) ? d : (d.items || []));
        })
        .catch(() => setLinkedQuotes([]))
        .finally(() => setQuotesLoading(false));
    } else {
      setLinkedQuotes([]);
    }
  }, [open, deal?.id, companyId]);

  // Load Customers for dropdown
  useEffect(() => {
    if (open) {
      api.get(`/customers/company/${companyId}`)
        .then(res => {
          const list = res.data?.data || res.data || [];
          setCustomers(Array.isArray(list) ? list : []);
        })
        .catch(() => {});
    }
  }, [open, companyId]);

  // Sync form when deal or open changes
  useEffect(() => {
    if (open) {
      if (deal) {
        setForm({
          dealName: deal.dealName || '',
          customerId: deal.customerId || '',
          contactId: deal.contactId || '',
          pipelineId: deal.pipelineId || initialPipelineId || 1,
          stageId: deal.stageId || initialStageId || 1,
          dealValue: deal.dealValue || 0,
          winProbability: deal.winProbability || 10,
          expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : '',
          dealOwnerId: deal.dealOwnerId || '',
          leadSourceId: deal.leadSourceId || 'Manual',
          remarks: deal.remarks || '',
          status: deal.status || 'Open',
          lossReason: deal.lossReason || '',
          items: deal.items || []
        });
      } else {
        const pipe = pipelines.find(p => p.id === initialPipelineId) || pipelines[0];
        const st = pipe?.stages?.find(s => s.id === initialStageId) || pipe?.stages?.[0];
        setForm({
          dealName: '',
          customerId: customers[0]?.id || '',
          contactId: '',
          pipelineId: pipe?.id || 1,
          stageId: st?.id || 1,
          dealValue: 0,
          winProbability: st?.winProbability || 10,
          expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          dealOwnerId: employees[0]?.id || '',
          leadSourceId: 'Manual',
          remarks: '',
          status: 'Open',
          lossReason: '',
          items: []
        });
      }
    }
  }, [open, deal, initialPipelineId, initialStageId, pipelines]);

  // Load Contacts when customer changes
  useEffect(() => {
    if (form.customerId) {
      crmService.getAccountContacts(companyId, form.customerId)
        .then(res => {
          const list = res.data?.data || [];
          setContacts(list);
          if (!form.contactId && list.length > 0) {
            setForm(prev => ({ ...prev, contactId: list[0].id }));
          }
        })
        .catch(() => setContacts([]));
    } else {
      setContacts([]);
    }
  }, [form.customerId, companyId]);

  // Update win probability when stage changes
  const handleStageChange = (e) => {
    const stId = Number(e.target.value);
    const currPipe = pipelines.find(p => p.id === form.pipelineId);
    const st = currPipe?.stages?.find(s => s.id === stId);
    setForm(prev => ({
      ...prev,
      stageId: stId,
      winProbability: st ? st.winProbability : prev.winProbability
    }));
  };

  const handleSubmit = async () => {
    if (!form.dealName.trim()) {
      toast.error('Please enter deal name');
      return;
    }
    if (!form.customerId) {
      toast.error('Please select customer account');
      return;
    }
    if (!form.expectedCloseDate) {
      toast.error('Please select expected close date');
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await crmService.updateDeal(companyId, deal.id, form);
        toast.success('Deal updated successfully! 🚀');
      } else {
        await crmService.createDeal(companyId, form);
        toast.success('New opportunity created successfully! 🎯');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'Failed to save deal');
    } finally {
      setSaving(false);
    }
  };

  const currentPipe = pipelines.find(p => p.id === form.pipelineId) || pipelines[0];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <MonetizationOn sx={{ color: theme.palette.primary.main }} />
          <Typography variant="h6" fontWeight={700}>
            {isEdit ? 'Edit Opportunity / Deal' : 'Create New Opportunity / Deal'}
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small"><Close /></IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <Grid container spacing={2}>
          {/* Deal Name */}
          <Grid xs={12}>
            <TextField
              label="Deal / Opportunity Name"
              placeholder="e.g. Gabriel Gas Charged Shock Absorber Bulk Supply - Bajaj Auto"
              fullWidth
              size="small"
              required
              value={form.dealName}
              onChange={(e) => setForm({ ...form, dealName: e.target.value })}
            />
          </Grid>

          {/* Account / Customer */}
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small" required>
              <InputLabel>Customer / Account</InputLabel>
              <Select
                value={form.customerId}
                label="Customer / Account"
                onChange={(e) => setForm({ ...form, customerId: Number(e.target.value), contactId: '' })}
              >
                {customers.map(c => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.customerName || c.name || `Customer #${c.id}`} ({c.mobile || c.email || 'No phone'})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Primary Contact */}
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Contact Person (Stakeholder)</InputLabel>
              <Select
                value={form.contactId || ''}
                label="Contact Person (Stakeholder)"
                onChange={(e) => setForm({ ...form, contactId: Number(e.target.value) || null })}
              >
                <MenuItem value=""><em>-- None / Account Level --</em></MenuItem>
                {contacts.map(c => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.fullName} ({c.designation || 'Contact'}) - {c.mobile}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Pipeline */}
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small" required>
              <InputLabel>Sales Pipeline</InputLabel>
              <Select
                value={form.pipelineId}
                label="Sales Pipeline"
                onChange={(e) => {
                  const pId = Number(e.target.value);
                  const p = pipelines.find(x => x.id === pId);
                  const firstSt = p?.stages?.[0];
                  setForm({
                    ...form,
                    pipelineId: pId,
                    stageId: firstSt?.id || form.stageId,
                    winProbability: firstSt?.winProbability || 10
                  });
                }}
              >
                {pipelines.map(p => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.pipelineName} {p.isDefault ? '(Default)' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Pipeline Stage */}
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small" required>
              <InputLabel>Current Stage</InputLabel>
              <Select
                value={form.stageId}
                label="Current Stage"
                onChange={handleStageChange}
              >
                {(currentPipe?.stages || []).map(s => (
                  <MenuItem key={s.id} value={s.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '4px', bgcolor: s.stageColor }} />
                      <span>{s.stageName} ({s.winProbability}%)</span>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Deal Value & Win Probability */}
          <Grid xs={12} sm={4}>
            <TextField
              label="Deal Value (₹)"
              type="number"
              fullWidth
              size="small"
              required
              value={form.dealValue}
              onChange={(e) => setForm({ ...form, dealValue: Number(e.target.value) })}
            />
          </Grid>
          <Grid xs={12} sm={4}>
            <TextField
              label="Win Probability (%)"
              type="number"
              fullWidth
              size="small"
              value={form.winProbability}
              onChange={(e) => setForm({ ...form, winProbability: Math.min(100, Math.max(0, Number(e.target.value))) })}
              helperText={`Weighted: ₹${((form.dealValue * form.winProbability) / 100).toLocaleString('en-IN')}`}
            />
          </Grid>
          <Grid xs={12} sm={4}>
            <TextField
              label="Expected Close Date"
              type="date"
              fullWidth
              size="small"
              required
              InputLabelProps={{ shrink: true }}
              value={form.expectedCloseDate}
              onChange={(e) => setForm({ ...form, expectedCloseDate: e.target.value })}
            />
          </Grid>

          {/* Owner & Source */}
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Deal Owner (Sales Rep)</InputLabel>
              <Select
                value={form.dealOwnerId}
                label="Deal Owner (Sales Rep)"
                onChange={(e) => setForm({ ...form, dealOwnerId: Number(e.target.value) })}
              >
                {employees.map(emp => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || `User #${emp.id}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Lead / Acquisition Source</InputLabel>
              <Select
                value={form.leadSourceId}
                label="Lead / Acquisition Source"
                onChange={(e) => setForm({ ...form, leadSourceId: e.target.value })}
              >
                {LEAD_SOURCES.map(s => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Remarks */}
          <Grid xs={12}>
            <TextField
              label="Commercial Terms & Notes"
              multiline
              rows={2}
              fullWidth
              size="small"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              placeholder="Payment terms, delivery schedules, client specifications..."
            />
          </Grid>

          {/* Linked Proposals & Quotations Section */}
          <Grid xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, mt: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Receipt color="primary" fontSize="small" />
                <Typography variant="subtitle2" fontWeight={700}>
                  Linked Proposals & Quotations ({linkedQuotes.length})
                </Typography>
              </Box>
              {deal?.id && (
                <Button
                  size="small"
                  startIcon={<Add />}
                  variant="outlined"
                  onClick={() => {
                    onClose();
                    navigate(`/ca/crm/quotes/new?dealId=${deal.id}&customerId=${form.customerId}`);
                  }}
                  sx={{ borderRadius: 1, textTransform: 'none' }}
                >
                  Create Quotation
                </Button>
              )}
            </Box>

            {quotesLoading ? (
              <Box sx={{ py: 3, textAlign: 'center' }}>
                <CircularProgress size={24} />
              </Box>
            ) : linkedQuotes.length > 0 ? (
              <TableContainer component={Paper} variant="outlined" sx={{ mb: 1, borderRadius: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Quote #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Revision</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Value (₹)</TableCell>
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
                            onClick={() => {
                              onClose();
                              navigate(`/ca/crm/quotes/${q.id}`);
                            }}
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
                  No commercial quotations linked to this deal yet. Pricing, discounts, and line items are managed via Quotations.
                </Typography>
                {deal?.id && (
                  <Button
                    size="small"
                    startIcon={<Add />}
                    variant="contained"
                    onClick={() => {
                      onClose();
                      navigate(`/ca/crm/quotes/new?dealId=${deal.id}&customerId=${form.customerId}`);
                    }}
                    sx={{ mt: 1, borderRadius: 1, textTransform: 'none' }}
                  >
                    + Create First Quotation
                  </Button>
                )}
              </Box>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving...' : isEdit ? 'Update Opportunity' : 'Create Opportunity'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, Grid, MenuItem, Select, FormControl,
  InputLabel, Typography, Box, IconButton, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper, Chip, alpha, useTheme
} from '@mui/material';
import { Add, Delete, Close, MonetizationOn, Business, Person, Timeline } from '@mui/icons-material';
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
  const isEdit = Boolean(deal?.id);

  const [saving, setSaving] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [contacts, setContacts] = useState([]);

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
    lossReason: '',
    items: []
  });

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

  // Line Item Handlers
  const handleAddItem = () => {
    setForm(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          itemName: 'Gabriel Shock Absorber Unit',
          sku: 'GAB-SA-01',
          quantity: 1,
          unitPrice: 2500,
          discountPercent: 0,
          taxPercent: 18,
          totalAmount: 2950
        }
      ]
    }));
  };

  const handleUpdateItem = (index, field, value) => {
    setForm(prev => {
      const items = [...prev.items];
      const it = { ...items[index], [field]: value };
      const qty = Number(it.quantity || 1);
      const price = Number(it.unitPrice || 0);
      const disc = Number(it.discountPercent || 0);
      const tax = Number(it.taxPercent || 0);
      const taxable = qty * price * (1 - disc / 100);
      it.totalAmount = Math.round(taxable * (1 + tax / 100) * 100) / 100;
      items[index] = it;

      // Auto update deal value
      const sumTotal = items.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
      return { ...prev, items, dealValue: sumTotal > 0 ? sumTotal : prev.dealValue };
    });
  };

  const handleRemoveItem = (index) => {
    setForm(prev => {
      const items = prev.items.filter((_, i) => i !== index);
      const sumTotal = items.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
      return { ...prev, items, dealValue: sumTotal > 0 ? sumTotal : prev.dealValue };
    });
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
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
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
          <Grid item xs={12}>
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
          <Grid item xs={12} sm={6}>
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
          <Grid item xs={12} sm={6}>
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
          <Grid item xs={12} sm={6}>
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
          <Grid item xs={12} sm={6}>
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
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: s.stageColor }} />
                      <span>{s.stageName} ({s.winProbability}%)</span>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Deal Value & Win Probability */}
          <Grid item xs={12} sm={4}>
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
          <Grid item xs={12} sm={4}>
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
          <Grid item xs={12} sm={4}>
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
          <Grid item xs={12} sm={6}>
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
          <Grid item xs={12} sm={6}>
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
          <Grid item xs={12}>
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

          {/* Line Items Section */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, mt: 1 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                Products & Quotation Line Items ({form.items.length})
              </Typography>
              <Button size="small" startIcon={<Add />} onClick={handleAddItem} variant="outlined">
                Add Line Item
              </Button>
            </Box>

            {form.items.length > 0 && (
              <TableContainer component={Paper} variant="outlined" sx={{ mb: 1 }}>
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell>Item Name</TableCell>
                      <TableCell width={90}>Qty</TableCell>
                      <TableCell width={110}>Unit Price (₹)</TableCell>
                      <TableCell width={80}>Disc %</TableCell>
                      <TableCell width={80}>GST %</TableCell>
                      <TableCell width={120}>Total (₹)</TableCell>
                      <TableCell width={50}></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {form.items.map((it, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <TextField
                            size="small"
                            fullWidth
                            value={it.itemName}
                            onChange={(e) => handleUpdateItem(idx, 'itemName', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={it.quantity}
                            onChange={(e) => handleUpdateItem(idx, 'quantity', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={it.unitPrice}
                            onChange={(e) => handleUpdateItem(idx, 'unitPrice', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={it.discountPercent}
                            onChange={(e) => handleUpdateItem(idx, 'discountPercent', e.target.value)}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={it.taxPercent}
                            onChange={(e) => handleUpdateItem(idx, 'taxPercent', e.target.value)}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>
                          ₹{(it.totalAmount || 0).toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell>
                          <IconButton size="small" color="error" onClick={() => handleRemoveItem(idx)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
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

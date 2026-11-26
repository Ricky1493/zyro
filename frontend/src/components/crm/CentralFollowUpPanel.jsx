import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  CircularProgress, FormControlLabel, Checkbox, alpha, useTheme
} from '@mui/material';
import { Add, CheckCircle, EventNote } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { crmService } from '../../services/crmServices';

export const CENTRAL_FOLLOWUP_TYPES = [
  'Phone Call', 'Email', 'Meeting', 'WhatsApp', 'Site Visit',
  'Online Meeting', 'Document Follow-up', 'Quotation Follow-up', 'Payment Follow-up', 'Other'
];

export default function CentralFollowUpPanel({ companyId, entityType, entityId, customerId = null }) {
  const theme = useTheme();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    followUpType: 'Phone Call',
    followUpDate: '',
    priority: 'Medium',
    purpose: '',
    expectedOutcome: '',
    remarks: ''
  });

  const [outcomeItem, setOutcomeItem] = useState(null);
  const [savingOutcome, setSavingOutcome] = useState(false);
  const [outcomeForm, setOutcomeForm] = useState({
    outcomeStatus: 'Completed',
    customerResponse: '',
    discussionSummary: '',
    interestLevel: 'High',
    agreedNextAction: '',
    outcomeRemarks: '',
    scheduleNext: false,
    nextFollowUpType: 'Phone Call',
    nextFollowUpDate: '',
    nextRemarks: ''
  });

  const loadFollowUps = async () => {
    if (!companyId || !entityType || !entityId) return;
    setLoading(true);
    try {
      const res = await crmService.getEntityFollowUps(companyId, entityType, entityId);
      setItems(res.data?.data || res.data || []);
    } catch (err) {
      console.error('Failed to load entity follow-ups', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFollowUps();
  }, [companyId, entityType, entityId]);

  const openSchedule = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setForm({
      followUpType: entityType === 'Quotation' ? 'Quotation Follow-up' : 'Phone Call',
      followUpDate: localIso,
      priority: 'Medium',
      purpose: '',
      expectedOutcome: '',
      remarks: ''
    });
    setAddOpen(true);
  };

  const handleSave = async () => {
    if (!form.followUpDate) {
      toast.error('Please choose scheduled date & time');
      return;
    }
    setSaving(true);
    try {
      await crmService.saveEntityFollowUp(companyId, entityType, entityId, {
        entityType,
        entityId: Number(entityId),
        customerId: customerId ? Number(customerId) : null,
        followUpType: form.followUpType,
        followUpDate: new Date(form.followUpDate).toISOString(),
        nextFollowUpDate: new Date(form.followUpDate).toISOString(),
        priority: form.priority,
        purpose: form.purpose,
        expectedOutcome: form.expectedOutcome,
        remarks: form.remarks
      });
      toast.success('Follow-up scheduled');
      setAddOpen(false);
      loadFollowUps();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule follow-up');
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!outcomeForm.customerResponse.trim() || !outcomeForm.discussionSummary.trim()) {
      toast.error('Customer response and discussion summary are required');
      return;
    }
    setSavingOutcome(true);
    try {
      await crmService.updateFollowUpOutcome(companyId, outcomeItem.id, {
        ...outcomeForm,
        nextFollowUpDate: outcomeForm.scheduleNext && outcomeForm.nextFollowUpDate
          ? new Date(outcomeForm.nextFollowUpDate).toISOString()
          : null
      });
      toast.success('Follow-up completed and logged');
      setOutcomeItem(null);
      loadFollowUps();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete follow-up');
    } finally {
      setSavingOutcome(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <EventNote color="primary" />
          <Typography variant="subtitle1" fontWeight={800}>
            {entityType} Follow-Ups ({items.length})
          </Typography>
        </Box>
        <Button size="small" variant="contained" startIcon={<Add />} onClick={openSchedule} sx={{ borderRadius: 999 }}>
          Schedule Follow-Up
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={26} /></Box>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 1.5 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>FU #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Scheduled</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Purpose / Remarks</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No follow-ups scheduled for this {entityType.toLowerCase()} yet.
                  </TableCell>
                </TableRow>
              ) : items.map(f => {
                const isDone = f.outcomeStatus === 'Completed' || f.status === 'Completed';
                const isOverdue = !isDone && new Date(f.followUpDate) < new Date();
                return (
                  <TableRow key={f.id} hover>
                    <TableCell sx={{ fontWeight: 700 }}>{f.followUpNumber || `FU-${f.id}`}</TableCell>
                    <TableCell>{f.followUpType}</TableCell>
                    <TableCell>{new Date(f.followUpDate).toLocaleString()}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{f.purpose || f.remarks || '—'}</Typography>
                      {f.discussionSummary && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          Summary: {f.discussionSummary} ({f.customerResponse})
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={isDone ? 'Completed' : isOverdue ? 'Overdue' : (f.status || 'Scheduled')}
                        color={isDone ? 'success' : isOverdue ? 'error' : 'warning'}
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {!isDone && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="success"
                          startIcon={<CheckCircle />}
                          onClick={() => {
                            setOutcomeItem(f);
                            setOutcomeForm({
                              outcomeStatus: 'Completed',
                              customerResponse: '',
                              discussionSummary: '',
                              interestLevel: 'High',
                              agreedNextAction: '',
                              outcomeRemarks: '',
                              scheduleNext: false,
                              nextFollowUpType: 'Phone Call',
                              nextFollowUpDate: '',
                              nextRemarks: ''
                            });
                          }}
                        >
                          Complete
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Schedule Follow-up Dialog */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Schedule {entityType} Follow-Up</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2.5 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Follow-Up Type</InputLabel>
              <Select value={form.followUpType} label="Follow-Up Type" onChange={e => setForm(p => ({ ...p, followUpType: e.target.value }))}>
                {CENTRAL_FOLLOWUP_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl fullWidth size="small">
              <InputLabel>Priority</InputLabel>
              <Select value={form.priority} label="Priority" onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}>
                {['Low', 'Medium', 'High', 'Urgent'].map(pr => <MenuItem key={pr} value={pr}>{pr}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <TextField
            label="Scheduled Date & Time *"
            type="datetime-local"
            size="small"
            fullWidth
            slotProps={{ inputLabel: { shrink: true } }}
            value={form.followUpDate}
            onChange={e => setForm(p => ({ ...p, followUpDate: e.target.value }))}
          />
          <TextField label="Purpose" size="small" fullWidth value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} />
          <TextField label="Expected Outcome" size="small" fullWidth value={form.expectedOutcome} onChange={e => setForm(p => ({ ...p, expectedOutcome: e.target.value }))} />
          <TextField label="Remarks" size="small" multiline rows={2} fullWidth value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setAddOpen(false)} disabled={saving}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Schedule'}</Button>
        </DialogActions>
      </Dialog>

      {/* Complete Follow-Up Dialog */}
      <Dialog open={Boolean(outcomeItem)} onClose={() => setOutcomeItem(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Complete Follow-Up & Record Outcome</DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2.5 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <TextField
              label="Customer Response *"
              size="small"
              fullWidth
              placeholder="e.g. Interested / Requested Revision"
              value={outcomeForm.customerResponse}
              onChange={e => setOutcomeForm(p => ({ ...p, customerResponse: e.target.value }))}
            />
            <FormControl fullWidth size="small">
              <InputLabel>Customer Interest Level</InputLabel>
              <Select value={outcomeForm.interestLevel} label="Customer Interest Level" onChange={e => setOutcomeForm(p => ({ ...p, interestLevel: e.target.value }))}>
                {['High', 'Medium', 'Low', 'Not Interested'].map(lvl => <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>)}
              </Select>
            </FormControl>
          </Box>
          <TextField
            label="Discussion Summary *"
            size="small"
            multiline
            rows={2}
            fullWidth
            value={outcomeForm.discussionSummary}
            onChange={e => setOutcomeForm(p => ({ ...p, discussionSummary: e.target.value }))}
          />
          <TextField
            label="Agreed Next Action"
            size="small"
            fullWidth
            value={outcomeForm.agreedNextAction}
            onChange={e => setOutcomeForm(p => ({ ...p, agreedNextAction: e.target.value }))}
          />
          <FormControlLabel
            control={<Checkbox checked={outcomeForm.scheduleNext} onChange={e => setOutcomeForm(p => ({ ...p, scheduleNext: e.target.checked }))} />}
            label="Schedule Next Follow-Up Immediately"
          />
          {outcomeForm.scheduleNext && (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Next Type</InputLabel>
                <Select value={outcomeForm.nextFollowUpType} label="Next Type" onChange={e => setOutcomeForm(p => ({ ...p, nextFollowUpType: e.target.value }))}>
                  {CENTRAL_FOLLOWUP_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField
                label="Next Date & Time"
                type="datetime-local"
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
                value={outcomeForm.nextFollowUpDate}
                onChange={e => setOutcomeForm(p => ({ ...p, nextFollowUpDate: e.target.value }))}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOutcomeItem(null)} disabled={savingOutcome}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleComplete} disabled={savingOutcome}>
            {savingOutcome ? 'Saving...' : 'Complete Follow-Up'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

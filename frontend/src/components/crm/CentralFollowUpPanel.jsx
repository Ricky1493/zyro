import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Card, Chip, Dialog, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  CircularProgress, FormControlLabel, Checkbox, IconButton, alpha, useTheme
} from '@mui/material';
import {
  Add, CheckCircle, EventNote, EventRepeat, Close,
  PhoneCallback, Groups, LocationOn, Alarm, Circle, InboxOutlined
} from '@mui/icons-material';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { crmService } from '../../services/crmServices';

export const CENTRAL_FOLLOWUP_TYPES = [
  'Call', 'Meeting', 'Visit', 'Reminder',
  'Phone Call', 'Email', 'WhatsApp', 'Site Visit',
  'Online Meeting', 'Document Follow-up', 'Quotation Follow-up', 'Payment Follow-up', 'Other'
];

const FOLLOWUP_CARDS = [
  { value: 'Call', label: 'Call', Icon: PhoneCallback, color: '#2563eb', bg: '#eff6ff' },
  { value: 'Meeting', label: 'Meeting', Icon: Groups, color: '#7c3aed', bg: '#f5f3ff' },
  { value: 'Visit', label: 'Visit', Icon: LocationOn, color: '#059669', bg: '#ecfdf5' },
  { value: 'Reminder', label: 'Reminder', Icon: Alarm, color: '#d97706', bg: '#fffbeb' },
];

const TYPE_CONFIG = {
  Call: { color: '#2563eb', bg: '#eff6ff', Icon: PhoneCallback },
  'Phone Call': { color: '#2563eb', bg: '#eff6ff', Icon: PhoneCallback },
  Meeting: { color: '#7c3aed', bg: '#f5f3ff', Icon: Groups },
  'Online Meeting': { color: '#7c3aed', bg: '#f5f3ff', Icon: Groups },
  Visit: { color: '#059669', bg: '#ecfdf5', Icon: LocationOn },
  'Site Visit': { color: '#059669', bg: '#ecfdf5', Icon: LocationOn },
  Reminder: { color: '#d97706', bg: '#fffbeb', Icon: Alarm },
};

export default function CentralFollowUpPanel({ companyId, entityType, entityId, customerId = null }) {
  const theme = useTheme();
  const accentColor = theme.palette.primary.main;
  const accentGrad = theme.basalt?.gradActive || `linear-gradient(135deg, ${accentColor} 0%, ${alpha(accentColor, 0.85)} 100%)`;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    followUpType: 'Call',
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
    nextFollowUpType: 'Call',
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

  const setTomorrowPreset = () => {
    const tom = new Date();
    tom.setDate(tom.getDate() + 1);
    tom.setHours(10, 0, 0, 0);
    const localIso = new Date(tom.getTime() - tom.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setForm(p => ({ ...p, followUpDate: localIso }));
  };

  const openSchedule = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setForm({
      followUpType: 'Call',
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
    if (!form.remarks.trim() && !form.purpose.trim()) {
      toast.error('Please enter purpose or remarks');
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
        purpose: form.purpose.trim(),
        expectedOutcome: form.expectedOutcome.trim(),
        remarks: form.remarks.trim() || form.purpose.trim()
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
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          Follow-up History ({items.length})
        </Typography>
        <Button size="small" variant="contained" startIcon={<Add />} onClick={openSchedule} sx={{ borderRadius: 999 }}>
          Add Follow-up
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}><CircularProgress size={28} /></Box>
      ) : items.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <InboxOutlined sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
          <Typography variant="body2" color="text.secondary">
            No follow-ups recorded for this {entityType.toLowerCase()} yet.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ position: 'relative' }}>
          {items.length > 1 && (
            <Box sx={{ position: 'absolute', left: 19, top: 38, bottom: 24, width: 2, bgcolor: alpha(theme.palette.divider, 1.5), borderRadius: 1, zIndex: 0 }} />
          )}
          {items.map((f) => {
            const cfg = TYPE_CONFIG[f.followUpType] || { color: accentColor, bg: alpha(accentColor, 0.08), Icon: Circle };
            const { Icon } = cfg;
            const isDone = f.outcomeStatus === 'Completed' || f.status === 'Completed' || (f.outcomeStatus && f.outcomeStatus !== 'Pending');
            const isOverdue = !isDone && f.followUpDate && new Date(f.followUpDate) < new Date();

            return (
              <Box key={f.id} sx={{ display: 'flex', gap: 2, mb: 2.5, position: 'relative', zIndex: 1 }}>
                <Box sx={{
                  width: 40, height: 40, borderRadius: '4px', flexShrink: 0,
                  bgcolor: cfg.bg, border: `2px solid ${cfg.color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Icon sx={{ fontSize: 18, color: cfg.color }} />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Card sx={{
                    p: 2, borderRadius: '12px',
                    border: `1px solid ${alpha(cfg.color, 0.18)}`,
                    background: alpha(cfg.color, 0.04),
                    boxShadow: 'none'
                  }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1, flexWrap: 'wrap', gap: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                        <Box sx={{ display: 'inline-flex', px: 1.25, py: 0.3, borderRadius: 999, bgcolor: cfg.bg, border: `1px solid ${alpha(cfg.color, 0.3)}` }}>
                          <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: cfg.color }}>{f.followUpType}</Typography>
                        </Box>
                        {isDone ? (
                          <Chip
                            label={`Outcome: ${f.outcomeStatus || 'Completed'}`}
                            size="small"
                            color="success"
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800 }}
                          />
                        ) : (
                          <Chip
                            label={isOverdue ? 'Outcome: Overdue' : 'Outcome: Pending'}
                            size="small"
                            color={isOverdue ? 'error' : 'warning'}
                            variant="outlined"
                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        )}
                        {f.priority && (
                          <Chip label={f.priority} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.66rem', fontWeight: 600 }} />
                        )}
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(f.followUpDate).format('MMM D, YYYY h:mm A')}
                      </Typography>
                    </Box>

                    <Typography variant="body2" sx={{ color: 'text.primary', mb: 1, fontWeight: 500 }}>
                      {f.remarks || f.purpose || 'Scheduled follow-up'}
                    </Typography>

                    {isDone && (f.discussionSummary || f.outcomeRemarks) && (
                      <Box sx={{ mb: 1, p: 1.25, borderRadius: 1.5, bgcolor: alpha(theme.palette.success.main, 0.06), border: `1px solid ${alpha(theme.palette.success.main, 0.2)}` }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.25 }}>
                          <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.dark' }}>
                            Logged Outcome & Notes:
                          </Typography>
                          {f.completedAt && (
                            <Typography variant="caption" color="text.secondary">
                              {dayjs(f.completedAt).format('MMM D, YYYY h:mm A')}
                            </Typography>
                          )}
                        </Box>
                        <Typography variant="body2" sx={{ color: 'text.primary', fontStyle: 'italic', fontSize: '0.85rem' }}>
                          "{f.discussionSummary || f.outcomeRemarks}" {f.customerResponse ? `(${f.customerResponse})` : ''}
                        </Typography>
                      </Box>
                    )}

                    {f.nextFollowUpDate && !isDone && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75, px: 1.25, py: 0.5, borderRadius: 1.5, bgcolor: alpha(cfg.color, 0.08) }}>
                        <EventNote sx={{ fontSize: 13, color: cfg.color }} />
                        <Typography variant="caption" sx={{ color: cfg.color, fontWeight: 600 }}>
                          Scheduled: {dayjs(f.nextFollowUpDate).format('MMM D, YYYY h:mm A')}
                        </Typography>
                      </Box>
                    )}

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
                      <Typography variant="caption" color="text.secondary">
                        By: {f.createdByName || 'Sales Rep'}
                      </Typography>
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
                              nextFollowUpType: 'Call',
                              nextFollowUpDate: '',
                              nextRemarks: ''
                            });
                          }}
                          sx={{ borderRadius: 999, fontWeight: 700, fontSize: '0.72rem' }}
                        >
                          Log Outcome
                        </Button>
                      )}
                    </Box>
                  </Card>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Schedule Follow-up Dialog (Basalt Lead-Matched Design) */}
      <Dialog
        open={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}
      >
        <Box sx={{ background: accentGrad, px: 3, py: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ width: 38, height: 38, borderRadius: '10px', bgcolor: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <EventRepeat sx={{ color: '#fff', fontSize: 20 }} />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }}>
                Schedule {entityType} Follow-Up
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                Log interaction & set next reminder
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={() => setAddOpen(false)} disabled={saving} sx={{ color: 'rgba(255,255,255,0.85)' }}>
            <Close />
          </IconButton>
        </Box>

        <DialogContent sx={{ p: 3 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 1.25 }}>
            Follow-Up Type
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1.25, mb: 3 }}>
            {FOLLOWUP_CARDS.map((t) => {
              const selected = form.followUpType === t.value;
              const { Icon } = t;
              return (
                <Box
                  key={t.value}
                  onClick={() => setForm(p => ({ ...p, followUpType: t.value }))}
                  sx={{
                    p: 1.5, borderRadius: '12px', cursor: 'pointer', textAlign: 'center',
                    border: `1.5px solid ${selected ? accentColor : theme.palette.divider}`,
                    bgcolor: selected ? alpha(accentColor, 0.08) : 'background.paper',
                    transition: 'all 0.18s ease',
                    '&:hover': { borderColor: accentColor, bgcolor: alpha(accentColor, 0.04) },
                  }}
                >
                  <Box sx={{ width: 34, height: 34, borderRadius: '9px', bgcolor: selected ? alpha(accentColor, 0.14) : t.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 0.75 }}>
                    <Icon sx={{ fontSize: 18, color: selected ? accentColor : t.color }} />
                  </Box>
                  <Typography variant="caption" sx={{ fontWeight: selected ? 700 : 500, color: selected ? accentColor : 'text.primary' }}>
                    {t.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1.5fr 1fr' }, gap: 2, mb: 2 }}>
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                  Scheduled Date & Time *
                </Typography>
                <Button
                  size="small"
                  variant="text"
                  onClick={setTomorrowPreset}
                  sx={{ fontSize: '0.72rem', fontWeight: 700, p: 0, minWidth: 0, color: accentColor }}
                >
                  Tomorrow 10 AM
                </Button>
              </Box>
              <TextField
                fullWidth
                size="small"
                type="datetime-local"
                value={form.followUpDate}
                onChange={e => setForm(p => ({ ...p, followUpDate: e.target.value }))}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', '&.Mui-focused fieldset': { borderColor: accentColor } } }}
              />
            </Box>
            <Box>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.07em', display: 'block', mb: 0.75 }}>
                Priority
              </Typography>
              <FormControl fullWidth size="small">
                <Select
                  value={form.priority}
                  onChange={e => setForm(p => ({ ...p, priority: e.target.value }))}
                  sx={{ borderRadius: '10px' }}
                >
                  {['Low', 'Medium', 'High', 'Urgent'].map(pr => <MenuItem key={pr} value={pr}>{pr}</MenuItem>)}
                </Select>
              </FormControl>
            </Box>
          </Box>

          <TextField
            label="Purpose / Agenda"
            size="small"
            fullWidth
            placeholder="e.g. Discuss commercial pricing & delivery timeline"
            value={form.purpose}
            onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))}
            sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: '10px', '&.Mui-focused fieldset': { borderColor: accentColor } } }}
          />

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Notes / Remarks *"
            placeholder="Enter discussion points, customer feedback, or key reminders..."
            value={form.remarks}
            onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: '10px', '&.Mui-focused fieldset': { borderColor: accentColor } } }}
          />
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setAddOpen(false)} disabled={saving} variant="outlined" sx={{ borderRadius: 999 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <CheckCircle />}
            sx={{ borderRadius: 999, background: accentGrad, '&:hover': { opacity: 0.92 } }}
          >
            {saving ? 'Saving...' : 'Schedule Follow-Up'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Complete Follow-Up Dialog */}
      <Dialog
        open={Boolean(outcomeItem)}
        onClose={() => !savingOutcome && setOutcomeItem(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1, overflow: 'hidden' } }}
      >
        <Box sx={{ background: accentGrad, px: 3, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700 }}>
            Complete Follow-Up & Record Outcome
          </Typography>
          <IconButton onClick={() => setOutcomeItem(null)} disabled={savingOutcome} sx={{ color: 'rgba(255,255,255,0.85)' }}>
            <Close />
          </IconButton>
        </Box>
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
                  {FOLLOWUP_CARDS.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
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
          <Button onClick={() => setOutcomeItem(null)} disabled={savingOutcome} variant="outlined" sx={{ borderRadius: 999 }}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleComplete} disabled={savingOutcome} sx={{ borderRadius: 999 }}>
            {savingOutcome ? 'Saving...' : 'Complete Follow-Up'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

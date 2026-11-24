import React, { useState } from 'react';
import {
  Dialog, DialogContent, DialogActions, Box,
  TextField, Button, Grid, CircularProgress, IconButton,
  Typography, alpha, useTheme, MenuItem, Select, FormControl, InputLabel
} from '@mui/material';
import {
  Close, PhoneCallback, Groups, DirectionsWalk, NotificationsActive, EventNote
} from '@mui/icons-material';
import { crmService } from '../../services/crmServices';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

const TYPES = [
  { value: 'Call',     label: 'Call',     Icon: PhoneCallback,      color: '#059669', bg: '#ecfdf5' },
  { value: 'Meeting',  label: 'Meeting',  Icon: Groups,             color: '#2563eb', bg: '#eff6ff' },
  { value: 'Visit',    label: 'Visit',    Icon: DirectionsWalk,     color: '#d97706', bg: '#fffbeb' },
  { value: 'Reminder', label: 'Reminder', Icon: NotificationsActive, color: '#7c3aed', bg: '#f5f3ff' },
];

const STATUSES = ['New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Converted', 'Lost', 'Closed'];

export default function FollowUpModal({ open, onClose, leadId, onSuccess, currentStatus }) {
  const theme = useTheme();
  const { user } = useSelector(s => s.caAuth);

  const [formData, setFormData] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    const tzoffset = tomorrow.getTimezoneOffset() * 60000;
    const localTomorrow = (new Date(tomorrow - tzoffset)).toISOString().slice(0, 16);
    return {
      followUpType: 'Call',
      followUpDate: new Date().toISOString().slice(0, 16),
      nextFollowUpDate: localTomorrow,
      remarks: '',
      status: currentStatus || ''
    };
  });

  const [loading, setLoading] = useState(false);

  // Reset form when modal opens
  React.useEffect(() => {
    if (open) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(11, 0, 0, 0);
      const tzoffset = tomorrow.getTimezoneOffset() * 60000;
      setFormData({
        followUpType: 'Call',
        followUpDate: new Date(new Date() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
        nextFollowUpDate: (new Date(tomorrow - tzoffset)).toISOString().slice(0, 16),
        remarks: '',
        status: currentStatus || ''
      });
    }
  }, [open]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const setTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    const tzoffset = tomorrow.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(tomorrow - tzoffset)).toISOString().slice(0, 16);
    setFormData(prev => ({ ...prev, nextFollowUpDate: localISOTime }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...formData,
        followUpDate: new Date(formData.followUpDate).toISOString(),
        nextFollowUpDate: formData.nextFollowUpDate ? new Date(formData.nextFollowUpDate).toISOString() : null,
      };
      await crmService.saveFollowUp(user.companyId, leadId, payload);
      
      if (formData.status && formData.status !== currentStatus) {
        await crmService.updateLeadStatus(user.companyId, leadId, formData.status);
      }

      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save follow-up');
    } finally {
      setLoading(false);
    }
  };

  const selectedType = TYPES.find(t => t.value === formData.followUpType);

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 2,
      transition: 'all 0.2s ease',
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: '12px', overflow: 'hidden' } }}
    >
      {/* ── Gradient Header ──────────────────────────────────────────────── */}
      <Box sx={{
        background: `linear-gradient(135deg, ${selectedType?.color || theme.palette.primary.dark} 0%, ${alpha(selectedType?.color || theme.palette.primary.main, 0.75)} 100%)`,
        px: 3, py: 2.5,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        transition: 'background 0.4s ease',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{
            width: 44, height: 44, borderRadius: 2.5,
            bgcolor: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.3)'
          }}>
            {selectedType ? <selectedType.Icon sx={{ fontSize: 22, color: '#fff' }} /> : <EventNote sx={{ fontSize: 22, color: '#fff' }} />}
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.2 }}>
              Log Follow-Up
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>
              Record a new interaction
            </Typography>
          </Box>
        </Box>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}
        >
          <Close />
        </IconButton>
      </Box>

      {/* ── Form ─────────────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        <DialogContent sx={{ p: 3 }}>
          {/* ── Type Selector Cards ─────────────────────────────────────── */}
          <Typography variant="caption" sx={{
            display: 'block', mb: 1.5, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: 0.8,
            color: 'text.secondary', fontSize: '0.68rem'
          }}>
            Follow-Up Type
          </Typography>
          <Grid container spacing={1.5} sx={{ mb: 3 }}>
            {TYPES.map(({ value, label, Icon, color, bg }) => {
              const isSelected = formData.followUpType === value;
              return (
                <Grid item xs={6} sm={3} key={value}>
                  <Box
                    onClick={() => setFormData(prev => ({ ...prev, followUpType: value }))}
                    sx={{
                      p: 2, borderRadius: 2.5, cursor: 'pointer',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.75,
                      border: `2px solid ${isSelected ? color : theme.palette.divider}`,
                      bgcolor: isSelected ? bg : 'transparent',
                      transition: 'all 0.2s ease',
                      transform: isSelected ? 'translateY(-2px)' : 'none',
                      boxShadow: isSelected ? `0 4px 16px ${alpha(color, 0.25)}` : 'none',
                      '&:hover': {
                        border: `2px solid ${color}`,
                        bgcolor: bg,
                        transform: 'translateY(-2px)',
                        boxShadow: `0 4px 14px ${alpha(color, 0.2)}`
                      }
                    }}
                  >
                    <Box sx={{
                      width: 36, height: 36, borderRadius: '50%',
                      bgcolor: isSelected ? color : alpha(color, 0.12),
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'all 0.2s ease',
                    }}>
                      <Icon sx={{ fontSize: 18, color: isSelected ? '#fff' : color }} />
                    </Box>
                    <Typography sx={{
                      fontSize: '0.72rem', fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? color : 'text.secondary',
                      transition: 'all 0.2s ease',
                    }}>
                      {label}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>

          {/* ── Date Fields ─────────────────────────────────────────────── */}
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Follow-Up Date & Time"
                type="datetime-local"
                name="followUpDate"
                value={formData.followUpDate}
                onChange={handleChange}
                fullWidth required size="small"
                InputLabelProps={{ shrink: true }}
                sx={fieldSx}
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="caption" sx={{
                display: 'block', mb: 0.75, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: 0.8,
                color: 'text.secondary', fontSize: '0.68rem'
              }}>
                Next Follow-Up
              </Typography>
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                <TextField
                  label="Date & Time"
                  type="datetime-local"
                  name="nextFollowUpDate"
                  value={formData.nextFollowUpDate}
                  onChange={handleChange}
                  fullWidth size="small"
                  InputLabelProps={{ shrink: true }}
                  sx={{ ...fieldSx, flex: 1 }}
                />
                <Button
                  variant="outlined"
                  size="small"
                  onClick={setTomorrow}
                  sx={{
                    borderRadius: 999,
                    textTransform: 'none',
                    whiteSpace: 'nowrap',
                    px: 2,
                    borderColor: selectedType?.color || 'primary.main',
                    color: selectedType?.color || 'primary.main',
                    fontWeight: 600, fontSize: '0.75rem',
                    '&:hover': {
                      bgcolor: selectedType ? alpha(selectedType.color, 0.08) : alpha(theme.palette.primary.main, 0.08),
                      borderColor: selectedType?.color || 'primary.main',
                    }
                  }}
                >
                  Tomorrow
                </Button>
              </Box>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth size="small" sx={fieldSx}>
                <InputLabel shrink>Update Lead Status</InputLabel>
                <Select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  label="Update Lead Status"
                  displayEmpty
                  notched
                >
                  <MenuItem value=""><em>Do not change status</em></MenuItem>
                  {STATUSES.map(s => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Remarks"
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                fullWidth required multiline rows={4} size="small"
                placeholder="Describe what was discussed, outcomes, or next steps…"
                InputLabelProps={{ shrink: true }}
                sx={{
                  ...fieldSx,
                  '& textarea': { resize: 'none' }
                }}
                inputProps={{ maxLength: 1000 }}
                helperText={`${formData.remarks.length}/1000`}
                FormHelperTextProps={{ sx: { textAlign: 'right', mr: 0 } }}
              />
            </Grid>
          </Grid>
        </DialogContent>

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <DialogActions sx={{
          px: 3, py: 2.5, gap: 1.5,
          borderTop: `1px solid ${theme.palette.divider}`,
          bgcolor: alpha(theme.palette.background.default, 0.8),
          backdropFilter: 'blur(8px)',
          flexDirection: 'column',
        }}>
          <Button
            type="submit"
            variant="contained"
            fullWidth
            disabled={loading}
            sx={{
              borderRadius: 999, textTransform: 'none', py: 1.25,
              fontSize: '0.95rem', fontWeight: 700,
              background: selectedType
                ? `linear-gradient(135deg, ${selectedType.color}, ${alpha(selectedType.color, 0.75)})`
                : `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
              boxShadow: selectedType
                ? `0 4px 20px ${alpha(selectedType.color, 0.4)}`
                : `0 4px 20px ${alpha(theme.palette.primary.main, 0.4)}`,
              transition: 'all 0.3s ease',
              '&:hover': {
                boxShadow: selectedType
                  ? `0 6px 28px ${alpha(selectedType.color, 0.55)}`
                  : `0 6px 28px ${alpha(theme.palette.primary.main, 0.55)}`,
                transform: 'translateY(-1px)',
              }
            }}
          >
            {loading
              ? <CircularProgress size={22} sx={{ color: '#fff' }} />
              : `Save ${formData.followUpType} Follow-Up`
            }
          </Button>

          <Button
            onClick={onClose}
            disabled={loading}
            fullWidth
            sx={{
              borderRadius: 999, textTransform: 'none', py: 0.75,
              color: 'text.secondary',
              '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.06) }
            }}
          >
            Cancel
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

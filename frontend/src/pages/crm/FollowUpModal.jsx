import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogActions, Box,
  TextField, Button, CircularProgress, IconButton,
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

const STATUSES = ['New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Convert to Deal', 'Lost', 'Closed'];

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
      followUpDate: new Date(new Date() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
      nextFollowUpDate: localTomorrow,
      remarks: '',
      status: currentStatus || ''
    };
  });

  const [loading, setLoading] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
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
  }, [open, currentStatus]);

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

      toast.success('Follow-up interaction logged successfully');
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save follow-up');
    } finally {
      setLoading(false);
    }
  };

  const selectedType = TYPES.find(t => t.value === formData.followUpType);

  const fieldSx = {
    width: '100%',
    '& .MuiOutlinedInput-root': {
      borderRadius: '6px',
      transition: 'all 0.2s ease',
      '&:hover .MuiOutlinedInput-notchedOutline': {
        borderColor: selectedType?.color || theme.palette.primary.main,
      },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
        borderColor: selectedType?.color || theme.palette.primary.main,
        borderWidth: '2px',
      }
    },
    '& .MuiInputLabel-root.Mui-focused': {
      color: selectedType?.color || theme.palette.primary.main,
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
        }
      }}
    >
      {/* ── Gradient Header ──────────────────────────────────────────────── */}
      <Box sx={{
        background: `linear-gradient(135deg, ${selectedType?.color || theme.palette.primary.dark} 0%, ${alpha(selectedType?.color || theme.palette.primary.main, 0.85)} 100%)`,
        px: 3, py: 2,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        transition: 'background 0.3s ease',
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.75 }}>
          <Box sx={{
            width: 38, height: 38, borderRadius: '6px',
            bgcolor: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.3)'
          }}>
            {selectedType ? <selectedType.Icon sx={{ fontSize: 20, color: '#fff' }} /> : <EventNote sx={{ fontSize: 20, color: '#fff' }} />}
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#fff', lineHeight: 1.25, fontSize: '1rem' }}>
              Log Follow-Up Interaction
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', mt: 0.25, fontSize: '0.78rem' }}>
              Record client communication details & schedule next action
            </Typography>
          </Box>
        </Box>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' } }}
        >
          <Close fontSize="small" />
        </IconButton>
      </Box>

      {/* ── Form ─────────────────────────────────────────────────────────── */}
      <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', width: '100%', m: 0 }}>
        <DialogContent sx={{ p: 3, width: '100%', boxSizing: 'border-box' }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, width: '100%' }}>

            {/* ── Type Selector Cards (4 Full Width Columns) ─────────────── */}
            <Box sx={{ width: '100%' }}>
              <Typography variant="caption" sx={{
                display: 'block', mb: 1.25, fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: 0.8,
                color: 'text.secondary', fontSize: '0.7rem'
              }}>
                Follow-Up Type
              </Typography>
              <Box sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 1.5,
                width: '100%'
              }}>
                {TYPES.map(({ value, label, Icon, color, bg }) => {
                  const isSelected = formData.followUpType === value;
                  return (
                    <Box
                      key={value}
                      onClick={() => setFormData(prev => ({ ...prev, followUpType: value }))}
                      sx={{
                        p: 1.5,
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 0.75,
                        border: `2px solid ${isSelected ? color : theme.palette.divider}`,
                        bgcolor: isSelected ? bg : alpha(theme.palette.background.paper, 0.6),
                        boxShadow: isSelected ? `0 2px 8px ${alpha(color, 0.2)}` : 'none',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          borderColor: color,
                          bgcolor: isSelected ? bg : alpha(color, 0.05),
                        }
                      }}
                    >
                      <Box sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '6px',
                        bgcolor: isSelected ? color : alpha(color, 0.12),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease',
                      }}>
                        <Icon sx={{ fontSize: 17, color: isSelected ? '#fff' : color }} />
                      </Box>
                      <Typography sx={{
                        fontSize: '0.75rem',
                        fontWeight: isSelected ? 800 : 600,
                        color: isSelected ? color : 'text.primary',
                        textAlign: 'center',
                      }}>
                        {label}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            {/* ── Row 1: Follow-Up Date & Lead Status (Two Equal Columns) ─── */}
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2,
              width: '100%',
            }}>
              <TextField
                label="Follow-Up Date & Time"
                type="datetime-local"
                name="followUpDate"
                value={formData.followUpDate}
                onChange={handleChange}
                fullWidth
                required
                size="small"
                InputLabelProps={{ shrink: true }}
                sx={fieldSx}
              />

              <FormControl fullWidth size="small" sx={fieldSx}>
                <InputLabel id="update-lead-status-label" shrink>Update Lead Status</InputLabel>
                <Select
                  labelId="update-lead-status-label"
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
            </Box>

            {/* ── Row 2: Next Follow-Up Schedule (Full Width + Preset) ──── */}
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
              gap: 1.5,
              alignItems: 'center',
              width: '100%',
            }}>
              <TextField
                label="Next Follow-Up Date & Time"
                type="datetime-local"
                name="nextFollowUpDate"
                value={formData.nextFollowUpDate}
                onChange={handleChange}
                fullWidth
                size="small"
                InputLabelProps={{ shrink: true }}
                sx={fieldSx}
              />
              <Button
                type="button"
                variant="outlined"
                size="small"
                onClick={setTomorrow}
                sx={{
                  borderRadius: '6px',
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  px: 2.25,
                  height: 40,
                  borderColor: selectedType?.color || 'primary.main',
                  color: selectedType?.color || 'primary.main',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  '&:hover': {
                    bgcolor: selectedType ? alpha(selectedType.color, 0.08) : alpha(theme.palette.primary.main, 0.08),
                    borderColor: selectedType?.color || 'primary.main',
                  }
                }}
              >
                Tomorrow
              </Button>
            </Box>

            {/* ── Row 3: Follow-Up Remarks & Notes (Full Width 100%) ─────── */}
            <Box sx={{ width: '100%' }}>
              <TextField
                label="Follow-Up Remarks & Notes"
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                fullWidth
                required
                multiline
                rows={4}
                size="small"
                placeholder="Enter discussion summary, client queries, agreed terms, or next action items…"
                InputLabelProps={{ shrink: true }}
                sx={{
                  ...fieldSx,
                  width: '100%',
                  '& .MuiInputBase-root': {
                    width: '100%',
                  },
                  '& textarea': {
                    resize: 'none',
                    boxSizing: 'border-box',
                  }
                }}
                inputProps={{ maxLength: 1000 }}
                helperText={`${formData.remarks.length}/1000`}
                FormHelperTextProps={{ sx: { textAlign: 'right', mr: 0, mt: 0.5, fontSize: '0.72rem' } }}
              />
            </Box>

          </Box>
        </DialogContent>

        {/* ── Footer Actions ─────────────────────────────────────────────── */}
        <DialogActions sx={{
          px: 3, py: 2, gap: 1.5,
          borderTop: `1px solid ${theme.palette.divider}`,
          bgcolor: alpha(theme.palette.background.default, 0.8),
          justifyContent: 'flex-end',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          <Button
            onClick={onClose}
            disabled={loading}
            variant="outlined"
            sx={{ borderRadius: '6px', textTransform: 'none', px: 2.5, fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading || !formData.remarks.trim()}
            sx={{
              borderRadius: '6px',
              textTransform: 'none',
              px: 3,
              py: 1,
              fontSize: '0.88rem',
              fontWeight: 700,
              color: '#fff',
              background: selectedType
                ? `linear-gradient(135deg, ${selectedType.color}, ${alpha(selectedType.color, 0.85)})`
                : `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
              boxShadow: selectedType ? `0 2px 8px ${alpha(selectedType.color, 0.35)}` : 'none',
              '&:hover': {
                background: selectedType
                  ? `linear-gradient(135deg, ${selectedType.color}, ${selectedType.color})`
                  : undefined,
              }
            }}
          >
            {loading
              ? <CircularProgress size={20} sx={{ color: '#fff' }} />
              : `Save ${formData.followUpType} Follow-Up`
            }
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

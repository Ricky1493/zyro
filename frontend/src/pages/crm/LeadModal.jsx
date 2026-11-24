import React, { useState, useEffect } from 'react';
import {
  Drawer, Box, Typography, IconButton, Button, TextField, Grid, MenuItem, 
  CircularProgress, FormControl, InputLabel, Select, Divider, useTheme,
  alpha, FormControlLabel, Switch, OutlinedInput
} from '@mui/material';
import { Close, PersonAdd, CheckCircle, Drafts, SaveAlt, Add } from '@mui/icons-material';
import { crmService } from '../../services/crmServices';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

const INITIAL_STATE = {
  // Basic Info
  leadName: '',
  mobile: '',
  alternateMobile: '',
  email: '',
  companyName: '',
  designation: '',
  website: '',
  
  // Lead Details
  source: 'Manual',
  status: 'New',
  priority: 'Medium',
  assignedEmployeeId: '',
  estimatedDealValue: '',
  requirement: '',
  remarks: '', // maps to Lead Description
  
  // Address Info
  address: '',
  city: '',
  state: '',
  
  // Date
  createdAt: ''
};

const SOURCES = ['Website Enquiry', 'Product Enquiry', 'Dealer Enquiry', 'Manual', 'Excel Import', 'Referral', 'Social Media', 'Cold Call', 'Exhibition'];
const STATUSES = ['New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Converted', 'Won', 'Closed', 'Lost'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const FOLLOWUP_TYPES = ['Call', 'Meeting', 'Visit', 'Reminder'];

const STATUS_COLORS = {
  'New':            '#2563eb',
  'Contacted':      '#0891b2',
  'Interested':     '#7c3aed',
  'Follow-Up':      '#d97706',
  'Quotation Sent': '#4f46e5',
  'Converted':      '#059669',
  'Won':            '#059669',
  'Lost':           '#dc2626',
  'Closed':         '#6b7280',
};

const PRIORITY_COLORS = {
  'Low': '#6b7280',
  'Medium': '#3b82f6',
  'High': '#f59e0b',
  'Urgent': '#ef4444'
};

function SectionHeader({ title, description }) {
  return (
    <Box sx={{ mb: 2, mt: 3 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main', mb: 0.5 }}>
        {title}
      </Typography>
      {description && (
        <Typography variant="caption" color="text.secondary">
          {description}
        </Typography>
      )}
      <Divider sx={{ mt: 1 }} />
    </Box>
  );
}

function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

const READ_ONLY_FIELDS = [
  'assignedEmployeeName', 'createdByName', 'updatedAt', 'createdBy', 'updatedBy', 'leadCode'
];

function validateMobile(mobile) {
  if (!mobile) return 'Mobile is required';
  if (!/^\d{10}$/.test(mobile.trim())) return 'Enter a valid 10-digit mobile number';
  return '';
}

function validateEmail(email) {
  if (!email) return ''; 
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address';
  return '';
}

export default function LeadModal({ open, onClose, leadData, onSuccess, employees = [] }) {
  const theme = useTheme();
  const { user } = useSelector(s => s.caAuth);
  const [formData, setFormData] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [masterStates, setMasterStates] = useState([]);
  const [masterCities, setMasterCities] = useState([]);

  useEffect(() => {
    if (open && user?.companyId) {
      crmService.getStates(user.companyId).then(res => setMasterStates(res.data.data || [])).catch(() => {});
    }
  }, [open, user]);

  useEffect(() => {
    if (formData.state && masterStates.length > 0 && user?.companyId) {
      const st = masterStates.find(s => s.stateName === formData.state);
      if (st) {
        crmService.getCities(user.companyId, st.id).then(res => setMasterCities(res.data.data || [])).catch(() => {});
      } else {
        setMasterCities([]);
      }
    } else {
      setMasterCities([]);
    }
  }, [formData.state, masterStates, user]);

  useEffect(() => {
    if (open) {
      setErrors({});
      if (leadData) {
        setFormData({ 
          ...INITIAL_STATE, // merge with initial to ensure new UI fields exist
          ...leadData,
          createdAt: leadData.createdAt ? leadData.createdAt.substring(0, 16) : '',
          assignedEmployeeId: leadData.assignedEmployeeId || '',
          priority: leadData.priority || 'Medium',
          remarks: leadData.remarks || ''
        });
      } else {
        setFormData(INITIAL_STATE);
      }
    }
  }, [open, leadData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSave = async (isDraft = false, addAnother = false) => {
    // Validate mobile & email
    const mobileErr = validateMobile(formData.mobile);
    const emailErr = validateEmail(formData.email);
    if (mobileErr || emailErr) {
      setErrors({ mobile: mobileErr, email: emailErr });
      
      // Auto scroll to top to see errors
      const drawerContent = document.getElementById('drawer-content');
      if (drawerContent) drawerContent.scrollTop = 0;
      return;
    }

    setLoading(true);
    try {
      // Create payload that strips readonly and UI-only fields (to match existing backend DB fields)
      // The prompt asks us to keep existing DB fields unchanged.
      const payload = Object.fromEntries(
        Object.entries({ ...formData, assignedEmployeeId: formData.assignedEmployeeId ? parseInt(formData.assignedEmployeeId) : null })
          .filter(([key]) => !READ_ONLY_FIELDS.includes(key))
      );
      
      // Send to backend
      await crmService.saveLead(user.companyId, leadData?.id || 0, payload);
      
      // Success toast would ideally go here
      // toast.success('Lead saved successfully');
      
      onSuccess();
      
      if (addAnother) {
        setFormData(INITIAL_STATE);
        setErrors({});
        // Scroll to top
        const drawerContent = document.getElementById('drawer-content');
        if (drawerContent) drawerContent.scrollTop = 0;
      } else {
        onClose();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save lead');
    } finally {
      setLoading(false);
    }
  };

  const fieldSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 2,
      transition: 'all 0.2s ease',
      backgroundColor: theme.palette.mode === 'dark' ? alpha('#fff', 0.05) : '#fff',
      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: theme.palette.primary.main },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 2 }
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 550, md: 650 },
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      {/* ── Drawer Header ──────────────────────────────────────────────── */}
      <Box sx={{
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
        px: 3, py: 2.5,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        color: '#fff', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 1
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box sx={{
            width: 44, height: 44, borderRadius: 2.5,
            bgcolor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(255,255,255,0.25)'
          }}>
            <PersonAdd sx={{ fontSize: 22, color: '#fff' }} />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {leadData ? 'Edit Lead' : 'Add New Lead'}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.72)' }}>
              {leadData ? `Lead ID: ${leadData.leadCode || 'N/A'}` : 'Fill in the details to create a new lead'}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ color: '#fff', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}>
          <Close />
        </IconButton>
      </Box>

      {/* ── Form Body ──────────────────────────────────────────────────────── */}
      <Box id="drawer-content" sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, md: 3 }, bgcolor: alpha(theme.palette.background.default, 0.5) }}>
        
        {/* Basic Information */}
        <SectionHeader title="Basic Information" description="Primary contact and company details" />
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Lead Name" name="leadName"
              value={formData.leadName} onChange={handleChange}
              fullWidth required size="small" sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Company Name" name="companyName"
              value={formData.companyName} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Mobile Number" name="mobile"
              value={formData.mobile} onChange={handleChange}
              fullWidth required size="small" sx={fieldSx}
              error={!!errors.mobile}
              helperText={errors.mobile || '10-digit primary number'}
              inputProps={{ maxLength: 10 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Alternate Mobile" name="alternateMobile"
              value={formData.alternateMobile} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
              inputProps={{ maxLength: 10 }}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Email Address" name="email" type="email"
              value={formData.email} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
              error={!!errors.email}
              helperText={errors.email || ''}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Designation" name="designation"
              value={formData.designation} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
              placeholder="e.g. CEO, Marketing Head"
            />
          </Grid>
          <Grid item xs={12}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Website" name="website"
              value={formData.website} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
              placeholder="https://www.example.com"
            />
          </Grid>
        </Grid>

        {/* Lead Details */}
        <SectionHeader title="Lead Details" description="Categorization, status, and assignment" />
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>Lead Source</InputLabel>
              <Select name="source" value={formData.source} onChange={handleChange} label="Lead Source" notched>
                {SOURCES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>Lead Status</InputLabel>
              <Select name="status" value={formData.status} onChange={handleChange} label="Lead Status" notched>
                {STATUSES.map(s => (
                  <MenuItem key={s} value={s}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: STATUS_COLORS[s] || '#6b7280' }} />
                      {s}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>Lead Priority</InputLabel>
              <Select name="priority" value={formData.priority} onChange={handleChange} label="Lead Priority" notched>
                {PRIORITIES.map(p => (
                  <MenuItem key={p} value={p}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: PRIORITY_COLORS[p] || '#6b7280' }} />
                      {p}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>Assigned To</InputLabel>
              <Select name="assignedEmployeeId" value={formData.assignedEmployeeId} onChange={handleChange} label="Assigned To" displayEmpty notched>
                <MenuItem value=""><em>Unassigned</em></MenuItem>
                {employees.map(e => (
                  <MenuItem key={e.id} value={e.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{
                        width: 20, height: 20, borderRadius: '50%',
                        background: `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main})`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <Typography sx={{ fontSize: '0.5rem', fontWeight: 800, color: '#fff' }}>
                          {getInitials(`${e.firstName} ${e.lastName}`)}
                        </Typography>
                      </Box>
                      {e.firstName} {e.lastName}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink htmlFor="created-at-input">Lead Creation Date</InputLabel>
              <OutlinedInput
                id="created-at-input"
                type="datetime-local"
                name="createdAt"
                value={formData.createdAt}
                onChange={handleChange}
                label="Lead Creation Date"
                notched
              />
            </FormControl>
          </Grid>

          <Grid item xs={12}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Requirement / Interested Product" name="requirement"
              value={formData.requirement} onChange={handleChange}
              fullWidth multiline rows={2} size="small" sx={fieldSx}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Lead Description" name="remarks"
              value={formData.remarks} onChange={handleChange}
              fullWidth multiline rows={3} size="small" sx={fieldSx}
            />
          </Grid>
        </Grid>

        {/* Address Information */}
        <SectionHeader title="Address Information" />
        <Grid container spacing={2.5}>
          <Grid item xs={12}>
            <TextField InputLabelProps={{ shrink: true }}
              label="Full Address" name="address"
              value={formData.address} onChange={handleChange}
              fullWidth size="small" sx={fieldSx}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>State</InputLabel>
              <Select 
                name="state" 
                value={formData.state} 
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, state: e.target.value, city: '' })); // reset city when state changes
                }} 
                label="State" 
                displayEmpty 
                notched
              >
                <MenuItem value=""><em>Select State</em></MenuItem>
                {masterStates.map(s => <MenuItem key={s.id} value={s.stateName}>{s.stateName}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small" sx={fieldSx}>
              <InputLabel shrink>City</InputLabel>
              <Select 
                name="city" 
                value={formData.city} 
                onChange={handleChange} 
                label="City" 
                displayEmpty 
                notched
                disabled={!formData.state}
              >
                <MenuItem value=""><em>{formData.state ? 'Select City' : 'Select State first'}</em></MenuItem>
                {masterCities.map(c => <MenuItem key={c.id} value={c.cityName}>{c.cityName}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      {/* ── Sticky Footer ──────────────────────────────────────────────── */}
      <Box sx={{
        px: 3, py: 2.5,
        display: 'flex', flexWrap: 'wrap', gap: 1.5,
        borderTop: `1px solid ${theme.palette.divider}`,
        bgcolor: 'background.paper',
        justifyContent: 'flex-end'
      }}>
        <Button
          onClick={onClose}
          disabled={loading}
          sx={{ borderRadius: 999, textTransform: 'none', px: 3, color: 'text.secondary', border: `1px solid ${theme.palette.divider}`, '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.06) } }}
        >
          Cancel
        </Button>
        <Button
          onClick={() => handleSave(true, false)}
          disabled={loading}
          variant="outlined"
          startIcon={<Drafts />}
          sx={{ borderRadius: 999, textTransform: 'none', px: 3 }}
        >
          Save as Draft
        </Button>
        {!leadData && (
          <Button
            onClick={() => handleSave(false, true)}
            disabled={loading}
            variant="contained"
            color="secondary"
            startIcon={<Add />}
            sx={{ borderRadius: 999, textTransform: 'none', px: 3 }}
          >
            Save & Add Another
          </Button>
        )}
        <Button
          onClick={() => handleSave(false, false)}
          variant="contained"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SaveAlt />}
          sx={{
            borderRadius: 999, textTransform: 'none', px: 4,
            background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.primary.dark})`,
            boxShadow: `0 4px 14px ${alpha(theme.palette.primary.main, 0.4)}`,
            '&:hover': { boxShadow: `0 6px 20px ${alpha(theme.palette.primary.main, 0.5)}` }
          }}
        >
          Save Lead
        </Button>
      </Box>
    </Drawer>
  );
}

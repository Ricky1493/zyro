import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, MenuItem, Select, FormControl,
  InputLabel, Typography, Box, IconButton, Alert, alpha, useTheme,
  InputAdornment, CircularProgress, Stepper, Step, StepLabel,
  RadioGroup, FormControlLabel, Radio, Autocomplete, Chip
} from '@mui/material';
import { Transform, Close, Business, Person, Handshake, ArrowForward, ArrowBack } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { crmService } from '../../../services/crmServices';
import { commerceService } from '../../../services/commerceServices';
import { caEmployeeService } from '../../../services/companyAdminServices';

const EMPTY_ARRAY = [];
const WIZARD_STEPS = ['Customer Account', 'Primary Contact', 'Deal Setup'];

export default function ConvertLeadModal({
  open,
  onClose,
  onSuccess,
  companyId,
  lead,
  pipelines: initialPipelines = EMPTY_ARRAY,
  employees: initialEmployees = EMPTY_ARRAY
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [converting, setConverting] = useState(false);
  const [pipelineList, setPipelineList] = useState(initialPipelines);
  const [employeeList, setEmployeeList] = useState(initialEmployees);

  // Account & Contact linking state
  const [accountMode, setAccountMode] = useState('new'); // 'new' | 'existing'
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [contactMode, setContactMode] = useState('new'); // 'new' | 'existing'
  const [accountContacts, setAccountContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);

  const [form, setForm] = useState({
    dealName: '',
    dealValue: '',
    expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    pipelineId: 1,
    dealOwnerId: ''
  });

  const isAlreadyConverted = Boolean(
    lead && (lead.convertedDealId || lead.status === 'Converted' || lead.status === 'Convert to Deal')
  );

  // Initialize wizard state when modal opens for a lead
  useEffect(() => {
    if (open && lead) {
      setActiveStep(0);
      setAccountMode('new');
      setSelectedCustomer(null);
      setContactMode('new');
      setSelectedContact(null);
      setAccountContacts([]);

      const val = lead.budgetAmount ?? lead.estimatedDealValue ?? lead.dealValue ?? lead.estimatedValue ?? '';
      setForm({
        dealName: `${lead.companyName || lead.leadName || 'Client'} - New Deal`,
        dealValue: val != null && val !== '' ? String(val) : '',
        expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        pipelineId: 1,
        dealOwnerId: lead.assignedEmployeeId ? String(lead.assignedEmployeeId) : ''
      });
    }
  }, [open, lead?.id]);

  // Load existing customers, pipelines, employees when modal opens
  useEffect(() => {
    if (!open || !companyId) return;

    commerceService.getCustomers(companyId, { page: 1, pageSize: 200 })
      .then(res => {
        const items = res.data?.data?.items || res.data?.items || res.data?.data || [];
        setCustomers(Array.isArray(items) ? items : []);
      })
      .catch(() => setCustomers([]));

    if (initialPipelines.length > 0) {
      setPipelineList(initialPipelines);
      setForm(prev => ({ ...prev, pipelineId: prev.pipelineId || initialPipelines[0]?.id || 1 }));
    } else {
      crmService.getPipelines(companyId).then(res => {
        const list = res.data?.data || res.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setPipelineList(list);
          setForm(prev => ({ ...prev, pipelineId: prev.pipelineId || list[0].id }));
        }
      }).catch(() => {});
    }

    if (initialEmployees.length > 0) {
      setEmployeeList(initialEmployees);
      setForm(prev => ({
        ...prev,
        dealOwnerId: prev.dealOwnerId || (lead?.assignedEmployeeId ? String(lead.assignedEmployeeId) : String(initialEmployees[0]?.id || ''))
      }));
    } else {
      caEmployeeService.getAll(companyId, { page: 1, pageSize: 150 }).then(res => {
        const list = res.data?.data?.items || res.data?.items || [];
        if (Array.isArray(list) && list.length > 0) {
          setEmployeeList(list);
          setForm(prev => ({
            ...prev,
            dealOwnerId: prev.dealOwnerId || (lead?.assignedEmployeeId ? String(lead.assignedEmployeeId) : String(list[0].id))
          }));
        }
      }).catch(() => {});
    }
  }, [open, companyId, initialPipelines, initialEmployees, lead?.assignedEmployeeId]);

  // Load contacts when an existing customer account is selected
  useEffect(() => {
    if (accountMode === 'existing' && selectedCustomer?.id && companyId) {
      crmService.getAccountContacts(companyId, selectedCustomer.id)
        .then(res => {
          const list = res.data?.data || res.data || [];
          setAccountContacts(Array.isArray(list) ? list : []);
        })
        .catch(() => setAccountContacts([]));
    } else {
      setAccountContacts([]);
      setSelectedContact(null);
      if (accountMode === 'new') setContactMode('new');
    }
  }, [accountMode, selectedCustomer?.id, companyId]);

  const handleNext = () => {
    if (activeStep === 0 && accountMode === 'existing' && !selectedCustomer) {
      toast.error('Please select an existing Customer Account or choose Create New');
      return;
    }
    if (activeStep === 1 && contactMode === 'existing' && !selectedContact) {
      toast.error('Please select an existing Contact or choose Create New');
      return;
    }
    setActiveStep(s => Math.min(2, s + 1));
  };

  const handleConvert = async () => {
    if (isAlreadyConverted) {
      toast.error('This lead has already been converted.');
      return;
    }
    if (!form.dealName.trim()) {
      toast.error('Please enter deal name');
      return;
    }

    setConverting(true);
    try {
      const res = await crmService.convertLeadToDeal(companyId, lead.id, {
        leadId: lead.id,
        dealName: form.dealName.trim(),
        dealValue: form.dealValue ? parseFloat(form.dealValue) : 0,
        expectedCloseDate: form.expectedCloseDate,
        dealOwnerId: form.dealOwnerId ? parseInt(form.dealOwnerId, 10) : 0,
        pipelineId: form.pipelineId ? parseInt(form.pipelineId, 10) : 1,
        existingCustomerId: accountMode === 'existing' ? selectedCustomer?.id : null,
        existingContactId: contactMode === 'existing' ? selectedContact?.id : null
      });

      const data = res.data?.data || res.data || {};
      toast.success(data.message || 'Lead converted successfully into Account, Contact & Deal!');
      onSuccess?.(data);
      onClose();
      if (data.dealId) {
        navigate(`/ca/crm/deals/${data.dealId}`);
      } else {
        navigate('/ca/crm/deals');
      }
    } catch (err) {
      console.error('Lead conversion error', err);
      toast.error(err.response?.data?.message || err.message || 'Failed to convert lead');
    } finally {
      setConverting(false);
    }
  };

  if (!lead) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Transform sx={{ color: theme.palette.success.main }} />
          <Typography variant="h6" fontWeight={800}>
            Convert Lead Wizard
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" disabled={converting}><Close /></IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {isAlreadyConverted && (
          <Alert severity="warning" sx={{ mb: 2.5, borderRadius: 2 }}>
            This lead has already been converted{lead.convertedDealId ? ` (Deal #${lead.convertedDealId})` : ''}. Duplicate conversions are blocked.
          </Alert>
        )}

        {/* Lead Summary */}
        <Box sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), borderRadius: 1.5, mb: 3, border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.12) }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase' }}>
                Source Lead
              </Typography>
              <Typography variant="subtitle1" fontWeight={700}>
                {lead.leadName} {lead.companyName ? `• ${lead.companyName}` : ''}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Phone: {lead.mobile} • Email: {lead.email || 'N/A'} • {[lead.city, lead.state].filter(Boolean).join(', ') || 'No Location'}
              </Typography>
            </Box>
            {lead.budgetAmount && (
              <Chip label={`Budget: ₹${Number(lead.budgetAmount).toLocaleString('en-IN')}`} color="success" size="small" sx={{ fontWeight: 700 }} />
            )}
          </Box>
        </Box>

        <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
          {WIZARD_STEPS.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* STEP 0: CUSTOMER ACCOUNT */}
        {activeStep === 0 && (
          <Box sx={{ p: 2.5, borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Business color="primary" />
              <Typography variant="subtitle1" fontWeight={800}>Step 1: Customer Account</Typography>
            </Box>
            <RadioGroup
              value={accountMode}
              onChange={(e) => setAccountMode(e.target.value)}
              sx={{ mb: 2 }}
            >
              <FormControlLabel
                value="new"
                control={<Radio />}
                label={`Create New Customer Account ("${lead.companyName || lead.leadName}")`}
              />
              <FormControlLabel
                value="existing"
                control={<Radio />}
                label="Link to an Existing Customer Account"
              />
            </RadioGroup>

            {accountMode === 'existing' && (
              <Autocomplete
                size="small"
                options={customers}
                value={selectedCustomer}
                onChange={(_, val) => setSelectedCustomer(val)}
                getOptionLabel={(opt) => `${opt.customerName || opt.companyName || 'Customer'} (${opt.customerCode || opt.mobile || opt.id})`}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search Existing Customer Account *"
                    placeholder="Type customer name, code, or mobile..."
                  />
                )}
              />
            )}
          </Box>
        )}

        {/* STEP 1: PRIMARY CONTACT */}
        {activeStep === 1 && (
          <Box sx={{ p: 2.5, borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Person color="primary" />
              <Typography variant="subtitle1" fontWeight={800}>Step 2: Primary Contact</Typography>
            </Box>
            <RadioGroup
              value={contactMode}
              onChange={(e) => setContactMode(e.target.value)}
              sx={{ mb: 2 }}
            >
              <FormControlLabel
                value="new"
                control={<Radio />}
                label={`Create New Contact ("${lead.leadName}" • ${lead.mobile || 'No Mobile'})`}
              />
              <FormControlLabel
                value="existing"
                disabled={accountMode !== 'existing' || accountContacts.length === 0}
                control={<Radio />}
                label={
                  accountMode !== 'existing'
                    ? 'Link Existing Contact (available when linking an existing Account)'
                    : accountContacts.length === 0
                      ? 'Link Existing Contact (no contacts on selected Account yet)'
                      : `Link Existing Contact from "${selectedCustomer?.customerName}"`
                }
              />
            </RadioGroup>

            {contactMode === 'existing' && accountContacts.length > 0 && (
              <Autocomplete
                size="small"
                options={accountContacts}
                value={selectedContact}
                onChange={(_, val) => setSelectedContact(val)}
                getOptionLabel={(opt) => `${opt.fullName} (${opt.mobile || opt.email || 'Contact'})`}
                renderInput={(params) => (
                  <TextField {...params} label="Select Account Contact *" />
                )}
              />
            )}
          </Box>
        )}

        {/* STEP 2: DEAL SETUP */}
        {activeStep === 2 && (
          <Box sx={{ p: 2.5, borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Handshake color="success" />
              <Typography variant="subtitle1" fontWeight={800}>Step 3: Opportunity / Deal Setup</Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
              <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
                <TextField
                  label="Opportunity / Deal Name *"
                  fullWidth
                  size="small"
                  required
                  value={form.dealName}
                  onChange={(e) => setForm(prev => ({ ...prev, dealName: e.target.value }))}
                  placeholder="e.g. Apex Fleet - Annual Suspension Supply"
                />
              </Box>

              <TextField
                label="Expected Deal Value (₹) *"
                type="number"
                fullWidth
                size="small"
                required
                value={form.dealValue}
                onChange={(e) => setForm(prev => ({ ...prev, dealValue: e.target.value }))}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>
                }}
                helperText={form.dealValue && !isNaN(Number(form.dealValue)) ? `₹${Number(form.dealValue).toLocaleString('en-IN')}` : 'Editable commercial value'}
              />

              <TextField
                label="Expected Closing Date *"
                type="date"
                fullWidth
                size="small"
                required
                InputLabelProps={{ shrink: true }}
                value={form.expectedCloseDate}
                onChange={(e) => setForm(prev => ({ ...prev, expectedCloseDate: e.target.value }))}
              />

              <FormControl fullWidth size="small" required>
                <InputLabel id="convert-pipeline-label">Sales Pipeline</InputLabel>
                <Select
                  labelId="convert-pipeline-label"
                  value={form.pipelineId || (pipelineList[0]?.id || 1)}
                  label="Sales Pipeline"
                  onChange={(e) => setForm(prev => ({ ...prev, pipelineId: Number(e.target.value) }))}
                >
                  {pipelineList.map(p => (
                    <MenuItem key={p.id} value={p.id}>{p.pipelineName}</MenuItem>
                  ))}
                  {pipelineList.length === 0 && (
                    <MenuItem value={1}>Standard Sales Pipeline</MenuItem>
                  )}
                </Select>
              </FormControl>

              <FormControl fullWidth size="small">
                <InputLabel id="convert-owner-label">Deal Owner (Sales Rep)</InputLabel>
                <Select
                  labelId="convert-owner-label"
                  value={form.dealOwnerId}
                  label="Deal Owner (Sales Rep)"
                  onChange={(e) => setForm(prev => ({ ...prev, dealOwnerId: e.target.value }))}
                >
                  <MenuItem value=""><em>-- Unassigned Pool --</em></MenuItem>
                  {employeeList.map(emp => (
                    <MenuItem key={emp.id} value={String(emp.id)}>
                      {emp.firstName ? `${emp.firstName} ${emp.lastName || ''}`.trim() : (emp.name || emp.fullName || `User #${emp.id}`)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 2.5, px: 3, display: 'flex', justifyContent: 'space-between' }}>
        <Button onClick={onClose} disabled={converting} variant="outlined" sx={{ borderRadius: 999 }}>
          Cancel
        </Button>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          {activeStep > 0 && (
            <Button startIcon={<ArrowBack />} onClick={() => setActiveStep(s => s - 1)} disabled={converting} variant="outlined" sx={{ borderRadius: 999 }}>
              Back
            </Button>
          )}
          {activeStep < 2 ? (
            <Button endIcon={<ArrowForward />} onClick={handleNext} disabled={isAlreadyConverted} variant="contained" sx={{ borderRadius: 999, px: 3 }}>
              Next
            </Button>
          ) : (
            <Button
              variant="contained"
              color="success"
              startIcon={converting ? <CircularProgress size={16} color="inherit" /> : <Transform />}
              onClick={handleConvert}
              disabled={converting || isAlreadyConverted || !form.dealName.trim()}
              sx={{ borderRadius: 999, fontWeight: 700, px: 3 }}
            >
              {converting ? 'Converting Lead...' : 'Complete Conversion'}
            </Button>
          )}
        </Box>
      </DialogActions>
    </Dialog>
  );
}

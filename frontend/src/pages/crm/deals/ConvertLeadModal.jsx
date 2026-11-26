import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, MenuItem, Select, FormControl,
  InputLabel, Typography, Box, IconButton, Alert, alpha, useTheme,
  InputAdornment, CircularProgress
} from '@mui/material';
import { Transform, Close } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { crmService } from '../../../services/crmServices';
import { caEmployeeService } from '../../../services/companyAdminServices';

const EMPTY_ARRAY = [];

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
  const [converting, setConverting] = useState(false);
  const [pipelineList, setPipelineList] = useState(initialPipelines);
  const [employeeList, setEmployeeList] = useState(initialEmployees);

  const [form, setForm] = useState({
    dealName: '',
    dealValue: '',
    expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    pipelineId: 1,
    dealOwnerId: ''
  });

  // Initialize form strictly ONCE when modal opens for the lead - NEVER re-wipe on async list updates
  useEffect(() => {
    if (open && lead) {
      const val = lead.estimatedDealValue != null && lead.estimatedDealValue !== ''
        ? lead.estimatedDealValue
        : (lead.dealValue || lead.estimatedValue || '');

      setForm({
        dealName: `${lead.companyName || lead.leadName || 'Client'} - New Deal`,
        dealValue: val != null && val !== '' ? String(val) : '',
        expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        pipelineId: 1,
        dealOwnerId: lead.assignedEmployeeId ? String(lead.assignedEmployeeId) : ''
      });
    }
  }, [open, lead?.id]);

  // Load pipelines if needed and update pipelineId only if not yet set
  useEffect(() => {
    if (open && companyId) {
      if (initialPipelines.length > 0) {
        setPipelineList(initialPipelines);
        setForm(prev => ({
          ...prev,
          pipelineId: prev.pipelineId || initialPipelines[0]?.id || 1
        }));
      } else {
        crmService.getPipelines(companyId).then(res => {
          const list = res.data?.data || res.data || [];
          if (Array.isArray(list) && list.length > 0) {
            setPipelineList(list);
            setForm(prev => ({
              ...prev,
              pipelineId: prev.pipelineId || list[0].id
            }));
          }
        }).catch(() => {});
      }
    }
  }, [open, companyId, initialPipelines]);

  // Load employees if needed and update dealOwnerId only if not yet set
  useEffect(() => {
    if (open && companyId) {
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
    }
  }, [open, companyId, initialEmployees, lead?.assignedEmployeeId]);

  const handleConvert = async () => {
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
        pipelineId: form.pipelineId ? parseInt(form.pipelineId, 10) : 1
      });

      const data = res.data?.data || res.data || {};
      toast.success(data.message || 'Lead converted successfully into Customer Account and Deal! 🚀');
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
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Transform sx={{ color: theme.palette.success.main }} />
          <Typography variant="h6" fontWeight={800}>
            Convert Lead to Account & Deal
          </Typography>
        </Box>
        <IconButton onClick={onClose} size="small" disabled={converting}><Close /></IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <Alert severity="info" sx={{ mb: 2.5, borderRadius: 1 }}>
          Converting this lead will automatically:
          <Box component="ul" sx={{ m: 0, pl: 2, mt: 0.5 }}>
            <li>Create or link a permanent <strong>Customer Account</strong>.</li>
            <li>Create <strong>{lead.leadName}</strong> as Primary Account Contact.</li>
            <li>Open a new revenue <strong>Deal</strong> in the chosen sales pipeline.</li>
            <li>Mark this lead status as <strong>Convert to Deal</strong>.</li>
          </Box>
        </Alert>

        {/* Lead Summary Info */}
        <Box sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), borderRadius: 1, mb: 2.5, border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.12) }}>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase' }}>
            Lead Details to Convert
          </Typography>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 0.5 }}>
            {lead.leadName} {lead.companyName ? `(${lead.companyName})` : ''}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Phone: {lead.mobile} • Email: {lead.email || 'N/A'} • Location: {[lead.city, lead.state].filter(Boolean).join(', ') || 'N/A'}
          </Typography>
        </Box>

        {/* Form Controls - Clean CSS Grid */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2.5
        }}>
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
            label="Deal Value (₹) *"
            type="number"
            fullWidth
            size="small"
            required
            value={form.dealValue}
            onChange={(e) => setForm(prev => ({ ...prev, dealValue: e.target.value }))}
            placeholder="e.g. 250000"
            InputProps={{
              startAdornment: <InputAdornment position="start">₹</InputAdornment>
            }}
            helperText={form.dealValue && !isNaN(Number(form.dealValue)) ? `₹${Number(form.dealValue).toLocaleString('en-IN')}` : 'Editable commercial value'}
          />

          <TextField
            label="Target Close Date *"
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
      </DialogContent>

      <DialogActions sx={{ p: 2.5, px: 3, display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
        <Button onClick={onClose} disabled={converting} variant="outlined" sx={{ borderRadius: 999 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="success"
          startIcon={converting ? <CircularProgress size={16} color="inherit" /> : <Transform />}
          onClick={handleConvert}
          disabled={converting || !form.dealName.trim()}
          sx={{ borderRadius: 999, fontWeight: 700, px: 3 }}
        >
          {converting ? 'Converting Lead...' : 'Convert to Account & Deal'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

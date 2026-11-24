import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, TextField, Button, MenuItem,
  FormControl, InputLabel, Select, CircularProgress, IconButton,
  alpha, Chip, Avatar, Stack
} from '@mui/material';
import { ArrowBack, Save, Event, Person, Business, AltRoute as RouteIcon } from '@mui/icons-material';
import { fetchVisitDetails, createVisit, updateVisit, clearCurrentVisit } from '../../redux/slices/visitSlice';
import { toast } from 'react-hot-toast';
import { caEmployeeService } from '../../services/companyAdminServices';
import { commerceService } from '../../services/commerceServices';
import { fieldSalesService } from '../../services/fieldSalesServices';

const VISIT_TYPES = ['Customer Visit', 'Dealer Visit', 'Lead Visit'];
const PURPOSES = ['Order Collection', 'Product Demo', 'Follow-Up', 'Complaint Resolution', 'Payment Collection', 'Relationship Visit', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const PRIORITY_COLORS = { Low: '#22c55e', Medium: '#f59e0b', High: '#ef4444', Urgent: '#dc2626' };

export default function VisitFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { currentVisit, detailsLoading, actionLoading } = useSelector(s => s.visits);

  const [employees, setEmployees] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [visitCustomers, setVisitCustomers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [formData, setFormData] = useState({
    employeeId: user?.id || '',
    visitDate: new Date().toISOString().split('T')[0],
    visitTime: '09:00',
    visitType: 'Customer Visit',
    leadId: '',
    customerId: '',
    visitCustomerId: '',
    dealerId: '',
    routeId: '',
    purpose: '',
    priority: 'Medium',
    status: 'Planned',
    remarks: ''
  });

  // Load lookup data for dropdowns
  useEffect(() => {
    if (user?.companyId) {
      Promise.allSettled([
        caEmployeeService.getAll(user.companyId, { page: 1, pageSize: 500 }),
        commerceService.getDealers(user.companyId, { page: 1, pageSize: 500 }),
        fieldSalesService.getVisitCustomers(user.companyId, { page: 1, pageSize: 500, status: 'Active' }),
        fieldSalesService.getRoutes(user.companyId, { page: 1, pageSize: 200, status: 'Active' }),
      ]).then(([empRes, dealerRes, custRes, routeRes]) => {
        if (empRes.status === 'fulfilled') {
          const d = empRes.value.data?.data;
          setEmployees(Array.isArray(d) ? d : (d?.items || []));
        }
        if (dealerRes.status === 'fulfilled') {
          const d = dealerRes.value.data?.data;
          setDealers(Array.isArray(d) ? d : (d?.items || []));
        }
        if (custRes.status === 'fulfilled') {
          const d = custRes.value.data?.data;
          setVisitCustomers(Array.isArray(d) ? d : (d?.items || []));
        }
        if (routeRes.status === 'fulfilled') {
          const d = routeRes.value.data?.data;
          setRoutes(Array.isArray(d) ? d : (d?.items || []));
        }
        setLoadingLookups(false);
      });
    }
  }, [user?.companyId]);

  useEffect(() => {
    if (isEdit && user?.companyId) {
      dispatch(fetchVisitDetails({ companyId: user.companyId, id }));
    }
    return () => { dispatch(clearCurrentVisit()); };
  }, [dispatch, id, isEdit, user?.companyId]);

  useEffect(() => {
    if (isEdit && currentVisit) {
      setFormData({
        employeeId: currentVisit.employeeId || '',
        visitDate: currentVisit.visitDate ? currentVisit.visitDate.split('T')[0] : '',
        visitTime: currentVisit.visitTime ? currentVisit.visitTime.substring(0, 5) : '',
        visitType: currentVisit.visitType || 'Customer Visit',
        leadId: currentVisit.leadId || '',
        customerId: currentVisit.customerId || '',
        visitCustomerId: currentVisit.visitCustomerId || '',
        dealerId: currentVisit.dealerId || '',
        routeId: currentVisit.routeId || '',
        purpose: currentVisit.purpose || '',
        priority: currentVisit.priority || 'Medium',
        status: currentVisit.status || 'Planned',
        remarks: currentVisit.remarks || ''
      });
    }
  }, [currentVisit, isEdit]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.visitDate || !formData.visitType || !formData.purpose) {
      toast.error('Please fill all required fields');
      return;
    }

    const payload = { ...formData };
    if (payload.visitType === 'Lead Visit') {
      payload.customerId = null;
      payload.visitCustomerId = null;
      payload.dealerId = null;
    }
    if (payload.visitType === 'Customer Visit') {
      payload.leadId = null;
      payload.dealerId = null;
    }
    if (payload.visitType === 'Dealer Visit') {
      payload.leadId = null;
      payload.customerId = null;
      payload.visitCustomerId = null;
    }
    // Clean empty strings to null
    if (!payload.leadId) payload.leadId = null;
    if (!payload.customerId) payload.customerId = null;
    if (!payload.visitCustomerId) payload.visitCustomerId = null;
    if (!payload.dealerId) payload.dealerId = null;
    if (!payload.routeId) payload.routeId = null;

    if (!payload.visitTime) {
      payload.visitTime = null;
    } else if (payload.visitTime.length === 5) {
      payload.visitTime += ':00'; // ASP.NET Core TimeSpan parsing safety
    }
    if (!payload.employeeId) payload.employeeId = user?.id;

    try {
      if (isEdit) {
        await dispatch(updateVisit({ companyId: user.companyId, id, data: payload })).unwrap();
        toast.success('Visit updated successfully');
      } else {
        await dispatch(createVisit({ companyId: user.companyId, data: payload })).unwrap();
        toast.success('Visit planned successfully!');
      }
      navigate('/ca/field-sales/visits');
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Operation failed');
    }
  };

  if (isEdit && detailsLoading) return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={40} />
      <Typography color="text.secondary">Loading visit data...</Typography>
    </Box>
  );

  return (
    <Box sx={{ p: 3, maxWidth: 900, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4, gap: 2 }}>
        <IconButton onClick={() => navigate('/ca/field-sales/visits')} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <ArrowBack />
        </IconButton>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>{isEdit ? 'Edit Visit Plan' : 'Plan New Visit'}</Typography>
          <Typography variant="body2" color="text.secondary">
            {isEdit ? `Editing visit ${currentVisit?.visitNumber}` : 'Schedule a field sales visit'}
          </Typography>
        </Box>
        {isEdit && currentVisit?.visitNumber && (
          <Chip label={currentVisit.visitNumber} variant="outlined" sx={{ ml: 'auto', fontWeight: 700 }} />
        )}
      </Box>

      <form onSubmit={handleSubmit}>
        {/* Section: Schedule & Employee */}
        <Paper sx={{ p: 3.5, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ p: 1, bgcolor: alpha('#6366f1', 0.1), borderRadius: 1.5, color: '#6366f1', display: 'flex' }}><Event /></Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Schedule & Assigned Executive</Typography>
          </Box>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth label="Visit Date" type="date" name="visitDate" value={formData.visitDate} onChange={handleChange} required
                InputLabelProps={{ shrink: true }} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField fullWidth label="Visit Time" type="time" name="visitTime" value={formData.visitTime} onChange={handleChange}
                InputLabelProps={{ shrink: true }} sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="sales-exec-label">Sales Executive</InputLabel>
                <Select labelId="sales-exec-label" name="employeeId" value={formData.employeeId} onChange={handleChange} label="Sales Executive">
                  {loadingLookups ? (
                    <MenuItem disabled>Loading employees...</MenuItem>
                  ) : employees.length === 0 ? (
                    <MenuItem disabled>No employees found</MenuItem>
                  ) : employees.map(e => (
                    <MenuItem key={e.id} value={e.id}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem', bgcolor: '#6366f1' }}>
                          {(e.firstName || e.fullName || '?')[0]}
                        </Avatar>
                        <Typography variant="body2">{e.fullName || `${e.firstName || ''} ${e.lastName || ''}`.trim()}</Typography>
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>

        {/* Section: Visit Target & Route */}
        <Paper sx={{ p: 3.5, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ p: 1, bgcolor: alpha('#8b5cf6', 0.1), borderRadius: 1.5, color: '#8b5cf6', display: 'flex' }}><Business /></Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Target & Route Master</Typography>
          </Box>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <FormControl fullWidth required sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="visit-type-label">Visit Type</InputLabel>
                <Select
                  labelId="visit-type-label"
                  name="visitType"
                  value={formData.visitType}
                  onChange={e => {
                    setFormData({ ...formData, visitType: e.target.value, leadId: '', customerId: '', visitCustomerId: '', dealerId: '' });
                  }}
                  label="Visit Type"
                >
                  {VISIT_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 8 }}>
              {formData.visitType === 'Customer Visit' && (
                <FormControl fullWidth required sx={{ minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                  <InputLabel id="visit-customer-label">Visit Customer / Outlet</InputLabel>
                  <Select
                    labelId="visit-customer-label"
                    name="visitCustomerId"
                    value={formData.visitCustomerId}
                    onChange={handleChange}
                    label="Visit Customer / Outlet"
                  >
                    <MenuItem value=""><em>-- Select Visit Customer Outlet --</em></MenuItem>
                    {loadingLookups ? <MenuItem disabled>Loading customers...</MenuItem> :
                      visitCustomers.map(c => (
                        <MenuItem key={c.id} value={c.id}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Avatar sx={{ width: 22, height: 22, fontSize: '0.65rem', bgcolor: '#3b82f6' }}>{(c.shopOrCompanyName || c.customerName || 'C')[0]}</Avatar>
                            <Typography variant="body2" fontWeight={600}>
                              {c.shopOrCompanyName || c.customerName}
                              {c.shopOrCompanyName && c.customerName ? ` (${c.customerName})` : ''}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">[{c.customerCode}]</Typography>
                          </Stack>
                        </MenuItem>
                      ))
                    }
                  </Select>
                </FormControl>
              )}

              {formData.visitType === 'Dealer Visit' && (
                <FormControl fullWidth sx={{ minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                  <InputLabel id="dealer-label">Dealer</InputLabel>
                  <Select
                    labelId="dealer-label"
                    name="dealerId"
                    value={formData.dealerId}
                    onChange={handleChange}
                    label="Dealer"
                  >
                    <MenuItem value=""><em>-- Select Dealer --</em></MenuItem>
                    {loadingLookups ? <MenuItem disabled>Loading...</MenuItem> :
                      dealers.map(d => (
                        <MenuItem key={d.id} value={d.id}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Avatar sx={{ width: 22, height: 22, fontSize: '0.65rem', bgcolor: '#8b5cf6' }}>{(d.dealerName || 'D')[0]}</Avatar>
                            <Typography variant="body2">{d.dealerName}</Typography>
                          </Stack>
                        </MenuItem>
                      ))
                    }
                  </Select>
                </FormControl>
              )}

              {formData.visitType === 'Lead Visit' && (
                <TextField fullWidth label="Lead ID" name="leadId" type="number" value={formData.leadId} onChange={handleChange}
                  helperText="Enter the Lead ID from CRM" sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
              )}
            </Grid>

            {/* Route Master Dropdown */}
            <Grid size={{ xs: 12 }}>
              <FormControl fullWidth sx={{ minWidth: 220, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="route-corridor-label">Route Corridor (Optional)</InputLabel>
                <Select
                  labelId="route-corridor-label"
                  name="routeId"
                  value={formData.routeId}
                  onChange={handleChange}
                  label="Route Corridor (Optional)"
                >
                  <MenuItem value=""><em>-- No Route Assigned --</em></MenuItem>
                  {routes.map(r => (
                    <MenuItem key={r.id} value={r.id}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <RouteIcon fontSize="small" color="action" />
                        <Typography variant="body2">{r.routeName} ({r.routeCode}) {r.cityName ? `• ${r.cityName}` : ''}</Typography>
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>

        {/* Section: Visit Details */}
        <Paper sx={{ p: 3.5, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Box sx={{ p: 1, bgcolor: alpha('#f59e0b', 0.1), borderRadius: 1.5, color: '#f59e0b', display: 'flex' }}><Person /></Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Visit Details</Typography>
          </Box>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth required sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="purpose-label">Purpose</InputLabel>
                <Select labelId="purpose-label" name="purpose" value={formData.purpose} onChange={handleChange} label="Purpose">
                  {PURPOSES.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="priority-label">Priority</InputLabel>
                <Select labelId="priority-label" name="priority" value={formData.priority} onChange={handleChange} label="Priority">
                  {PRIORITIES.map(p => (
                    <MenuItem key={p} value={p}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: PRIORITY_COLORS[p] }} />
                        {p}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth multiline rows={3} label="Remarks / Special Instructions" name="remarks"
                value={formData.remarks} onChange={handleChange} placeholder="Add any details, agenda or prep notes..."
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
            </Grid>
          </Grid>
        </Paper>

        {/* Buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" onClick={() => navigate('/ca/field-sales/visits')} sx={{ borderRadius: 2, px: 3, fontWeight: 600 }}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={actionLoading} startIcon={actionLoading ? <CircularProgress size={18} /> : <Save />}
            sx={{ borderRadius: 2, px: 4, fontWeight: 700, bgcolor: 'primary.main', '&:hover': { bgcolor: 'primary.dark' } }}>
            {actionLoading ? 'Saving...' : isEdit ? 'Update Visit' : 'Schedule Visit'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}

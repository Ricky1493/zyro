import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Typography, Paper, Grid, TextField, Button, MenuItem,
  FormControl, InputLabel, Select, CircularProgress, IconButton,
  alpha, Table, TableBody, TableCell, TableHead, TableRow, Chip,
  Avatar, Stack
} from '@mui/material';
import { ArrowBack, Save, Add, Delete, Map, AltRoute as RouteIcon } from '@mui/icons-material';
import { fetchBeatPlanDetails, createBeatPlan, updateBeatPlan, clearCurrentPlan } from '../../redux/slices/beatPlanSlice';
import { toast } from 'react-hot-toast';
import { caEmployeeService } from '../../services/companyAdminServices';
import { commerceService } from '../../services/commerceServices';
import { fieldSalesService } from '../../services/fieldSalesServices';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const FREQUENCIES = ['Daily', 'Weekly', 'Bi-Weekly', 'Monthly'];

export default function BeatPlanFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { currentPlan, detailsLoading, saveLoading } = useSelector(s => s.beatPlans);

  const [employees, setEmployees] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [visitCustomers, setVisitCustomers] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  const [formData, setFormData] = useState({
    beatName: '',
    salesExecutiveId: user?.id || '',
    area: '',
    route: '',
    routeId: '',
    dayOfWeek: 'Monday',
    status: 'Active',
    items: []
  });

  // Load lookup data
  useEffect(() => {
    if (user?.companyId) {
      Promise.allSettled([
        caEmployeeService.getAll(user.companyId, { page: 1, pageSize: 500 }),
        commerceService.getDealers(user.companyId, { page: 1, pageSize: 500 }),
        commerceService.getCustomers(user.companyId, { page: 1, pageSize: 500 }),
        fieldSalesService.getVisitCustomers(user.companyId, { page: 1, pageSize: 500, status: 'Active' }),
        fieldSalesService.getRoutes(user.companyId, { page: 1, pageSize: 200, status: 'Active' }),
      ]).then(([empRes, dealerRes, custRes, visitCustRes, routeRes]) => {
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
          setCustomers(Array.isArray(d) ? d : (d?.items || []));
        }
        if (visitCustRes.status === 'fulfilled') {
          const d = visitCustRes.value.data?.data;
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
      dispatch(fetchBeatPlanDetails({ companyId: user.companyId, id }));
    }
    return () => { dispatch(clearCurrentPlan()); };
  }, [dispatch, id, isEdit, user?.companyId]);

  useEffect(() => {
    if (isEdit && currentPlan) {
      setFormData({
        beatName: currentPlan.beatName || '',
        salesExecutiveId: currentPlan.salesExecutiveId || '',
        area: currentPlan.area || '',
        route: currentPlan.route || '',
        routeId: currentPlan.routeId || '',
        dayOfWeek: currentPlan.dayOfWeek || 'Monday',
        status: currentPlan.status || 'Active',
        items: currentPlan.items?.map(i => ({
          ...i,
          targetType: i.visitCustomerId ? 'Visit Customer' : i.dealerId ? 'Dealer' : 'Customer',
        })) || []
      });
    }
  }, [currentPlan, isEdit]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleAddItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, {
        sequenceNumber: formData.items.length + 1,
        targetType: 'Visit Customer',
        dealerId: '',
        customerId: '',
        visitCustomerId: '',
        visitFrequency: 'Weekly'
      }]
    });
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    // When type changes, clear the other IDs
    if (field === 'targetType') {
      newItems[index].dealerId = '';
      newItems[index].customerId = '';
      newItems[index].visitCustomerId = '';
    }
    setFormData({ ...formData, items: newItems });
  };

  const handleRemoveItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    newItems.forEach((item, i) => item.sequenceNumber = i + 1);
    setFormData({ ...formData, items: newItems });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.beatName || !formData.salesExecutiveId) {
      toast.error('Please fill Beat Name and Sales Executive');
      return;
    }

    // Clean up items - set the right IDs to null
    const cleanItems = formData.items.map(item => ({
      sequenceNumber: item.sequenceNumber,
      visitFrequency: item.visitFrequency || 'Weekly',
      dealerId: item.targetType === 'Dealer' ? (parseInt(item.dealerId) || null) : null,
      customerId: item.targetType === 'Customer' ? (parseInt(item.customerId) || null) : null,
      visitCustomerId: item.targetType === 'Visit Customer' ? (parseInt(item.visitCustomerId) || null) : null,
    }));

    const payload = {
      ...formData,
      salesExecutiveId: parseInt(formData.salesExecutiveId),
      routeId: formData.routeId ? parseInt(formData.routeId) : null,
      items: cleanItems
    };

    try {
      if (isEdit) {
        await dispatch(updateBeatPlan({ companyId: user.companyId, id, data: payload })).unwrap();
        toast.success('Beat plan updated!');
      } else {
        await dispatch(createBeatPlan({ companyId: user.companyId, data: payload })).unwrap();
        toast.success('Beat plan created!');
      }
      navigate('/ca/field-sales/beat-plans');
    } catch (err) {
      toast.error(typeof err === 'string' ? err : 'Operation failed');
    }
  };

  if (isEdit && detailsLoading) return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 8, gap: 2 }}>
      <CircularProgress size={40} /><Typography color="text.secondary">Loading beat plan...</Typography>
    </Box>
  );

  return (
    <Box sx={{ p: 3, maxWidth: 1000, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4, gap: 2 }}>
        <IconButton onClick={() => navigate('/ca/field-sales/beat-plans')} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
          <ArrowBack />
        </IconButton>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, bgcolor: alpha('#8b5cf6', 0.1), borderRadius: 2, color: '#8b5cf6', display: 'flex' }}><Map /></Box>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 800 }}>{isEdit ? 'Edit Beat Plan' : 'Create Beat Plan'}</Typography>
            <Typography variant="body2" color="text.secondary">Define weekly route circuit for field sales executive</Typography>
          </Box>
        </Box>
      </Box>

      <form onSubmit={handleSubmit} id="beatPlanForm">
        {/* Basic Info */}
        <Paper sx={{ p: 3.5, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Beat Plan Details</Typography>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth required label="Beat Plan Name" name="beatName" value={formData.beatName}
                onChange={handleChange} placeholder="e.g., North Zone - Monday Circuit"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth required sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="sales-exec-label">Sales Executive</InputLabel>
                <Select labelId="sales-exec-label" name="salesExecutiveId" value={formData.salesExecutiveId} onChange={handleChange} label="Sales Executive">
                  {loadingLookups ? (
                    <MenuItem disabled>Loading...</MenuItem>
                  ) : employees.length === 0 ? (
                    <MenuItem disabled>No employees found</MenuItem>
                  ) : employees.map(e => (
                    <MenuItem key={e.id} value={e.id}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem', bgcolor: '#6366f1' }}>{(e.firstName || e.fullName || '?')[0]}</Avatar>
                        <Typography variant="body2">{e.fullName || `${e.firstName} ${e.lastName}`.trim()} — {e.roleName || 'Employee'}</Typography>
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth sx={{ minWidth: 200, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="route-corridor-label">Route Corridor (Route Master)</InputLabel>
                <Select labelId="route-corridor-label" name="routeId" value={formData.routeId} onChange={handleChange} label="Route Corridor (Route Master)">
                  <MenuItem value=""><em>-- Select Route Master --</em></MenuItem>
                  {routes.map(r => (
                    <MenuItem key={r.id} value={r.id}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <RouteIcon fontSize="small" color="action" />
                        <Typography variant="body2">{r.routeName} ({r.routeCode})</Typography>
                      </Stack>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Area / Zone" name="area" value={formData.area}
                onChange={handleChange} placeholder="e.g., Andheri West / Sector 18"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 6 }}>
              <FormControl fullWidth required sx={{ minWidth: 160, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="day-of-week-label">Day of Week</InputLabel>
                <Select labelId="day-of-week-label" name="dayOfWeek" value={formData.dayOfWeek} onChange={handleChange} label="Day of Week">
                  {DAYS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 6 }}>
              <FormControl fullWidth sx={{ minWidth: 140, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}>
                <InputLabel id="plan-status-label">Status</InputLabel>
                <Select labelId="plan-status-label" name="status" value={formData.status} onChange={handleChange} label="Status">
                  <MenuItem value="Active"><Chip label="Active" size="small" color="success" /></MenuItem>
                  <MenuItem value="Inactive"><Chip label="Inactive" size="small" color="default" /></MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>

        {/* Beat Plan Items */}
        <Paper sx={{ p: 3.5, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Visit Targets / Customer Outlets</Typography>
              <Typography variant="caption" color="text.secondary">{formData.items.length} target stop(s) added</Typography>
            </Box>
            <Button startIcon={<Add />} variant="outlined" onClick={handleAddItem} sx={{ borderRadius: 2, fontWeight: 700 }}>
              Add Stop
            </Button>
          </Box>

          {formData.items.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 5, border: '2px dashed', borderColor: 'divider', borderRadius: 3 }}>
              <Map sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
              <Typography variant="body2" color="text.secondary">No targets added yet. Click "Add Stop" to add visit customer outlets or dealers to this beat plan.</Typography>
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                  <TableCell width={50} sx={{ fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase' }}>Seq</TableCell>
                  <TableCell width={150} sx={{ fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase' }}>Target Type</TableCell>
                  <TableCell sx={{ fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase' }}>Visit Customer / Dealer</TableCell>
                  <TableCell width={150} sx={{ fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase' }}>Frequency</TableCell>
                  <TableCell width={60} />
                </TableRow>
              </TableHead>
              <TableBody>
                {formData.items.map((item, index) => (
                  <TableRow key={index} sx={{ '& td': { py: 1 } }}>
                    <TableCell>
                      <Chip label={item.sequenceNumber} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Select size="small" value={item.targetType || 'Visit Customer'}
                        onChange={e => handleItemChange(index, 'targetType', e.target.value)}
                        sx={{ borderRadius: 2, minWidth: 140 }}>
                        <MenuItem value="Visit Customer">Visit Customer</MenuItem>
                        <MenuItem value="Dealer">Dealer</MenuItem>
                        <MenuItem value="Customer">Retail Client</MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {(item.targetType || 'Visit Customer') === 'Visit Customer' ? (
                        <Select size="small" value={item.visitCustomerId || ''} displayEmpty
                          onChange={e => handleItemChange(index, 'visitCustomerId', e.target.value)}
                          sx={{ borderRadius: 2, minWidth: 260 }}>
                          <MenuItem value=""><em>— Select Visit Customer —</em></MenuItem>
                          {loadingLookups ? <MenuItem disabled>Loading...</MenuItem> :
                            visitCustomers.map(vc => (
                              <MenuItem key={vc.id} value={vc.id}>
                                <Stack direction="row" alignItems="center" spacing={1}>
                                  <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: '#3b82f6' }}>{(vc.shopOrCompanyName || vc.customerName || 'C')[0]}</Avatar>
                                  <Typography variant="body2">{vc.shopOrCompanyName || vc.customerName} [{vc.customerCode}]</Typography>
                                </Stack>
                              </MenuItem>
                            ))
                          }
                        </Select>
                      ) : item.targetType === 'Dealer' ? (
                        <Select size="small" value={item.dealerId || ''} displayEmpty
                          onChange={e => handleItemChange(index, 'dealerId', e.target.value)}
                          sx={{ borderRadius: 2, minWidth: 240 }}>
                          <MenuItem value=""><em>— Select Dealer —</em></MenuItem>
                          {loadingLookups ? <MenuItem disabled>Loading...</MenuItem> :
                            dealers.map(d => (
                              <MenuItem key={d.id} value={d.id}>
                                <Stack direction="row" alignItems="center" spacing={1}>
                                  <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: '#8b5cf6' }}>{(d.dealerName || 'D')[0]}</Avatar>
                                  <Typography variant="body2">{d.dealerName}</Typography>
                                </Stack>
                              </MenuItem>
                            ))
                          }
                        </Select>
                      ) : (
                        <Select size="small" value={item.customerId || ''} displayEmpty
                          onChange={e => handleItemChange(index, 'customerId', e.target.value)}
                          sx={{ borderRadius: 2, minWidth: 240 }}>
                          <MenuItem value=""><em>— Select Retail Customer —</em></MenuItem>
                          {loadingLookups ? <MenuItem disabled>Loading...</MenuItem> :
                            customers.map(c => (
                              <MenuItem key={c.id} value={c.id}>
                                <Stack direction="row" alignItems="center" spacing={1}>
                                  <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: '#10b981' }}>{(c.customerName || 'C')[0]}</Avatar>
                                  <Typography variant="body2">{c.customerName}</Typography>
                                </Stack>
                              </MenuItem>
                            ))
                          }
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select size="small" value={item.visitFrequency || 'Weekly'}
                        onChange={e => handleItemChange(index, 'visitFrequency', e.target.value)}
                        sx={{ borderRadius: 2, minWidth: 120 }}>
                        {FREQUENCIES.map(f => <MenuItem key={f} value={f}>{f}</MenuItem>)}
                      </Select>
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" color="error" onClick={() => handleRemoveItem(index)}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Paper>

        {/* Actions */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button variant="outlined" onClick={() => navigate('/ca/field-sales/beat-plans')} sx={{ borderRadius: 2, px: 3 }}>Cancel</Button>
          <Button type="submit" form="beatPlanForm" variant="contained" startIcon={saveLoading ? <CircularProgress size={16} /> : <Save />}
            disabled={saveLoading} sx={{ borderRadius: 2, px: 4, fontWeight: 700 }}>
            {saveLoading ? 'Saving...' : isEdit ? 'Update Beat Plan' : 'Save Beat Plan'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}

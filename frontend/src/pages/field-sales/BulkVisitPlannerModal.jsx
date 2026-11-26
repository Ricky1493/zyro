import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Box, Typography, Button, TextField, MenuItem, Grid,
  FormControl, InputLabel, Select, Checkbox, FormControlLabel,
  FormGroup, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Chip, IconButton, Alert, CircularProgress, Divider,
  Stack, Tooltip, Paper, Switch
} from '@mui/material';
import {
  Close, EventNote, Route as RouteIcon, Map, Person,
  CheckCircle, AddCircle, Schedule, Delete, Visibility
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import { fieldSalesService } from '../../services/fieldSalesServices';

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PURPOSES = [
  'Order Collection',
  'Payment Collection',
  'Stock & Shelf Audit',
  'Routine Relationship Visit',
  'Product Demo & Sampling',
  'Complaint & Return Resolution'
];

export default function BulkVisitPlannerModal({
  open,
  onClose,
  companyId,
  initialBeatPlan = null,
  onSuccess
}) {
  const [plannerMode, setPlannerMode] = useState('beat'); // 'beat' | 'route' | 'custom'
  
  // Lookups
  const [employees, setEmployees] = useState([]);
  const [beatPlans, setBeatPlans] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [loadingLookups, setLoadingLookups] = useState(true);

  // Form selections
  const [selectedBeatId, setSelectedBeatId] = useState('');
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);
  
  // Schedule settings
  const todayStr = new Date().toISOString().split('T')[0];
  const nextWeekStr = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextWeekStr);
  const [selectedDays, setSelectedDays] = useState(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  const [defaultPurpose, setDefaultPurpose] = useState('Order Collection');
  const [priority, setPriority] = useState('Medium');
  const [startTime, setStartTime] = useState('09:30');
  const [staggerMinutes, setStaggerMinutes] = useState(45); // auto-increment time between stops
  const [autoStaggerTime, setAutoStaggerTime] = useState(true);

  // Preview generated visits
  const [previewVisits, setPreviewVisits] = useState([]);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Load Lookups on open
  useEffect(() => {
    if (!open || !companyId) return;

    setLoadingLookups(true);
    Promise.allSettled([
      fieldSalesService.getTeamEmployees(companyId),
      fieldSalesService.getBeatPlans(companyId, { page: 1, pageSize: 200 }),
      fieldSalesService.getRoutes(companyId, { page: 1, pageSize: 200, status: 'Active' }),
      fieldSalesService.getVisitCustomers(companyId, { page: 1, pageSize: 500, status: 'Active' })
    ]).then(([empRes, beatRes, routeRes, custRes]) => {
      if (empRes.status === 'fulfilled') setEmployees(empRes.value.data?.data || []);
      if (beatRes.status === 'fulfilled') setBeatPlans(beatRes.value.data?.data?.items || []);
      if (routeRes.status === 'fulfilled') setRoutes(routeRes.value.data?.data?.items || []);
      if (custRes.status === 'fulfilled') setAllCustomers(custRes.value.data?.data?.items || []);
      setLoadingLookups(false);
    });
  }, [open, companyId]);

  // Pre-fill if initialBeatPlan provided
  useEffect(() => {
    if (initialBeatPlan && open) {
      setPlannerMode('beat');
      setSelectedBeatId(initialBeatPlan.id);
      if (initialBeatPlan.salesExecutiveId) {
        setSelectedEmployeeId(initialBeatPlan.salesExecutiveId);
      }
      if (initialBeatPlan.dayOfWeek) {
        setSelectedDays([initialBeatPlan.dayOfWeek]);
      }
    }
  }, [initialBeatPlan, open]);

  // Handle Beat Selection
  const handleBeatChange = async (beatId) => {
    setSelectedBeatId(beatId);
    if (!beatId) return;
    try {
      const res = await fieldSalesService.getBeatPlanById(companyId, beatId);
      const plan = res.data?.data;
      if (plan) {
        if (plan.salesExecutiveId) setSelectedEmployeeId(plan.salesExecutiveId);
        if (plan.dayOfWeek) setSelectedDays([plan.dayOfWeek]);
        if (plan.routeId) setSelectedRouteId(plan.routeId);
        
        // Extract customer IDs
        const custIds = (plan.items || [])
          .map(i => i.visitCustomerId || i.dealerId || i.customerId)
          .filter(Boolean);
        setSelectedCustomerIds(custIds);
      }
    } catch {
      // ignore
    }
  };

  // Handle Route Selection
  const handleRouteChange = (routeId) => {
    setSelectedRouteId(routeId);
    if (!routeId) {
      setSelectedCustomerIds([]);
      return;
    }
    // Filter customers on this route
    const matched = allCustomers.filter(c => c.routeId === parseInt(routeId));
    setSelectedCustomerIds(matched.map(c => c.id));
  };

  const toggleDay = (day) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  // Helper to get day name from Date
  const getDayName = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  };

  // Generate preview of scheduled visits
  const handleGeneratePreview = () => {
    if (!selectedEmployeeId) {
      toast.error('Please select an assigned Field Sales Executive');
      return;
    }
    if (selectedCustomerIds.length === 0) {
      toast.error('No target customer outlets selected');
      return;
    }
    if (!startDate || !endDate) {
      toast.error('Please specify valid start and end dates');
      return;
    }

    setIsGeneratingPreview(true);

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      toast.error('Start date cannot be after End date');
      setIsGeneratingPreview(false);
      return;
    }

    // Resolve target customers metadata
    const targetOutlets = selectedCustomerIds.map(id => {
      const found = allCustomers.find(c => c.id === id);
      return {
        id,
        name: found?.customerName || found?.shopOrCompanyName || `Outlet #${id}`,
        shopName: found?.shopOrCompanyName || '',
        routeId: found?.routeId || selectedRouteId || null,
        mobile: found?.mobile || '',
        address: found?.address || ''
      };
    });

    const generated = [];
    const curr = new Date(start);

    while (curr <= end) {
      const dayName = getDayName(curr);
      if (selectedDays.includes(dayName)) {
        const dateIso = curr.toISOString().split('T')[0];
        
        let [baseHours, baseMinutes] = startTime.split(':').map(Number);
        if (isNaN(baseHours)) baseHours = 9;
        if (isNaN(baseMinutes)) baseMinutes = 30;

        targetOutlets.forEach((outlet, idx) => {
          let visitTimeStr = `${String(baseHours).padStart(2, '0')}:${String(baseMinutes).padStart(2, '0')}:00`;
          
          if (autoStaggerTime) {
            const totalMins = baseHours * 60 + baseMinutes + (idx * staggerMinutes);
            const slotHour = Math.floor(totalMins / 60) % 24;
            const slotMin = totalMins % 60;
            visitTimeStr = `${String(slotHour).padStart(2, '0')}:${String(slotMin).padStart(2, '0')}:00`;
          }

          generated.push({
            tempId: `${dateIso}-${outlet.id}-${idx}`,
            visitDate: dateIso,
            visitTime: visitTimeStr,
            dayName,
            visitCustomerId: outlet.id,
            customerName: outlet.name,
            shopName: outlet.shopName,
            routeId: outlet.routeId,
            purpose: defaultPurpose,
            priority,
            remarks: `Bulk Planned for ${dayName} circuit`
          });
        });
      }
      curr.setDate(curr.getDate() + 1);
    }

    setPreviewVisits(generated);
    setIsGeneratingPreview(false);

    if (generated.length === 0) {
      toast('No visits generated matching selected days in this date range.', { icon: 'ℹ️' });
    } else {
      toast.success(`Generated preview for ${generated.length} planned visits!`);
    }
  };

  const handleRemovePreviewItem = (tempId) => {
    setPreviewVisits(previewVisits.filter(v => v.tempId !== tempId));
  };

  // Submit Bulk Creation
  const handleConfirmAndSchedule = async () => {
    if (previewVisits.length === 0) {
      toast.error('No visits to schedule. Click Generate Preview first.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        employeeId: parseInt(selectedEmployeeId),
        visits: previewVisits.map(v => ({
          visitDate: v.visitDate,
          visitTime: v.visitTime,
          visitType: 'Visit Customer',
          visitCustomerId: v.visitCustomerId,
          routeId: v.routeId ? parseInt(v.routeId) : null,
          purpose: v.purpose,
          priority: v.priority,
          remarks: v.remarks
        }))
      };

      const res = await fieldSalesService.bulkCreateVisits(companyId, payload);
      const count = res.data?.data?.createdCount || previewVisits.length;
      toast.success(`Successfully scheduled ${count} field visits!`);
      if (onSuccess) onSuccess(count);
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to schedule bulk visits';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, bgcolor: '#eef2ff', borderRadius: 1, color: '#4f46e5', display: 'flex' }}>
            <EventNote />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>Bulk Visit & Beat Schedule Planner</Typography>
            <Typography variant="body2" color="text.secondary">
              Mass schedule recurring dealer beats and customer circuits across multiple days in one click
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small"><Close /></IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        {loadingLookups ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
            <CircularProgress size={36} />
          </Box>
        ) : (
          <Grid container spacing={3}>
            {/* Step 1: Mode & Target Outlets */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1, height: '100%' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#3b82f6', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Map fontSize="small" /> 1. Select Beat Source & Field Officer
                </Typography>

                <Stack spacing={2}>
                  {/* Planning Mode Selector */}
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      size="small"
                      variant={plannerMode === 'beat' ? 'contained' : 'outlined'}
                      onClick={() => setPlannerMode('beat')}
                      sx={{ flex: 1, textTransform: 'none', borderRadius: 1 }}
                    >
                      From Beat Plan
                    </Button>
                    <Button
                      size="small"
                      variant={plannerMode === 'route' ? 'contained' : 'outlined'}
                      onClick={() => setPlannerMode('route')}
                      sx={{ flex: 1, textTransform: 'none', borderRadius: 1 }}
                    >
                      From Route
                    </Button>
                    <Button
                      size="small"
                      variant={plannerMode === 'custom' ? 'contained' : 'outlined'}
                      onClick={() => setPlannerMode('custom')}
                      sx={{ flex: 1, textTransform: 'none', borderRadius: 1 }}
                    >
                      Custom Outlets
                    </Button>
                  </Box>

                  {/* Field Sales Officer */}
                  <FormControl fullWidth size="small">
                    <InputLabel>Assigned Field Sales Officer *</InputLabel>
                    <Select
                      value={selectedEmployeeId}
                      label="Assigned Field Sales Officer *"
                      onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    >
                      {employees.map(emp => (
                        <MenuItem key={emp.id} value={emp.id}>
                          {emp.firstName} {emp.lastName || ''} ({emp.mobile || emp.email})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  {/* Mode-specific source selection */}
                  {plannerMode === 'beat' && (
                    <FormControl fullWidth size="small">
                      <InputLabel>Select Beat Plan</InputLabel>
                      <Select
                        value={selectedBeatId}
                        label="Select Beat Plan"
                        onChange={(e) => handleBeatChange(e.target.value)}
                      >
                        {beatPlans.map(bp => (
                          <MenuItem key={bp.id} value={bp.id}>
                            {bp.beatName} ({bp.dayOfWeek} • {bp.salesExecutiveName})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  {plannerMode === 'route' && (
                    <FormControl fullWidth size="small">
                      <InputLabel>Select Route Master</InputLabel>
                      <Select
                        value={selectedRouteId}
                        label="Select Route Master"
                        onChange={(e) => handleRouteChange(e.target.value)}
                      >
                        {routes.map(r => (
                          <MenuItem key={r.id} value={r.id}>
                            {r.routeName} ({r.routeCode || 'No code'})
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}

                  {/* Selected Outlets Counter */}
                  <Box sx={{ p: 1.5, bgcolor: 'rgba(0,0,0,0.02)', borderRadius: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Selected Outlets:
                    </Typography>
                    <Chip label={`${selectedCustomerIds.length} Dealers / Stores`} color="primary" size="small" />
                  </Box>

                  {/* If custom mode or want to review selected */}
                  {plannerMode === 'custom' && (
                    <Box sx={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #e2e8f0', borderRadius: 1, p: 1 }}>
                      {allCustomers.map(c => {
                        const isChecked = selectedCustomerIds.includes(c.id);
                        return (
                          <FormControlLabel
                            key={c.id}
                            control={
                              <Checkbox
                                size="small"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setSelectedCustomerIds(selectedCustomerIds.filter(id => id !== c.id));
                                  } else {
                                    setSelectedCustomerIds([...selectedCustomerIds, c.id]);
                                  }
                                }}
                              />
                            }
                            label={
                              <Typography variant="caption">
                                <strong>{c.customerName}</strong> ({c.shopOrCompanyName || 'Retailer'})
                              </Typography>
                            }
                            sx={{ display: 'block', m: 0 }}
                          />
                        );
                      })}
                    </Box>
                  )}
                </Stack>
              </Paper>
            </Grid>

            {/* Step 2: Schedule & Recurrence Rules */}
            <Grid size={{ xs: 12, md: 7 }}>
              <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#10b981', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Schedule fontSize="small" /> 2. Date Range & Days of Week
                </Typography>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="Start Date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="End Date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>

                  {/* Days of Week Filter */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', display: 'block', mb: 1 }}>
                      Schedule on these days of week:
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                      {DAYS_OF_WEEK.map(day => {
                        const active = selectedDays.includes(day);
                        return (
                          <Chip
                            key={day}
                            label={day.substring(0, 3)}
                            clickable
                            color={active ? 'primary' : 'default'}
                            variant={active ? 'filled' : 'outlined'}
                            onClick={() => toggleDay(day)}
                            sx={{ fontWeight: 600, px: 0.5 }}
                          />
                        );
                      })}
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 6 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Default Visit Purpose</InputLabel>
                      <Select
                        value={defaultPurpose}
                        label="Default Visit Purpose"
                        onChange={(e) => setDefaultPurpose(e.target.value)}
                      >
                        {PURPOSES.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 6 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Priority</InputLabel>
                      <Select
                        value={priority}
                        label="Priority"
                        onChange={(e) => setPriority(e.target.value)}
                      >
                        <MenuItem value="Low">Low</MenuItem>
                        <MenuItem value="Medium">Medium</MenuItem>
                        <MenuItem value="High">High</MenuItem>
                        <MenuItem value="Urgent">Urgent</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="time"
                      label="First Stop Start Time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                  </Grid>

                  <Grid size={{ xs: 6 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={autoStaggerTime}
                            onChange={(e) => setAutoStaggerTime(e.target.checked)}
                            size="small"
                          />
                        }
                        label={
                          <Typography variant="caption">
                            Auto-stagger stops (+{staggerMinutes} min)
                          </Typography>
                        }
                      />
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="secondary"
                      onClick={handleGeneratePreview}
                      disabled={isGeneratingPreview || selectedCustomerIds.length === 0}
                      startIcon={isGeneratingPreview ? <CircularProgress size={18} /> : <Schedule />}
                      sx={{ borderRadius: 1, py: 1, textTransform: 'none', fontWeight: 700 }}
                    >
                      {isGeneratingPreview ? 'Generating Schedule...' : 'Generate Visits Preview'}
                    </Button>
                  </Grid>
                </Grid>
              </Paper>
            </Grid>

            {/* Step 3: Generated Preview Table */}
            {previewVisits.length > 0 && (
              <Grid size={{ xs: 12 }}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <CheckCircle color="success" fontSize="small" />
                      <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                        Generated Schedule Preview
                      </Typography>
                      <Chip label={`${previewVisits.length} Visits`} size="small" color="success" />
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Review below before committing to database
                    </Typography>
                  </Box>

                  <TableContainer sx={{ maxHeight: 240 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Date & Day</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Time</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Dealer / Store</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Purpose</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Priority</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {previewVisits.slice(0, 100).map((v) => (
                          <TableRow key={v.tempId} hover>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{v.visitDate}</Typography>
                              <Typography variant="caption" color="text.secondary">{v.dayName}</Typography>
                            </TableCell>
                            <TableCell>{v.visitTime?.substring(0, 5)}</TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{v.customerName}</Typography>
                              {v.shopName && <Typography variant="caption" color="text.secondary">{v.shopName}</Typography>}
                            </TableCell>
                            <TableCell><Chip label={v.purpose} size="small" variant="outlined" /></TableCell>
                            <TableCell>
                              <Chip
                                label={v.priority}
                                size="small"
                                color={v.priority === 'Urgent' ? 'error' : v.priority === 'High' ? 'warning' : 'default'}
                              />
                            </TableCell>
                            <TableCell align="right">
                              <IconButton size="small" color="error" onClick={() => handleRemovePreviewItem(v.tempId)}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {previewVisits.length > 100 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
                      Showing first 100 of {previewVisits.length} planned visits. All will be created.
                    </Typography>
                  )}
                </Paper>
              </Grid>
            )}
          </Grid>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={submitting} sx={{ borderRadius: 1 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleConfirmAndSchedule}
          disabled={submitting || previewVisits.length === 0}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <AddCircle />}
          sx={{ borderRadius: 1, px: 3, fontWeight: 700 }}
        >
          {submitting ? 'Scheduling Visits...' : `Confirm & Schedule ${previewVisits.length} Visits`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

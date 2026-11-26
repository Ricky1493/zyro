import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Dialog,
  DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Select, FormControl, InputLabel, CircularProgress, Chip, Grid,
  alpha, useTheme, Checkbox, ListItemText, OutlinedInput
} from '@mui/material';
import {
  TrackChanges, Add, Edit, Refresh, Flag, Person,
  Assessment, TrendingUp
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { REPORTS_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import { crmService } from '../../services/crmServices';
import { fetchEmployees } from '../../redux/slices/employeeSlice';

export default function TargetSettingPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const { items: employees } = useSelector(state => state.employees || { items: [] });

  const currentMonthKey = new Date().toISOString().slice(0, 7); // e.g. "2026-11"
  const [periodKey, setPeriodKey] = useState(currentMonthKey);
  const [loading, setLoading] = useState(true);
  const [targets, setTargets] = useState([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState(null);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [form, setForm] = useState({
    employeeId: '',
    periodType: 'Monthly',
    periodKey: currentMonthKey,
    targetRevenue: '',
    targetLeads: '',
    targetDeals: '',
    notes: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchEmployees({ companyId, params: { page: 1, pageSize: 100 } }));
    }
  }, [companyId, dispatch]);

  const loadTargets = async () => {
    setLoading(true);
    try {
      const res = await crmService.getSalesTargets(companyId, periodKey);
      const items = res.data?.data || res.data || [];
      setTargets(items);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load targets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTargets();
  }, [companyId, periodKey]);

  const handleOpenModal = (target = null) => {
    if (target) {
      setEditingTarget(target);
      setSelectedEmployeeIds([target.employeeId]);
      setForm({
        employeeId: target.employeeId,
        periodType: target.periodType || 'Monthly',
        periodKey: target.periodKey || periodKey,
        targetRevenue: target.targetRevenue || '',
        targetLeads: target.targetLeads || '',
        targetDeals: target.targetDeals || '',
        notes: target.notes || ''
      });
    } else {
      setEditingTarget(null);
      const allIds = (employees || []).map(e => e.id);
      setSelectedEmployeeIds(allIds.length > 0 ? allIds : [user?.id || 1]);
      setForm({
        employeeId: employees[0]?.id || (user?.id || ''),
        periodType: 'Monthly',
        periodKey: periodKey,
        targetRevenue: '500000',
        targetLeads: '50',
        targetDeals: '10',
        notes: ''
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    const targetIds = editingTarget ? [form.employeeId] : selectedEmployeeIds;
    if (!targetIds || targetIds.length === 0) {
      toast.error('Please select at least one sales representative');
      return;
    }
    setSaving(true);
    try {
      await Promise.all(targetIds.map(empId =>
        crmService.saveSalesTarget(companyId, {
          employeeId: Number(empId),
          periodType: form.periodType,
          periodKey: form.periodKey,
          targetRevenue: Number(form.targetRevenue || 0),
          targetLeads: Number(form.targetLeads || 0),
          targetDeals: Number(form.targetDeals || 0),
          notes: form.notes
        })
      ));
      toast.success(editingTarget ? 'Sales target updated successfully' : `Targets assigned to ${targetIds.length} sales representatives! 🎯`);
      setModalOpen(false);
      loadTargets();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save sales target');
    } finally {
      setSaving(false);
    }
  };

  const totalQuota = targets.reduce((sum, t) => sum + Number(t.targetRevenue || 0), 0);
  const totalDeals = targets.reduce((sum, t) => sum + Number(t.targetDeals || 0), 0);
  const totalLeads = targets.reduce((sum, t) => sum + Number(t.targetLeads || 0), 0);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Target Setting"
        subtitle="Define monthly and quarterly quotas for sales executives and track revenue commitments"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenModal()}
              size="small"
            >
              Set New Target
            </Button>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadTargets}
              size="small"
            >
              Refresh
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={REPORTS_SUB_NAV_ITEMS} />

      {/* Period Selector & Quota Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>TARGET PERIOD</Typography>
            <TextField
              type="month"
              size="small"
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value)}
              sx={{ mt: 1 }}
            />
          </Card>
        </Grid>

        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.2) }}>
            <Typography variant="caption" color="primary.main" fontWeight={800}>TOTAL REVENUE QUOTA</Typography>
            <Typography variant="h4" fontWeight={900} color="primary.main" sx={{ mt: 0.5 }}>
              ₹{totalQuota.toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" color="text.secondary">Committed for {periodKey}</Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#10b981', 0.05), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" color="#059669" fontWeight={800}>TARGET WON DEALS</Typography>
            <Typography variant="h4" fontWeight={900} color="#059669" sx={{ mt: 0.5 }}>
              {totalDeals} Deals
            </Typography>
            <Typography variant="caption" color="text.secondary">Expected conversions</Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#7c3aed', 0.05), border: '1px solid', borderColor: alpha('#7c3aed', 0.2) }}>
            <Typography variant="caption" color="#7c3aed" fontWeight={800}>TARGET NEW LEADS</Typography>
            <Typography variant="h4" fontWeight={900} color="#7c3aed" sx={{ mt: 0.5 }}>
              {totalLeads} Leads
            </Typography>
            <Typography variant="caption" color="text.secondary">Top-of-funnel quota</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Target Table */}
      <Card sx={{ borderRadius: 1 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" fontWeight={800}>
            Sales Representative Quota Allocation ({periodKey})
          </Typography>
          <Button
            variant="contained"
            size="small"
            startIcon={<Add />}
            onClick={() => handleOpenModal()}
          >
            Add / Assign Target
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading quotas...</Typography>
          </Box>
        ) : targets.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Flag sx={{ fontSize: 48, color: 'text.secondary', mb: 1, opacity: 0.5 }} />
            <Typography variant="h6" fontWeight={700}>No Sales Targets Defined for {periodKey}</Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
              Set monthly revenue and deal conversion targets for your sales team.
            </Typography>
            <Button variant="contained" startIcon={<Add />} onClick={() => handleOpenModal()}>
              Set First Target
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Sales Representative</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Period</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Revenue Target (₹)</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Deals Target</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Leads Target</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Notes / Objectives</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {targets.map((t) => (
                  <TableRow key={t.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Person sx={{ fontSize: 18, color: 'primary.main' }} />
                        <Typography variant="body2" fontWeight={800}>
                          {t.employeeName}
                        </Typography>
                      </Box>
                    </TableCell>

                    <TableCell>
                      <Chip label={t.periodKey} size="small" variant="outlined" sx={{ fontWeight: 700, fontSize: '0.72rem' }} />
                    </TableCell>

                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={800} color="primary.main">
                        ₹{Number(t.targetRevenue || 0).toLocaleString('en-IN')}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700}>
                        {t.targetDeals || 0}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Typography variant="body2" color="text.secondary">
                        {t.targetLeads || 0}
                      </Typography>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 220 }}>
                      <Typography variant="caption" color="text.secondary" noWrap title={t.notes}>
                        {t.notes || 'Monthly sales target'}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <IconButton size="small" onClick={() => handleOpenModal(t)} title="Edit Target">
                        <Edit fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Target Setting Dialog */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>
          {editingTarget ? 'Edit Sales Target' : 'Assign Sales Target (Single or Bulk)'}
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid xs={12}>
              {editingTarget ? (
                <FormControl fullWidth size="small">
                  <InputLabel>Sales Representative</InputLabel>
                  <Select
                    value={form.employeeId}
                    label="Sales Representative"
                    disabled
                  >
                    {(employees || []).map((emp) => (
                      <MenuItem key={emp.id} value={emp.id}>
                        {emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name} ({emp.designation || emp.roleName || 'Sales'})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <Box>
                  <FormControl fullWidth size="small">
                    <InputLabel id="rep-multi-label">Sales Representatives (Select One or Multiple)</InputLabel>
                    <Select
                      labelId="rep-multi-label"
                      multiple
                      value={selectedEmployeeIds}
                      onChange={(e) => setSelectedEmployeeIds(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
                      input={<OutlinedInput label="Sales Representatives (Select One or Multiple)" />}
                      renderValue={(selected) => {
                        if (selected.length === 0) return <em>None selected</em>;
                        if (selected.length === (employees?.length || 0)) return `All Sales Representatives (${selected.length} Reps)`;
                        return `${selected.length} Representatives Selected`;
                      }}
                    >
                      {(employees || []).map((emp) => (
                        <MenuItem key={emp.id} value={emp.id}>
                          <Checkbox checked={selectedEmployeeIds.indexOf(emp.id) > -1} size="small" />
                          <ListItemText primary={emp.fullName || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || emp.name} secondary={emp.designation || 'Sales'} />
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Box sx={{ display: 'flex', gap: 1, mt: 0.5, justifyContent: 'flex-end' }}>
                    <Button
                      size="small"
                      onClick={() => setSelectedEmployeeIds((employees || []).map(e => e.id))}
                      sx={{ fontSize: '0.75rem', textTransform: 'none' }}
                    >
                      Select All Reps
                    </Button>
                    <Button
                      size="small"
                      onClick={() => setSelectedEmployeeIds([])}
                      sx={{ fontSize: '0.75rem', textTransform: 'none', color: 'text.secondary' }}
                    >
                      Clear
                    </Button>
                  </Box>
                </Box>
              )}
            </Grid>

            <Grid xs={12} sm={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Period Frequency</InputLabel>
                <Select
                  value={form.periodType}
                  label="Period Frequency"
                  onChange={(e) => setForm({ ...form, periodType: e.target.value })}
                >
                  <MenuItem value="Monthly">Monthly</MenuItem>
                  <MenuItem value="Quarterly">Quarterly</MenuItem>
                  <MenuItem value="Annual">Annual</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="month"
                label="Target Month"
                value={form.periodKey}
                onChange={(e) => setForm({ ...form, periodKey: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid xs={12}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Revenue Target (₹)"
                value={form.targetRevenue}
                onChange={(e) => setForm({ ...form, targetRevenue: e.target.value })}
                placeholder="e.g. 500000"
              />
            </Grid>

            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Target Won Deals"
                value={form.targetDeals}
                onChange={(e) => setForm({ ...form, targetDeals: e.target.value })}
                placeholder="e.g. 10"
              />
            </Grid>

            <Grid xs={12} sm={6}>
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Target New Leads"
                value={form.targetLeads}
                onChange={(e) => setForm({ ...form, targetLeads: e.target.value })}
                placeholder="e.g. 50"
              />
            </Grid>

            <Grid xs={12}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={2}
                label="Target Notes / Strategy"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Focus on Tier-1 distributors and high-margin product kits"
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Target'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

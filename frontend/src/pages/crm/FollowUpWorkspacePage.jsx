import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Button, IconButton, Tabs, Tab,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  MenuItem, Select, FormControl, InputLabel, CircularProgress, Chip,
  Tooltip, Grid, alpha, useTheme, Switch, FormControlLabel, Autocomplete
} from '@mui/material';
import {
  PhoneCallback, Phone, Groups, DirectionsWalk, NotificationsActive,
  CheckCircle, Schedule, Warning, Check, WhatsApp, Refresh, Search,
  Add, ArrowForward, AccessTime
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { LEAD_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import { crmService } from '../../services/crmServices';

const TYPE_CONFIG = {
  'Call': { color: '#059669', bg: '#ecfdf5', Icon: Phone },
  'Meeting': { color: '#2563eb', bg: '#eff6ff', Icon: Groups },
  'Visit': { color: '#d97706', bg: '#fffbeb', Icon: DirectionsWalk },
  'Reminder': { color: '#7c3aed', bg: '#f5f3ff', Icon: NotificationsActive },
};

export default function FollowUpWorkspacePage() {
  const theme = useTheme();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ items: [], totalCount: 0, summary: {} });
  const [scope, setScope] = useState('today'); // 'today', 'overdue', 'upcoming', 'completed', 'all'
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Available Leads for Scheduling
  const [leadsList, setLeadsList] = useState([]);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    leadId: '',
    followUpType: 'Call',
    followUpDate: '',
    remarks: '',
    priority: 'Medium'
  });

  // Outcome & Reschedule Modal State
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingOutcome, setSavingOutcome] = useState(false);
  const [outcomeForm, setOutcomeForm] = useState({
    outcomeStatus: 'Completed',
    outcomeRemarks: '',
    leadStatus: '',
    scheduleNext: true,
    nextFollowUpType: 'Call',
    nextFollowUpDate: '',
    nextRemarks: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await crmService.getFollowUpWorkspace(companyId, {
        scope,
        followupType: typeFilter,
        search,
        page,
        pageSize: 50
      });
      const result = res.data?.data || res.data || {};
      setData(result);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load follow-up workspace');
    } finally {
      setLoading(false);
    }
  };

  const loadLeadsForScheduling = async () => {
    try {
      const res = await crmService.getAllLeads(companyId, { page: 1, pageSize: 100 });
      const items = res.data?.data?.items || res.data?.items || [];
      setLeadsList(items);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [companyId, scope, typeFilter, page]);

  useEffect(() => {
    loadLeadsForScheduling();
  }, [companyId]);

  const handleOpenCreateModal = () => {
    const now = new Date();
    now.setHours(now.getHours() + 2);
    const dateStr = now.toISOString().slice(0, 16);

    setCreateForm({
      leadId: leadsList[0]?.id || '',
      leadName: leadsList[0]?.leadName || '',
      companyName: leadsList[0]?.companyName || '',
      followUpType: 'Call',
      followUpDate: dateStr,
      remarks: '',
      priority: 'Medium'
    });
    setCreateModalOpen(true);
  };

  const handleOpenScheduleForLead = (fu) => {
    const now = new Date();
    now.setHours(now.getHours() + 2);
    const dateStr = now.toISOString().slice(0, 16);

    setCreateForm({
      leadId: fu.leadId,
      leadName: fu.leadName || '',
      companyName: fu.customerCompanyName || '',
      followUpType: 'Call',
      followUpDate: dateStr,
      remarks: '',
      priority: 'Medium'
    });
    setCreateModalOpen(true);
  };

  const handleSaveCreateFollowUp = async () => {
    if (!createForm.leadId) {
      toast.error('Please select a lead');
      return;
    }
    if (!createForm.followUpDate) {
      toast.error('Please specify follow-up date and time');
      return;
    }
    if (!createForm.remarks.trim()) {
      toast.error('Please enter follow-up agenda or remarks');
      return;
    }

    setCreating(true);
    try {
      await crmService.saveFollowUp(companyId, createForm.leadId, {
        companyId,
        leadId: Number(createForm.leadId),
        followUpType: createForm.followUpType,
        followUpDate: createForm.followUpDate,
        remarks: createForm.remarks,
        priority: createForm.priority
      });
      toast.success('Follow-up scheduled successfully! 🎯');
      setCreateModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule follow-up');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenOutcome = (fu) => {
    setSelectedFollowUp(fu);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    const tomorrowStr = tomorrow.toISOString().slice(0, 16);

    setOutcomeForm({
      outcomeStatus: 'Connected',
      outcomeRemarks: '',
      leadStatus: fu.leadStatus || '',
      scheduleNext: true,
      nextFollowUpType: 'Call',
      nextFollowUpDate: tomorrowStr,
      nextRemarks: ''
    });
    setModalOpen(true);
  };

  const handleSaveOutcome = async () => {
    if (!outcomeForm.outcomeRemarks.trim()) {
      toast.error('Please enter outcome remarks');
      return;
    }
    setSavingOutcome(true);
    try {
      const payload = {
        ...outcomeForm,
        nextFollowUpDate: (outcomeForm.scheduleNext && outcomeForm.nextFollowUpDate) ? outcomeForm.nextFollowUpDate : null,
        nextRemarks: outcomeForm.scheduleNext ? outcomeForm.nextRemarks : null,
        nextFollowUpType: outcomeForm.scheduleNext ? (outcomeForm.nextFollowUpType || 'Call') : null
      };
      await crmService.updateFollowUpOutcome(companyId, selectedFollowUp.id, payload);
      toast.success('Follow-up outcome logged successfully');
      setModalOpen(false);
      loadData();
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null) ||
        err.response?.data?.title ||
        'Failed to record outcome';
      toast.error(errorMsg);
    } finally {
      setSavingOutcome(false);
    }
  };

  const summary = data.summary || {};

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Follow Up Workspace"
        subtitle="Manage daily, overdue, and upcoming communications with fast outcome logging"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={loadData}
              size="small"
            >
              Refresh
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={LEAD_SUB_NAV_ITEMS} />

      {/* KPI Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            onClick={() => setScope('overdue')}
            sx={{
              p: 2,
              cursor: 'pointer',
              border: scope === 'overdue' ? `2px solid #ef4444` : '1px solid',
              borderColor: scope === 'overdue' ? '#ef4444' : 'divider',
              bgcolor: scope === 'overdue' ? alpha('#ef4444', 0.05) : 'background.paper',
              boxShadow: scope === 'overdue' ? 3 : 1
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" color="error.main" fontWeight={700}>
                  OVERDUE FOLLOW-UPS
                </Typography>
                <Typography variant="h4" fontWeight={800} color="error.main">
                  {summary.overdueCount || 0}
                </Typography>
              </Box>
              <Warning sx={{ fontSize: 36, color: 'error.main', opacity: 0.8 }} />
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            onClick={() => setScope('today')}
            sx={{
              p: 2,
              cursor: 'pointer',
              border: scope === 'today' ? `2px solid #10b981` : '1px solid',
              borderColor: scope === 'today' ? '#10b981' : 'divider',
              bgcolor: scope === 'today' ? alpha('#10b981', 0.05) : 'background.paper',
              boxShadow: scope === 'today' ? 3 : 1
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" color="success.main" fontWeight={700}>
                  TODAY'S SCHEDULE
                </Typography>
                <Typography variant="h4" fontWeight={800} color="success.main">
                  {summary.todayCount || 0}
                </Typography>
              </Box>
              <Schedule sx={{ fontSize: 36, color: 'success.main', opacity: 0.8 }} />
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            onClick={() => setScope('upcoming')}
            sx={{
              p: 2,
              cursor: 'pointer',
              border: scope === 'upcoming' ? `2px solid #3b82f6` : '1px solid',
              borderColor: scope === 'upcoming' ? '#3b82f6' : 'divider',
              bgcolor: scope === 'upcoming' ? alpha('#3b82f6', 0.05) : 'background.paper',
              boxShadow: scope === 'upcoming' ? 3 : 1
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" color="primary.main" fontWeight={700}>
                  UPCOMING (NEXT 7 DAYS)
                </Typography>
                <Typography variant="h4" fontWeight={800} color="primary.main">
                  {summary.upcomingCount || 0}
                </Typography>
              </Box>
              <AccessTime sx={{ fontSize: 36, color: 'primary.main', opacity: 0.8 }} />
            </Box>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            onClick={() => setScope('completed')}
            sx={{
              p: 2,
              cursor: 'pointer',
              border: scope === 'completed' ? `2px solid #8b5cf6` : '1px solid',
              borderColor: scope === 'completed' ? '#8b5cf6' : 'divider',
              bgcolor: scope === 'completed' ? alpha('#8b5cf6', 0.05) : 'background.paper',
              boxShadow: scope === 'completed' ? 3 : 1
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="caption" color="secondary.main" fontWeight={700}>
                  COMPLETED WORKLOG
                </Typography>
                <Typography variant="h4" fontWeight={800} color="secondary.main">
                  {summary.completedCount || 0}
                </Typography>
              </Box>
              <CheckCircle sx={{ fontSize: 36, color: 'secondary.main', opacity: 0.8 }} />
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Main Workspace Card */}
      <Card sx={{ borderRadius: 1 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <Tabs
            value={scope}
            onChange={(e, v) => { setScope(v); setPage(1); }}
            textColor="primary"
            indicatorColor="primary"
          >
            <Tab label={`Today (${summary.todayCount || 0})`} value="today" sx={{ fontWeight: 700 }} />
            <Tab label={`Overdue (${summary.overdueCount || 0})`} value="overdue" sx={{ fontWeight: 700, color: 'error.main' }} />
            <Tab label={`Upcoming (${summary.upcomingCount || 0})`} value="upcoming" sx={{ fontWeight: 700 }} />
            <Tab label={`Completed (${summary.completedCount || 0})`} value="completed" sx={{ fontWeight: 700 }} />
            <Tab label="All Follow-ups" value="all" sx={{ fontWeight: 700 }} />
          </Tabs>

          <Box sx={{ display: 'flex', gap: 1, py: 1, alignItems: 'center' }}>
            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={typeFilter}
                label="Type"
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="Call">Call</MenuItem>
                <MenuItem value="Meeting">Meeting</MenuItem>
                <MenuItem value="Visit">Visit</MenuItem>
                <MenuItem value="Reminder">Reminder</MenuItem>
              </Select>
            </FormControl>

            <TextField
              size="small"
              placeholder="Search lead or remarks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') loadData(); }}
              sx={{ width: 220 }}
            />
            <Button variant="contained" size="small" onClick={loadData}>
              Filter
            </Button>
          </Box>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Loading follow-ups...</Typography>
          </Box>
        ) : (data.items || []).length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 1, opacity: 0.6 }} />
            <Typography variant="h6" fontWeight={700}>All caught up!</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>No follow-ups found in this view.</Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Scheduled Time</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Lead & Contact</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Assigned To</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Lead Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Scheduled Remarks</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Outcome / Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.items.map((fu) => {
                  const cfg = TYPE_CONFIG[fu.followUpType] || { color: '#6b7280', bg: '#f9fafb', Icon: Phone };
                  const { Icon } = cfg;
                  const isOverdue = fu.outcomeStatus === 'Pending' && new Date(fu.followUpDate) < new Date();

                  return (
                    <TableRow key={fu.id} hover sx={{ bgcolor: isOverdue ? alpha('#ef4444', 0.03) : 'inherit' }}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" fontWeight={700}>
                            {new Date(fu.followUpDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(fu.followUpDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </Typography>
                        </Box>
                        {isOverdue && (
                          <Chip label="OVERDUE" size="small" color="error" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 800, mt: 0.5 }} />
                        )}
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          {fu.leadName}
                        </Typography>
                        {fu.customerCompanyName && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {fu.customerCompanyName}
                          </Typography>
                        )}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">{fu.contactMobile}</Typography>
                          {fu.contactMobile && (
                            <>
                              <Tooltip title="Call">
                                <IconButton size="small" href={`tel:${fu.contactMobile}`} sx={{ p: 0.2, color: 'success.main' }}>
                                  <Phone sx={{ fontSize: 13 }} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="WhatsApp">
                                <IconButton
                                  size="small"
                                  component="a"
                                  href={`https://wa.me/91${fu.contactMobile.replace(/\D/g, '')}`}
                                  target="_blank"
                                  sx={{ p: 0.2, color: '#25D366' }}
                                >
                                  <WhatsApp sx={{ fontSize: 14 }} />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                        </Box>
                      </TableCell>

                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {fu.assignedEmployeeName || fu.createdByName || 'Unassigned'}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', px: 1, py: 0.25, borderRadius: 1, bgcolor: cfg.bg, border: `1px solid ${alpha(cfg.color, 0.3)}` }}>
                          <Icon sx={{ fontSize: 12, color: cfg.color, mr: 0.5 }} />
                          <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: cfg.color }}>{fu.followUpType}</Typography>
                        </Box>
                      </TableCell>

                      <TableCell>
                        <Chip label={fu.leadStatus || 'New'} size="small" variant="outlined" sx={{ fontSize: '0.7rem' }} />
                      </TableCell>

                      <TableCell sx={{ maxWidth: 220 }}>
                        <Typography variant="body2" sx={{ fontSize: '0.82rem' }} noWrap title={fu.remarks}>
                          {fu.remarks}
                        </Typography>
                      </TableCell>

                      <TableCell>
                        {fu.outcomeStatus === 'Completed' || fu.outcomeStatus === 'Connected' ? (
                          <Box>
                            <Chip label={fu.outcomeStatus} size="small" color="success" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />
                            {fu.outcomeRemarks && (
                              <Typography variant="caption" color="text.secondary" display="block" sx={{ maxWidth: 180 }} noWrap title={fu.outcomeRemarks}>
                                {fu.outcomeRemarks}
                              </Typography>
                            )}
                          </Box>
                        ) : (
                          <Chip label="Pending" size="small" color={isOverdue ? "error" : "warning"} variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                        )}
                      </TableCell>

                      <TableCell align="right">
                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                          <Button
                            variant="outlined"
                            size="small"
                            startIcon={<Add />}
                            onClick={() => handleOpenScheduleForLead(fu)}
                            sx={{ fontSize: '0.72rem', py: 0.3, textTransform: 'none', borderRadius: 1 }}
                          >
                            + Follow-up
                          </Button>
                          {fu.outcomeStatus === 'Pending' ? (
                            <Button
                              variant="contained"
                              color="primary"
                              size="small"
                              onClick={() => handleOpenOutcome(fu)}
                              sx={{ fontSize: '0.75rem', py: 0.4, borderRadius: 1 }}
                            >
                              Log Outcome
                            </Button>
                          ) : (
                            <Button
                              variant="outlined"
                              size="small"
                              onClick={() => handleOpenOutcome(fu)}
                              sx={{ fontSize: '0.72rem', py: 0.3, borderRadius: 1 }}
                            >
                              Update
                            </Button>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Schedule New Follow-Up Dialog */}
      <Dialog open={createModalOpen} onClose={() => setCreateModalOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 1 } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Schedule Follow-Up</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid size={12}>
              {createForm.leadName ? (
                <Box sx={{ p: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.05), borderRadius: 1, border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}` }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>TARGET LEAD</Typography>
                  <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                    {createForm.leadName} {createForm.companyName ? `(${createForm.companyName})` : ''}
                  </Typography>
                </Box>
              ) : (
                <FormControl fullWidth size="small">
                  <InputLabel>Select Lead</InputLabel>
                  <Select
                    value={createForm.leadId}
                    label="Select Lead"
                    onChange={(e) => {
                      const sel = leadsList.find(l => l.id === Number(e.target.value));
                      setCreateForm({ ...createForm, leadId: e.target.value, leadName: sel?.leadName || '' });
                    }}
                  >
                    {leadsList.map((l) => (
                      <MenuItem key={l.id} value={l.id}>
                        {l.leadName} {l.companyName ? `(${l.companyName})` : ''} - {l.mobile}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select
                  value={createForm.followUpType}
                  label="Type"
                  onChange={(e) => setCreateForm({ ...createForm, followUpType: e.target.value })}
                >
                  <MenuItem value="Call">Call</MenuItem>
                  <MenuItem value="Meeting">Meeting</MenuItem>
                  <MenuItem value="Visit">Site Visit</MenuItem>
                  <MenuItem value="Reminder">Reminder</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Priority</InputLabel>
                <Select
                  value={createForm.priority}
                  label="Priority"
                  onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                >
                  <MenuItem value="High">High</MenuItem>
                  <MenuItem value="Medium">Medium</MenuItem>
                  <MenuItem value="Low">Low</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                type="datetime-local"
                label="Scheduled Date & Time"
                value={createForm.followUpDate}
                onChange={(e) => setCreateForm({ ...createForm, followUpDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={3}
                label="Agenda / Remarks"
                placeholder="What is the objective of this follow-up?"
                value={createForm.remarks}
                onChange={(e) => setCreateForm({ ...createForm, remarks: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCreateModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveCreateFollowUp} disabled={creating}>
            {creating ? 'Scheduling...' : 'Schedule Follow-Up'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Outcome & Reschedule Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>
          Log Follow-Up Outcome & Next Step
        </DialogTitle>
        <DialogContent dividers>
          {selectedFollowUp && (
            <Box sx={{ mb: 2, p: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.05), borderRadius: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {selectedFollowUp.leadName} ({selectedFollowUp.customerCompanyName || 'Lead'})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Scheduled {selectedFollowUp.followUpType} for {new Date(selectedFollowUp.followUpDate).toLocaleString()}
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic' }}>
                "{selectedFollowUp.remarks}"
              </Typography>
            </Box>
          )}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Call / Follow-Up Outcome</InputLabel>
                <Select
                  value={outcomeForm.outcomeStatus}
                  label="Call / Follow-Up Outcome"
                  onChange={(e) => setOutcomeForm({ ...outcomeForm, outcomeStatus: e.target.value })}
                >
                  <MenuItem value="Connected">Connected & Spoke</MenuItem>
                  <MenuItem value="Not Reachable">Not Reachable / Switched Off</MenuItem>
                  <MenuItem value="Busy">Busy / Call Later</MenuItem>
                  <MenuItem value="Interested">High Interest / Send Quote</MenuItem>
                  <MenuItem value="Not Interested">Not Interested</MenuItem>
                  <MenuItem value="Wrong Number">Wrong Number</MenuItem>
                  <MenuItem value="Completed">Completed</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Update Lead Stage</InputLabel>
                <Select
                  value={outcomeForm.leadStatus}
                  label="Update Lead Stage"
                  onChange={(e) => setOutcomeForm({ ...outcomeForm, leadStatus: e.target.value })}
                >
                  <MenuItem value="Contacted">Contacted</MenuItem>
                  <MenuItem value="Interested">Interested</MenuItem>
                  <MenuItem value="Follow-Up">Follow-Up</MenuItem>
                  <MenuItem value="Quotation Sent">Quotation Sent</MenuItem>
                  <MenuItem value="Convert to Deal">Convert to Deal (Won 🎉)</MenuItem>
                  <MenuItem value="Lost">Lost</MenuItem>
                  <MenuItem value="Closed">Closed</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="Outcome Remarks / Meeting Minutes"
                multiline
                rows={3}
                placeholder="What was discussed? Customer requirements, objections, or commitments..."
                value={outcomeForm.outcomeRemarks}
                onChange={(e) => setOutcomeForm({ ...outcomeForm, outcomeRemarks: e.target.value })}
              />
            </Grid>

            <Grid size={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={outcomeForm.scheduleNext}
                    onChange={(e) => setOutcomeForm({ ...outcomeForm, scheduleNext: e.target.checked })}
                    color="primary"
                  />
                }
                label={<Typography fontWeight={700}>Schedule Next Follow-Up Step</Typography>}
              />
            </Grid>

            {outcomeForm.scheduleNext && (
              <>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Next Step Type</InputLabel>
                    <Select
                      value={outcomeForm.nextFollowUpType}
                      label="Next Step Type"
                      onChange={(e) => setOutcomeForm({ ...outcomeForm, nextFollowUpType: e.target.value })}
                    >
                      <MenuItem value="Call">Call</MenuItem>
                      <MenuItem value="Meeting">Meeting</MenuItem>
                      <MenuItem value="Visit">Site Visit</MenuItem>
                      <MenuItem value="Reminder">Reminder</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Next Follow-Up Date & Time"
                    type="datetime-local"
                    value={outcomeForm.nextFollowUpDate}
                    onChange={(e) => setOutcomeForm({ ...outcomeForm, nextFollowUpDate: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>

                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Next Step Agenda / Note"
                    placeholder="e.g. Call to discuss quotation discount approval"
                    value={outcomeForm.nextRemarks}
                    onChange={(e) => setOutcomeForm({ ...outcomeForm, nextRemarks: e.target.value })}
                  />
                </Grid>
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveOutcome}
            disabled={savingOutcome}
          >
            {savingOutcome ? 'Saving...' : 'Save Outcome & Log'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

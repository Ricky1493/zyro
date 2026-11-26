import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Grid, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Chip, Button,
  LinearProgress, CircularProgress, alpha, useTheme, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  MenuItem, Select, FormControl, InputLabel
} from '@mui/material';
import {
  History, Warning, AccessTime, Autorenew, Refresh, CheckCircle,
  TrendingDown, ArrowForward, FiberManualRecord, Add
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { LEAD_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import { crmService } from '../../services/crmServices';

export default function LeadAgingPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [agingData, setAgingData] = useState({
    freshCount: 0,
    activeCount: 0,
    stagnantCount: 0,
    rottenCount: 0,
    stalledQuotesCount: 0,
    totalOpenLeads: 0,
    recentUpdates: []
  });

  // Quick Lead Note / Update Modal
  const [leadsList, setLeadsList] = useState([]);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [noteForm, setNoteForm] = useState({
    leadId: '',
    note: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await crmService.getLeadAgingSummary(companyId);
      const data = res.data?.data || res.data || {};
      setAgingData(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load aging data');
    } finally {
      setLoading(false);
    }
  };

  const loadLeads = async () => {
    try {
      const res = await crmService.getAllLeads(companyId, { page: 1, pageSize: 50 });
      const items = res.data?.data?.items || res.data?.items || [];
      setLeadsList(items);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
    loadLeads();
  }, [companyId]);

  const handleOpenNoteModal = (leadId = '') => {
    setNoteForm({
      leadId: leadId || leadsList[0]?.id || '',
      note: ''
    });
    setNoteModalOpen(true);
  };

  const handleSaveNote = async () => {
    if (!noteForm.leadId) {
      toast.error('Please select a lead');
      return;
    }
    if (!noteForm.note.trim()) {
      toast.error('Please write an update note');
      return;
    }

    setSavingNote(true);
    try {
      await crmService.addLeadNote(companyId, noteForm.leadId, {
        companyId,
        leadId: Number(noteForm.leadId),
        note: noteForm.note
      });
      toast.success('Lead audit update recorded successfully! 📝');
      setNoteModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save note');
    } finally {
      setSavingNote(false);
    }
  };

  const total = agingData.totalOpenLeads || 1;
  const freshPct = Math.round((agingData.freshCount / total) * 100);
  const activePct = Math.round((agingData.activeCount / total) * 100);
  const stagnantPct = Math.round((agingData.stagnantCount / total) * 100);
  const rottenPct = Math.round((agingData.rottenCount / total) * 100);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title="Lead Aging & Updates"
        subtitle="Monitor pipeline velocity, stalled opportunities, and audit real-time lead updates"
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenNoteModal()}
              size="small"
            >
              Log Lead Update
            </Button>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadData} size="small">
              Refresh
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={LEAD_SUB_NAV_ITEMS} />

      {/* 4 Velocity Aging Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#10b981', 0.05), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" sx={{ color: '#059669', fontWeight: 800 }}>
              🟢 FRESH LEADS (0 - 7 DAYS)
            </Typography>
            <Typography variant="h3" fontWeight={800} sx={{ color: '#059669', mt: 0.5 }}>
              {agingData.freshCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {freshPct}% of active pipeline • Immediate engagement window
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#3b82f6', 0.05), border: '1px solid', borderColor: alpha('#3b82f6', 0.2) }}>
            <Typography variant="caption" sx={{ color: '#2563eb', fontWeight: 800 }}>
              🟡 ACTIVE LEADS (8 - 15 DAYS)
            </Typography>
            <Typography variant="h3" fontWeight={800} sx={{ color: '#2563eb', mt: 0.5 }}>
              {agingData.activeCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {activePct}% of active pipeline • Regular follow-up cadence
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#d97706', 0.05), border: '1px solid', borderColor: alpha('#d97706', 0.2) }}>
            <Typography variant="caption" sx={{ color: '#d97706', fontWeight: 800 }}>
              🟠 STAGNANT LEADS (16 - 30 DAYS) ⚠️
            </Typography>
            <Typography variant="h3" fontWeight={800} sx={{ color: '#d97706', mt: 0.5 }}>
              {agingData.stagnantCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {stagnantPct}% of active pipeline • Requires manager intervention
            </Typography>
          </Card>
        </Grid>

        <Grid xs={12} sm={6} md={3}>
          <Card sx={{ p: 2.5, bgcolor: alpha('#ef4444', 0.05), border: '1px solid', borderColor: alpha('#ef4444', 0.2) }}>
            <Typography variant="caption" sx={{ color: '#dc2626', fontWeight: 800 }}>
              🔴 ROTTEN LEADS (30+ DAYS) ❄️
            </Typography>
            <Typography variant="h3" fontWeight={800} sx={{ color: '#dc2626', mt: 0.5 }}>
              {agingData.rottenCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {rottenPct}% of active pipeline • High risk of loss
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Stagnation Alert Banner */}
      {agingData.stalledQuotesCount > 0 && (
        <Card sx={{ mb: 3, p: 2, bgcolor: alpha('#ef4444', 0.08), border: '1px solid #ef4444' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Warning sx={{ color: '#ef4444', fontSize: 28 }} />
              <Box>
                <Typography variant="subtitle2" fontWeight={800} color="#b91c1c">
                  {agingData.stalledQuotesCount} Quotations Stalled for over 14 Days!
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  These leads received pricing quotations but have had no customer response or closure. Immediate re-engagement is recommended.
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              size="small"
              color="error"
              onClick={() => navigate('/ca/crm/leads?status=Quotation+Sent')}
            >
              Review Stalled Quotes
            </Button>
          </Box>
        </Card>
      )}

      {/* Live Activity Audit Feed */}
      <Card sx={{ borderRadius: 1 }}>
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6" fontWeight={800}>
            Live Lead Activity & Audit Updates
          </Typography>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Add />}
            onClick={() => handleOpenNoteModal()}
          >
            Add Update
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Auditing timeline logs...</Typography>
          </Box>
        ) : (agingData.recentUpdates || []).length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">No recent activity logs found.</Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenNoteModal()}
              sx={{ mt: 2 }}
            >
              Record First Update
            </Button>
          </Box>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Timestamp</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Action</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Old Value ➔ New Value</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Executed By</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Lead</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {agingData.recentUpdates.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell sx={{ width: 180 }}>
                      <Typography variant="caption" fontWeight={700}>
                        {new Date(item.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Chip
                        label={item.actionType || 'Update'}
                        size="small"
                        color={
                          item.actionType === 'StatusChanged' ? 'secondary' :
                          item.actionType === 'FollowUpCompleted' ? 'success' :
                          item.actionType === 'FollowUpScheduled' ? 'primary' : 'default'
                        }
                        sx={{ fontSize: '0.68rem', fontWeight: 800 }}
                      />
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" sx={{ fontSize: '0.82rem' }}>
                        {item.description || '-'}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {item.oldValue || item.newValue ? (
                        <Typography variant="caption" color="text.secondary">
                          {item.oldValue || 'None'} ➔ <b>{item.newValue}</b>
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">-</Typography>
                      )}
                    </TableCell>

                    <TableCell>
                      <Typography variant="caption" fontWeight={600}>
                        {item.createdByName || 'System'}
                      </Typography>
                    </TableCell>

                    <TableCell align="right">
                      <Button
                        size="small"
                        onClick={() => navigate(`/ca/crm/leads/${item.leadId}`)}
                        sx={{ fontSize: '0.72rem', py: 0.2 }}
                      >
                        Lead #{item.leadId}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>

      {/* Record Lead Update Modal */}
      <Dialog open={noteModalOpen} onClose={() => setNoteModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Record Lead Audit Update / Note</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Select Target Lead</InputLabel>
                <Select
                  value={noteForm.leadId}
                  label="Select Target Lead"
                  onChange={(e) => setNoteForm({ ...noteForm, leadId: e.target.value })}
                >
                  {leadsList.map((l) => (
                    <MenuItem key={l.id} value={l.id}>
                      #{l.id} - {l.leadName} ({l.companyName || 'Lead'})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid xs={12}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={3}
                label="Audit Update Note"
                placeholder="Record customer requirement update, quotation negotiation, or internal remarks..."
                value={noteForm.note}
                onChange={(e) => setNoteForm({ ...noteForm, note: e.target.value })}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setNoteModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveNote} disabled={savingNote}>
            {savingNote ? 'Saving...' : 'Save Update'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Button, IconButton,
  Chip, Divider, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Select, FormControl,
  InputLabel, alpha, useTheme
} from '@mui/material';
import {
  ArrowBack, Edit, Delete, MonetizationOn, TrendingUp, Speed,
  Event, Business, Person, Phone, Email, LocationOn, Description,
  CheckCircle, Cancel, History, Add, Send
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import DealModal from './DealModal';

export default function DealDetailPage() {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;

  const [loading, setLoading] = useState(true);
  const [deal, setDeal] = useState(null);
  const [pipelines, setPipelines] = useState([]);
  const [editModalOpen, setEditModalOpen] = useState(false);

  // Stage change modal
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState('');
  const [stageRemarks, setStageRemarks] = useState('');

  const loadDeal = async () => {
    setLoading(true);
    try {
      const [dealRes, pipeRes] = await Promise.all([
        crmService.getDealById(companyId, id),
        crmService.getPipelines(companyId)
      ]);
      setDeal(dealRes.data?.data || null);
      setPipelines(pipeRes.data?.data || []);
      if (dealRes.data?.data) {
        setSelectedStageId(dealRes.data.data.stageId);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load deal details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeal();
  }, [id, companyId]);

  const handleStageMove = async () => {
    if (!selectedStageId) return;
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: Number(selectedStageId),
        remarks: stageRemarks || 'Stage updated from deal 360 view'
      });
      toast.success('Deal stage moved successfully! 🎯');
      setStageModalOpen(false);
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to move stage');
    }
  };

  const handleMarkWon = async () => {
    const currentPipe = pipelines.find(p => p.id === deal.pipelineId);
    const wonStage = currentPipe?.stages?.find(s => s.isWon);
    if (!wonStage) {
      toast.error('Won stage not defined for this pipeline');
      return;
    }
    try {
      await crmService.moveDealStage(companyId, id, {
        stageId: wonStage.id,
        status: 'Won',
        remarks: 'Deal closed won!'
      });
      toast.success('🎉 Deal Marked as Won!');
      loadDeal();
    } catch (err) {
      console.error(err);
      toast.error('Failed to mark won');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  if (!deal) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="h6">Deal not found</Typography>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/crm/deals/kanban')} sx={{ mt: 2 }}>
          Back to Kanban
        </Button>
      </Box>
    );
  }

  const currentPipe = pipelines.find(p => p.id === deal.pipelineId);

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader
        title={deal.dealName}
        subtitle={`${deal.dealCode} • Pipeline: ${deal.pipelineName || 'Standard'} • Created ${deal.createdAt ? new Date(deal.createdAt).toLocaleDateString() : ''}`}
        action={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBack />}
              onClick={() => navigate('/ca/crm/deals/kanban')}
              size="small"
            >
              Back to Kanban
            </Button>
            <Button
              variant="outlined"
              startIcon={<Edit />}
              onClick={() => setEditModalOpen(true)}
              size="small"
            >
              Edit Deal
            </Button>
            {deal.status === 'Open' && (
              <>
                <Button
                  variant="outlined"
                  color="primary"
                  onClick={() => setStageModalOpen(true)}
                  size="small"
                >
                  Move Stage
                </Button>
                <Button
                  variant="contained"
                  color="success"
                  startIcon={<CheckCircle />}
                  onClick={handleMarkWon}
                  size="small"
                >
                  Mark Won
                </Button>
              </>
            )}
          </Box>
        }
      />

      {/* Stage Progression Bar */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, textTransform: 'uppercase', mb: 1, display: 'block' }}>
          Pipeline Stage Progression
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', py: 1 }}>
          {(currentPipe?.stages || []).map((st, idx) => {
            const isCurrent = st.id === deal.stageId;
            const isPassed = st.displayOrder < (currentPipe?.stages?.find(s => s.id === deal.stageId)?.displayOrder || 0);
            return (
              <Box
                key={st.id}
                sx={{
                  flex: 1,
                  minWidth: 140,
                  p: 1.5,
                  borderRadius: 2,
                  bgcolor: isCurrent
                    ? alpha(st.stageColor || '#2563EB', 0.15)
                    : isPassed
                    ? alpha('#10B981', 0.08)
                    : alpha(theme.palette.divider, 0.2),
                  border: '1.5px solid',
                  borderColor: isCurrent
                    ? st.stageColor || '#2563EB'
                    : isPassed
                    ? '#10B981'
                    : 'transparent',
                  textAlign: 'center'
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 800, color: isCurrent ? st.stageColor : isPassed ? '#059669' : 'text.secondary' }}>
                  {idx + 1}. {st.stageName}
                </Typography>
                <Typography variant="caption" display="block" color="text.secondary">
                  {st.winProbability}% Win
                </Typography>
              </Box>
            );
          })}
        </Box>
      </Paper>

      {/* Financial Metric Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.15) }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>CONTRACT DEAL VALUE</Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: theme.palette.primary.main, mt: 0.5 }}>
              ₹{(deal.dealValue || 0).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" color="text.secondary">Nominal opportunity total</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#10B981', 0.04), border: '1px solid', borderColor: alpha('#10B981', 0.15) }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>WEIGHTED REVENUE</Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#059669', mt: 0.5 }}>
              ₹{Math.round(deal.weightedValue || 0).toLocaleString('en-IN')}
            </Typography>
            <Typography variant="caption" color="text.secondary">Value × {deal.winProbability}% probability</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha('#F59E0B', 0.04), border: '1px solid', borderColor: alpha('#F59E0B', 0.15) }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>EXPECTED CLOSE</Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: '#D97706', mt: 0.8 }}>
              {deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : 'N/A'}
            </Typography>
            <Typography variant="caption" color="text.secondary">Forecast closing date</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card sx={{ p: 2, bgcolor: alpha(deal.status === 'Won' ? '#10B981' : deal.status === 'Lost' ? '#EF4444' : '#2563EB', 0.04), border: '1px solid', borderColor: alpha(deal.status === 'Won' ? '#10B981' : deal.status === 'Lost' ? '#EF4444' : '#2563EB', 0.15) }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>DEAL STATUS</Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: deal.status === 'Won' ? '#059669' : deal.status === 'Lost' ? '#DC2626' : theme.palette.primary.main, mt: 0.8 }}>
              {deal.status.toUpperCase()}
            </Typography>
            <Typography variant="caption" color="text.secondary">{deal.lossReason || 'Current pipeline phase'}</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Main Grid: Details, Line Items, and Audit History */}
      <Grid container spacing={3}>
        {/* Left Col: Account & Line items */}
        <Grid item xs={12} md={7}>
          {/* Account Profile Card */}
          <Paper sx={{ p: 2.5, mb: 3, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Business color="primary" /> Customer Account & Contact Details
            </Typography>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Company / Customer Name</Typography>
                <Typography variant="body1" fontWeight={700}>{deal.customerName || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Primary Contact Person</Typography>
                <Typography variant="body1" fontWeight={700}>{deal.contactName || 'Account Contact'}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Phone / Mobile</Typography>
                <Typography variant="body2">{deal.contactMobile || deal.customerMobile || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Email Address</Typography>
                <Typography variant="body2">{deal.contactEmail || deal.customerEmail || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Lead Acquisition Source</Typography>
                <Chip label={deal.leadSourceId || 'Manual'} size="small" sx={{ mt: 0.5, fontWeight: 700 }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">Assigned Sales Representative</Typography>
                <Typography variant="body1" fontWeight={600}>{deal.dealOwnerName || 'Unassigned'}</Typography>
              </Grid>
            </Grid>
          </Paper>

          {/* Line Items Table */}
          <Paper sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Description color="primary" /> Quotation Products & Line Items ({deal.items?.length || 0})
            </Typography>

            {deal.items && deal.items.length > 0 ? (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                    <TableRow>
                      <TableCell>Item Name & SKU</TableCell>
                      <TableCell align="center">Qty</TableCell>
                      <TableCell align="right">Unit Price</TableCell>
                      <TableCell align="center">Disc %</TableCell>
                      <TableCell align="center">GST %</TableCell>
                      <TableCell align="right">Total (₹)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {deal.items.map((it, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{it.itemName}</Typography>
                          <Typography variant="caption" color="text.secondary">{it.sku || 'SKU-N/A'}</Typography>
                        </TableCell>
                        <TableCell align="center">{it.quantity}</TableCell>
                        <TableCell align="right">₹{it.unitPrice?.toLocaleString('en-IN')}</TableCell>
                        <TableCell align="center">{it.discountPercent}%</TableCell>
                        <TableCell align="center">{it.taxPercent}%</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800 }}>
                          ₹{it.totalAmount?.toLocaleString('en-IN')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No individual product items attached to this deal. Total nominal value: ₹{(deal.dealValue || 0).toLocaleString('en-IN')}.
              </Typography>
            )}
          </Paper>
        </Grid>

        {/* Right Col: Timeline & Audit History */}
        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <History color="primary" /> Stage Progression Audit Trail
            </Typography>

            {deal.stageHistory && deal.stageHistory.length > 0 ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {deal.stageHistory.map((h, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: alpha(theme.palette.primary.main, 0.03),
                      borderLeft: '4px solid',
                      borderColor: theme.palette.primary.main
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
                      {h.createdAt ? new Date(h.createdAt).toLocaleString() : ''} • By {h.changedByName || 'System'}
                    </Typography>
                    <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                      {h.fromStageName ? `${h.fromStageName} ➔ ` : ''}{h.toStageName}
                    </Typography>
                    {h.remarks && (
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                        Note: {h.remarks}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No stage history recorded yet.
              </Typography>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Stage Move Dialog */}
      <Dialog open={stageModalOpen} onClose={() => setStageModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Move Deal Stage</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth size="small" sx={{ mb: 2, mt: 1 }}>
            <InputLabel>Target Stage</InputLabel>
            <Select
              value={selectedStageId}
              label="Target Stage"
              onChange={(e) => setSelectedStageId(e.target.value)}
            >
              {(currentPipe?.stages || []).map(s => (
                <MenuItem key={s.id} value={s.id}>
                  {s.stageName} ({s.winProbability}%)
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Transition Notes / Remarks"
            multiline
            rows={3}
            fullWidth
            size="small"
            value={stageRemarks}
            onChange={(e) => setStageRemarks(e.target.value)}
            placeholder="e.g. Sent revised price proposal, client approved specs..."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setStageModalOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleStageMove}>Confirm Move</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Deal Modal */}
      <DealModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSuccess={loadDeal}
        companyId={companyId}
        deal={deal}
        pipelines={pipelines}
        initialPipelineId={deal.pipelineId}
      />
    </Box>
  );
}

import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Button, IconButton,
  TextField, InputAdornment, MenuItem, Select, FormControl, InputLabel,
  Chip, Avatar, Tooltip, Dialog, DialogTitle, DialogContent, DialogActions,
  CircularProgress, alpha, useTheme, Divider, Paper, Collapse
} from '@mui/material';
import {
  ViewKanban, FormatListBulleted, Add, Search, FilterList,
  MonetizationOn, TrendingUp, Speed, Event, Business, Person,
  Phone, WhatsApp, CheckCircle, Cancel, Refresh, ArrowForward,
  MoreVert, Edit, Delete, ViewSidebar, KeyboardArrowDown, KeyboardArrowUp, Replay
} from '@mui/icons-material';
import toast from 'react-hot-toast';
import PageHeader from '../../../components/common/PageHeader';
import { crmService } from '../../../services/crmServices';
import DealModal from './DealModal';
import CrmQuickViewDrawer from '../../../components/crm/CrmQuickViewDrawer';

export default function DealKanbanPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const isManager = ['Company Admin', 'Super Admin', 'Sales Manager', 'Field Sales Manager'].includes(user?.roleName);

  const [loading, setLoading] = useState(true);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState(1);
  const [board, setBoard] = useState(null);
  const [employees, setEmployees] = useState([]);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedOwner, setSelectedOwner] = useState('');

  // Drag and Drop state
  const [draggedDeal, setDraggedDeal] = useState(null);
  const [dragOverStageId, setDragOverStageId] = useState(null);

  // Modals
  const [dealModalOpen, setDealModalOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState(null);
  const [modalStageId, setModalStageId] = useState(null);

  // Loss Reason Modal
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [pendingDrop, setPendingDrop] = useState(null);
  const [lossReason, setLossReason] = useState('Competitor Pricing');

  // Basalt UX: Quick-View Drawer & Folded Lost Deals Reopen Tray
  const [quickViewDeal, setQuickViewDeal] = useState(null);
  const [lostExpanded, setLostExpanded] = useState(false);

  // Load Pipelines
  const loadPipelines = async () => {
    try {
      const res = await crmService.getPipelines(companyId);
      const list = res.data?.data || [];
      setPipelines(list);
        if (list.length > 0 && !list.some(p => p.id === selectedPipelineId)) {
          const def = list.find(p => p.isDefault) || list[0];
          setSelectedPipelineId(def.id);
        }
      } catch (err) {
        console.error(err);
      }
    };

    // Load Kanban Board Data
    const loadBoard = useCallback(async (pipelineId) => {
      if (!pipelineId) return;
      setLoading(true);
      try {
        const params = {};
        const ownerFilter = !isManager && user?.id ? user.id : selectedOwner;
        if (ownerFilter) params.dealOwnerId = ownerFilter;
        if (search.trim()) params.search = search.trim();

        const res = await crmService.getKanbanBoard(companyId, pipelineId, params);
        const rawBoard = res.data?.data || null;

        // Auto-sync: Ensure deals with Won status appear in the Won column
        if (rawBoard?.columns) {
          const wonCol = rawBoard.columns.find(c => c.isWon);
          if (wonCol) {
            rawBoard.columns.forEach(col => {
              if (!col.isWon) {
                const wonDeals = (col.deals || []).filter(d => d.status === 'Won' || d.leadStatus === 'Won');
                if (wonDeals.length > 0) {
                  col.deals = col.deals.filter(d => d.status !== 'Won' && d.leadStatus !== 'Won');
                  wonCol.deals = [...(wonCol.deals || []), ...wonDeals.map(d => ({ ...d, stageId: wonCol.stageId, status: 'Won', winProbability: 100 }))];
                }
              }
            });
          }
        }
        setBoard(rawBoard);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load Deals Kanban board');
      } finally {
        setLoading(false);
      }
    }, [companyId, selectedOwner, search, isManager, user?.id]);

    useEffect(() => {
      loadPipelines();
    }, [companyId]);

    useEffect(() => {
      if (selectedPipelineId) {
        loadBoard(selectedPipelineId);
      }
    }, [selectedPipelineId, loadBoard]);

    // Drag & Drop Handlers
    const handleDragStart = (e, deal) => {
      setDraggedDeal(deal);
      e.dataTransfer.setData('text/plain', String(deal.id));
      e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e, stageId) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverStageId !== stageId) {
        setDragOverStageId(stageId);
      }
    };

    const handleDragLeave = (e, stageId) => {
      if (dragOverStageId === stageId) {
        setDragOverStageId(null);
      }
    };

    const handleDrop = async (e, targetStageId) => {
      e.preventDefault();
      setDragOverStageId(null);
      if (!draggedDeal || draggedDeal.stageId === targetStageId) return;

      const targetStage = board?.columns?.find(c => c.stageId === targetStageId);
      if (!targetStage) return;

      // Check if target is Lost stage
      if (targetStage.isLost) {
        setPendingDrop({ dealId: draggedDeal.id, targetStageId });
        setLossModalOpen(true);
        return;
      }

      // Optimistic UI Update
      executeStageMove(draggedDeal.id, targetStageId, null, targetStage.isWon ? 'Won' : 'Open');
    };

    const executeStageMove = async (dealId, targetStageId, reason = null, status = 'Open') => {
      // Optimistic update on current board
      setBoard(prev => {
        if (!prev) return prev;
        let movedDeal = null;
        const updatedCols = prev.columns.map(col => {
          const found = col.deals.find(d => d.id === dealId);
          if (found) {
            movedDeal = { ...found, stageId: targetStageId, status };
            return {
              ...col,
              deals: col.deals.filter(d => d.id !== dealId),
              totalDealsCount: col.totalDealsCount - 1,
              totalDealValue: col.totalDealValue - found.dealValue,
              totalWeightedValue: col.totalWeightedValue - found.weightedValue
            };
          }
          return col;
        });

        if (!movedDeal) return prev;

        const finalCols = updatedCols.map(col => {
          if (col.stageId === targetStageId) {
            const newWeighted = (movedDeal.dealValue * col.winProbability) / 100;
            const updatedDeal = { ...movedDeal, weightedValue: newWeighted, winProbability: col.winProbability };
            return {
              ...col,
              deals: [updatedDeal, ...col.deals],
              totalDealsCount: col.totalDealsCount + 1,
              totalDealValue: col.totalDealValue + movedDeal.dealValue,
              totalWeightedValue: col.totalWeightedValue + newWeighted
            };
          }
          return col;
        });

        return { ...prev, columns: finalCols };
      });

      try {
        await crmService.moveDealStage(companyId, dealId, {
          stageId: targetStageId,
          status,
          lossReason: reason,
          remarks: reason ? `Deal lost: ${reason}` : `Stage moved to ${targetStageId}`
        });
        toast.success(status === 'Won' ? '🎉 Deal Won! Congratulations!' : 'Deal stage updated! ⚡');
      } catch (err) {
        console.error(err);
        toast.error('Failed to move deal stage');
        loadBoard(selectedPipelineId);
      }
    };

    const handleConfirmLoss = () => {
      if (pendingDrop) {
        executeStageMove(pendingDrop.dealId, pendingDrop.targetStageId, lossReason, 'Lost');
      }
      setLossModalOpen(false);
      setPendingDrop(null);
    };

    const handleReopenDeal = async (deal) => {
      const firstOpenCol = board?.columns?.find(c => !c.isWon && !c.isLost);
      if (!firstOpenCol) return;
      await executeStageMove(deal.id, firstOpenCol.stageId, null, 'Open');
    };

    const handleOpenNewDeal = (stageId = null) => {
      setActiveDeal(null);
      setModalStageId(stageId);
      setDealModalOpen(true);
    };

    const handleEditDeal = (deal) => {
      setActiveDeal(deal);
      setDealModalOpen(true);
    };

    const summary = board?.summary || {
      totalOpenDealsCount: 0,
      totalPipelineValue: 0,
      totalWeightedForecast: 0,
      avgWinProbability: 0
    };

    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <PageHeader
          title="Deals Pipeline & Opportunities"
          subtitle="Visual multi-pipeline revenue acceleration engine with weighted forecasting & drag-and-drop progression"
          action={
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                startIcon={<FormatListBulleted />}
                onClick={() => navigate('/ca/crm/deals/list')}
                size="small"
              >
                List View
              </Button>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => handleOpenNewDeal()}
                size="small"
              >
                + New Opportunity
              </Button>
            </Box>
          }
        />

        {/* Financial Summary Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.15) }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
                    ACTIVE OPPORTUNITIES
                  </Typography>
                  <Typography variant="h4" fontWeight={800} sx={{ color: theme.palette.primary.main, mt: 0.5 }}>
                    {summary.totalOpenDealsCount}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">In active sales funnel</Typography>
                </Box>
                <ViewKanban sx={{ fontSize: 44, color: theme.palette.primary.main, opacity: 0.8 }} />
              </Box>
            </Card>
          </Grid>

          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ p: 2, bgcolor: alpha('#10B981', 0.04), border: '1px solid', borderColor: alpha('#10B981', 0.15) }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
                    UNWEIGHTED PIPELINE VALUE
                  </Typography>
                  <Typography variant="h4" fontWeight={800} sx={{ color: '#059669', mt: 0.5 }}>
                    ₹{(summary.totalPipelineValue || 0).toLocaleString('en-IN')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">100% nominal contract sum</Typography>
                </Box>
                <MonetizationOn sx={{ fontSize: 44, color: '#059669', opacity: 0.8 }} />
              </Box>
            </Card>
          </Grid>

          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ p: 2, bgcolor: alpha('#6366F1', 0.04), border: '1px solid', borderColor: alpha('#6366F1', 0.15) }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
                    WEIGHTED REVENUE FORECAST
                  </Typography>
                  <Typography variant="h4" fontWeight={800} sx={{ color: '#4F46E5', mt: 0.5 }}>
                    ₹{Math.round(summary.totalWeightedForecast || 0).toLocaleString('en-IN')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">Probability-adjusted cash forecast</Typography>
                </Box>
                <TrendingUp sx={{ fontSize: 44, color: '#4F46E5', opacity: 0.8 }} />
              </Box>
            </Card>
          </Grid>

          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ p: 2, bgcolor: alpha('#F59E0B', 0.04), border: '1px solid', borderColor: alpha('#F59E0B', 0.15) }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
                    AVG WIN PROBABILITY
                  </Typography>
                  <Typography variant="h4" fontWeight={800} sx={{ color: '#D97706', mt: 0.5 }}>
                    {Math.round(summary.avgWinProbability || 0)}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">Stage-weighted confidence</Typography>
                </Box>
                <Speed sx={{ fontSize: 44, color: '#D97706', opacity: 0.8 }} />
              </Box>
            </Card>
          </Grid>
        </Grid>

        {/* Pipeline Selector & Search Bar */}
        <Paper sx={{ p: 2, mb: 3, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Pipeline Switcher */}
            <FormControl size="small" sx={{ minWidth: 260 }}>
              <InputLabel>Active Pipeline</InputLabel>
              <Select
                value={selectedPipelineId}
                label="Active Pipeline"
                onChange={(e) => setSelectedPipelineId(Number(e.target.value))}
              >
                {pipelines.map(p => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.pipelineName} {p.isDefault ? '⭐' : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Search */}
            <TextField
              placeholder="Search deals, code, customer..."
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start"><Search fontSize="small" /></InputAdornment>
                )
              }}
              sx={{ width: 280 }}
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<Refresh />}
              onClick={() => loadBoard(selectedPipelineId)}
            >
              Refresh Board
            </Button>
          </Box>
        </Paper>

        {/* Visual Kanban Board */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
            <CircularProgress color="primary" />
          </Box>
        ) : (
          <Box
            sx={{
              display: 'flex',
              gap: 2,
              overflowX: 'auto',
              pb: 2,
              minHeight: '650px',
              alignItems: 'flex-start'
            }}
          >
            {(board?.columns || []).map((col) => {
              const isHovered = dragOverStageId === col.stageId;
              return (
                <Box
                  key={col.stageId}
                  onDragOver={(e) => handleDragOver(e, col.stageId)}
                  onDragLeave={(e) => handleDragLeave(e, col.stageId)}
                  onDrop={(e) => handleDrop(e, col.stageId)}
                  sx={{
                    flex: '0 0 310px',
                    maxWidth: '310px',
                    bgcolor: isHovered
                      ? alpha(col.stageColor || '#2563EB', 0.12)
                      : alpha(theme.palette.background.paper, 0.7),
                    borderRadius: 1.5,
                    p: 1.5,
                    border: '1.5px solid',
                    borderColor: isHovered ? col.stageColor : alpha(theme.palette.divider, 0.8),
                    boxShadow: isHovered ? 3 : 0,
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: 'calc(100vh - 270px)'
                  }}
                >
                  {/* Column Header */}
                  <Box sx={{ mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: '4px',
                            bgcolor: col.stageColor || '#2563EB'
                          }}
                        />
                        <Typography variant="subtitle2" fontWeight={800} noWrap sx={{ maxWidth: 180 }}>
                          {col.stageName}
                        </Typography>
                      </Box>
                      <Chip
                        label={`${col.winProbability}%`}
                        size="small"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.7rem',
                          height: 20,
                          bgcolor: alpha(col.stageColor || '#2563EB', 0.12),
                          color: col.stageColor || '#2563EB'
                        }}
                      />
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.8 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {col.totalDealsCount} {col.totalDealsCount === 1 ? 'deal' : 'deals'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.primary', fontWeight: 800 }}>
                        ₹{(col.totalDealValue || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  </Box>

                  <Divider sx={{ mb: 1.5 }} />

                  {/* Cards Container */}
                  <Box
                    sx={{
                      overflowY: 'auto',
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 1.5,
                      pr: 0.5
                    }}
                  >
                    {col.deals.length === 0 ? (
                      <Box
                        sx={{
                          py: 5,
                          textAlign: 'center',
                          color: 'text.secondary',
                          border: '1px dashed',
                          borderColor: alpha(theme.palette.divider, 0.6),
                          borderRadius: 1
                        }}
                      >
                        <Typography variant="caption">Drag deals here</Typography>
                      </Box>
                    ) : (
                      col.deals.map((deal) => {
                        const isOverdue = new Date(deal.expectedCloseDate) < new Date() && deal.status === 'Open';
                        return (
                          <Card
                            key={deal.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, deal)}
                            onClick={() => navigate(`/ca/crm/deals/${deal.id}`)}
                            sx={{
                              p: 1.8,
                              cursor: 'grab',
                              '&:active': { cursor: 'grabbing' },
                              borderRadius: 1,
                              boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                              border: '1px solid',
                              borderColor: alpha(theme.palette.divider, 0.6),
                              transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                              '&:hover': {
                                transform: 'translateY(-2px)',
                                boxShadow: '0 6px 14px rgba(0,0,0,0.1)'
                              }
                            }}
                          >
                            {/* Deal Code & Status */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800 }}>
                                {deal.dealCode}
                              </Typography>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                {deal.status === 'Won' && (
                                  <Chip label="WON" size="small" color="success" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }} />
                                )}
                                {deal.status === 'Lost' && (
                                  <Chip label="LOST" size="small" color="error" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }} />
                                )}
                                <Tooltip title="Quick View Drawer">
                                  <IconButton
                                    size="small"
                                    onClick={(e) => { e.stopPropagation(); setQuickViewDeal(deal); }}
                                    sx={{ p: 0.25, color: 'primary.main' }}
                                  >
                                    <ViewSidebar sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </Box>

                            {/* Deal Name */}
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.8, lineHeight: 1.3 }}>
                              {deal.dealName}
                            </Typography>

                            {/* Customer & Contact */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: deal.contactName ? 0.3 : 1 }}>
                              <Business sx={{ fontSize: 16, color: 'text.secondary' }} />
                              <Typography variant="caption" noWrap sx={{ fontWeight: 700, color: 'text.primary' }}>
                                {deal.customerName || 'Direct Account'}
                              </Typography>
                            </Box>
                            {deal.contactName && (
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1 }}>
                                <Person sx={{ fontSize: 15, color: 'primary.main' }} />
                                <Typography variant="caption" noWrap sx={{ fontWeight: 600, color: 'primary.main' }}>
                                  {deal.contactName}
                                </Typography>
                              </Box>
                            )}

                            <Divider sx={{ my: 1, borderStyle: 'dashed' }} />

                            {/* Value & Forecast */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Box>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', textTransform: 'uppercase' }}>
                                  Contract Value
                                </Typography>
                                <Typography variant="body2" fontWeight={800} sx={{ color: theme.palette.primary.main }}>
                                  ₹{(deal.dealValue || 0).toLocaleString('en-IN')}
                                </Typography>
                              </Box>
                              <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.68rem', textTransform: 'uppercase' }}>
                                  Weighted
                                </Typography>
                                <Typography variant="body2" fontWeight={700} sx={{ color: '#059669' }}>
                                  ₹{Math.round(deal.weightedValue || 0).toLocaleString('en-IN')}
                                </Typography>
                              </Box>
                            </Box>

                            {/* Footer: Date & Rep */}
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.2, pt: 0.8, borderTop: '1px solid', borderColor: alpha(theme.palette.divider, 0.4) }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Event sx={{ fontSize: 14, color: isOverdue ? '#dc2626' : 'text.secondary' }} />
                                <Typography variant="caption" sx={{ color: isOverdue ? '#dc2626' : 'text.secondary', fontWeight: isOverdue ? 800 : 500 }}>
                                  {deal.expectedCloseDate ? deal.expectedCloseDate.split('T')[0] : 'No date'}
                                </Typography>
                              </Box>

                              <Tooltip title={`Owner: ${deal.dealOwnerName || 'Unassigned'}`}>
                                <Avatar sx={{ width: 22, height: 22, fontSize: '0.65rem', bgcolor: alpha(theme.palette.primary.main, 0.2), color: theme.palette.primary.main, fontWeight: 700 }}>
                                  {(deal.dealOwnerName || 'U').charAt(0)}
                                </Avatar>
                              </Tooltip>
                            </Box>
                          </Card>
                        );
                      })
                    )}
                  </Box>

                  {/* Add Deal in Column Button */}
                  <Button
                    size="small"
                    startIcon={<Add />}
                    onClick={() => handleOpenNewDeal(col.stageId)}
                    sx={{ mt: 1.5, color: 'text.secondary', textTransform: 'none', justifyContent: 'flex-start' }}
                  >
                    Add Deal
                  </Button>
                </Box>
              );
            })}
          </Box>
        )}

        {/* Basalt UX: Folded Lost Opportunities Tray with 1-Click Reopen */}
        {(() => {
          const lostDeals = (board?.columns || []).filter(c => c.isLost).flatMap(c => c.deals || []);
          if (lostDeals.length === 0) return null;
          return (
            <Paper sx={{ mt: 3, p: 2, borderRadius: 1.5, border: '1px solid', borderColor: alpha('#ef4444', 0.25), bgcolor: alpha('#fef2f2', 0.4) }}>
              <Box
                onClick={() => setLostExpanded(!lostExpanded)}
                sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Cancel color="error" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={800} color="error.main">
                    Lost Opportunities ({lostDeals.length})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Review loss reasons or reopen a deal back into the active pipeline
                  </Typography>
                </Box>
                <IconButton size="small">
                  {lostExpanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                </IconButton>
              </Box>
              <Collapse in={lostExpanded}>
                <Divider sx={{ my: 1.5 }} />
                <Grid container spacing={1.5}>
                  {lostDeals.map(ld => (
                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={ld.id}>
                      <Card variant="outlined" sx={{ p: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: 'background.paper' }}>
                        <Box sx={{ minWidth: 0, pr: 1 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>{ld.dealName}</Typography>
                          <Typography variant="caption" color="text.secondary" display="block" noWrap>
                            {ld.customerName} • ₹{Number(ld.dealValue || 0).toLocaleString('en-IN')}
                          </Typography>
                          {ld.lossReason && (
                            <Chip size="small" label={ld.lossReason} color="error" variant="outlined" sx={{ mt: 0.5, height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                          )}
                        </Box>
                        <Button
                          size="small"
                          variant="outlined"
                          color="warning"
                          startIcon={<Replay />}
                          onClick={() => handleReopenDeal(ld)}
                          sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 700 }}
                        >
                          Reopen
                        </Button>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              </Collapse>
            </Paper>
          );
        })()}

        {/* Deal Create / Edit Modal */}
        <DealModal
          open={dealModalOpen}
          onClose={() => setDealModalOpen(false)}
          onSuccess={() => loadBoard(selectedPipelineId)}
          companyId={companyId}
          deal={activeDeal}
          pipelines={pipelines}
          initialPipelineId={selectedPipelineId}
          initialStageId={modalStageId}
          employees={employees}
        />

        {/* Capture Loss Reason Modal */}
        <Dialog open={lossModalOpen} onClose={() => setLossModalOpen(false)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Cancel color="error" />
            <Typography variant="h6" fontWeight={700}>Record Deal Loss Reason</Typography>
          </DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              To improve future win rates, please select the primary reason for losing this opportunity:
            </Typography>
            <FormControl fullWidth size="small">
              <InputLabel>Loss Reason</InputLabel>
              <Select
                value={lossReason}
                label="Loss Reason"
                onChange={(e) => setLossReason(e.target.value)}
              >
                <MenuItem value="Competitor Pricing">Competitor Pricing</MenuItem>
                <MenuItem value="Competitor Product Features">Competitor Product Features</MenuItem>
                <MenuItem value="Budget / Project Cancelled">Budget / Project Cancelled</MenuItem>
                <MenuItem value="Delivery Lead Time Too Long">Delivery Lead Time Too Long</MenuItem>
                <MenuItem value="Prospect Unresponsive / Lost Contact">Prospect Unresponsive / Lost Contact</MenuItem>
                <MenuItem value="Payment Terms Mismatch">Payment Terms Mismatch</MenuItem>
                <MenuItem value="Other">Other Reason</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setLossModalOpen(false)}>Cancel</Button>
            <Button variant="contained" color="error" onClick={handleConfirmLoss}>
              Mark as Lost
            </Button>
          </DialogActions>
        </Dialog>

        {/* Quick View Slide Drawer */}
        {(() => {
          const allBoardDeals = (board?.columns || []).flatMap(c => c.deals || []);
          const currentIdx = quickViewDeal ? allBoardDeals.findIndex(d => d.id === quickViewDeal.id) : -1;
          return (
            <CrmQuickViewDrawer
              open={!!quickViewDeal}
              onClose={() => setQuickViewDeal(null)}
              entityType="deal"
              entity={quickViewDeal}
              companyId={companyId}
              onRefresh={() => loadBoard(selectedPipelineId)}
              hasPrevious={currentIdx > 0}
              hasNext={currentIdx >= 0 && currentIdx < allBoardDeals.length - 1}
              onNavigatePrevious={() => {
                if (currentIdx > 0) setQuickViewDeal(allBoardDeals[currentIdx - 1]);
              }}
              onNavigateNext={() => {
                if (currentIdx >= 0 && currentIdx < allBoardDeals.length - 1) setQuickViewDeal(allBoardDeals[currentIdx + 1]);
              }}
            />
          );
        })()}
      </Box>
    );
  }

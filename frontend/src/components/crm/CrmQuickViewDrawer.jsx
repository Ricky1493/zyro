import React, { useState, useEffect, useCallback } from 'react';
import {
  Drawer, Box, Typography, IconButton, Button, Chip, Divider, Tabs, Tab,
  TextField, MenuItem, Select, FormControl, InputLabel, CircularProgress,
  Stack, Tooltip, alpha, useTheme, Avatar
} from '@mui/material';
import {
  Close, OpenInNew, ArrowBack, ArrowForward, Phone, WhatsApp, Email,
  ReceiptLong, Transform, NoteAdd, Event, CheckCircle, AccessTime,
  Business, Person, LocationOn, TrendingUp, Send, History
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { crmService } from '../../services/crmServices';

/**
 * Reusable slide-out Quick-View Drawer for Leads, Deals, and Quotations.
 * Eliminates full-page navigation friction and supports Alt+Arrow keyboard cycling.
 */
export default function CrmQuickViewDrawer({
  open,
  onClose,
  entityType = 'lead',
  entity,
  companyId,
  onRefresh,
  onNavigatePrevious,
  onNavigateNext,
  hasPrevious = false,
  hasNext = false,
  onConvertLead
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(0);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [details, setDetails] = useState(null);

  // Quick activity / note logging state
  const [activityType, setActivityType] = useState('Note'); // 'Note' | 'Call' | 'Meeting' | 'WhatsApp' | 'Email'
  const [activityText, setActivityText] = useState('');
  const [followUpDate, setFollowUpDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [savingActivity, setSavingActivity] = useState(false);

  const loadEntityDetails = useCallback(async () => {
    if (!open || !entity?.id || !companyId) return;
    setLoadingDetails(true);
    try {
      if (entityType === 'lead') {
        const res = await crmService.getLeadById(companyId, entity.id);
        setDetails(res.data?.data || res.data || null);
      } else if (entityType === 'deal') {
        const res = await crmService.getDealById(companyId, entity.id);
        setDetails(res.data?.data || res.data || null);
      } else if (entityType === 'quote') {
        const res = await crmService.getQuotationById(companyId, entity.id);
        setDetails(res.data?.data || res.data || null);
      }
    } catch (err) {
      console.error('Failed to load quick view details', err);
    } finally {
      setLoadingDetails(false);
    }
  }, [open, entity?.id, entityType, companyId]);

  useEffect(() => {
    if (open) {
      setActiveTab(0);
      setActivityText('');
      loadEntityDetails();
    } else {
      setDetails(null);
    }
  }, [open, entity?.id, loadEntityDetails]);

  // Keyboard shortcuts: Alt+ArrowUp/Left (prev), Alt+ArrowDown/Right (next)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) {
        if (hasPrevious && onNavigatePrevious) {
          e.preventDefault();
          onNavigatePrevious();
        }
      } else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) {
        if (hasNext && onNavigateNext) {
          e.preventDefault();
          onNavigateNext();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, hasPrevious, hasNext, onNavigatePrevious, onNavigateNext]);

  if (!entity) return null;

  const actualLead = entityType === 'lead' ? (details?.lead || entity) : null;
  const actualDeal = entityType === 'deal' ? (details || entity) : null;
  const actualQuote = entityType === 'quote' ? (details || entity) : null;

  const title = entityType === 'lead'
    ? (actualLead?.leadName || 'Lead')
    : entityType === 'deal'
      ? (actualDeal?.dealName || 'Deal')
      : (actualQuote?.quoteNumber || 'Quotation');

  const subtitle = entityType === 'lead'
    ? (actualLead?.companyName || actualLead?.leadCode || '')
    : entityType === 'deal'
      ? (actualDeal?.customerName || actualDeal?.dealCode || '')
      : (actualQuote?.customerName || '');

  const statusText = entityType === 'lead'
    ? actualLead?.status
    : entityType === 'deal'
      ? (actualDeal?.stageName || actualDeal?.status)
      : actualQuote?.status;

  const mobile = actualLead?.mobile || actualDeal?.contactMobile || actualDeal?.customerMobile || '';
  const email = actualLead?.email || actualDeal?.contactEmail || actualDeal?.customerEmail || '';

  const fullPageUrl = entityType === 'lead'
    ? `/ca/crm/leads/${entity.id}`
    : entityType === 'deal'
      ? `/ca/crm/deals/${entity.id}`
      : `/ca/crm/quotes/${entity.id}`;

  const handleQuickLogActivity = async (e) => {
    e.preventDefault();
    if (!activityText.trim()) {
      toast.error('Please enter notes or remarks');
      return;
    }
    setSavingActivity(true);
    try {
      if (entityType === 'lead') {
        if (activityType === 'Note') {
          await crmService.addLeadNote(companyId, entity.id, { note: activityText.trim() });
          toast.success('Note added to lead');
        } else {
          await crmService.saveFollowUp(companyId, entity.id, {
            followUpType: activityType,
            followUpDate: new Date(followUpDate).toISOString(),
            remarks: activityText.trim(),
            priority: 'Medium'
          });
          toast.success(`${activityType} follow-up scheduled`);
        }
        await loadEntityDetails();
        onRefresh?.();
      } else {
        toast.success('Activity logged');
      }
      setActivityText('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to log activity');
    } finally {
      setSavingActivity(false);
    }
  };

  const handleQuickCreateQuote = () => {
    onClose();
    if (entityType === 'lead') {
      navigate(`/ca/crm/quotes/new?leadId=${actualLead.id}&leadName=${encodeURIComponent(actualLead.leadName || '')}&companyName=${encodeURIComponent(actualLead.companyName || '')}&dealId=${actualLead.dealId || ''}${actualLead.latestQuoteId ? `&quoteId=${actualLead.latestQuoteId}&mode=revision` : ''}`);
    } else if (entityType === 'deal') {
      navigate(`/ca/crm/quotes/new?dealId=${actualDeal.id}&companyName=${encodeURIComponent(actualDeal.customerName || '')}`);
    }
  };

  const handleGenerateInvoice = () => {
    onClose();
    if (entityType === 'deal') {
      navigate(`/ca/billing/sales/new?dealId=${actualDeal.id}&customerId=${actualDeal.customerId || ''}`);
    } else if (entityType === 'quote') {
      navigate(`/ca/billing/sales/new?quoteId=${actualQuote.id}&dealId=${actualQuote.dealId || ''}&customerId=${actualQuote.customerId || ''}`);
    }
  };

  const followUps = details?.followUps || [];
  const timeline = details?.timeline || details?.stageHistory || [];
  const notes = details?.notes || [];

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: { xs: '100%', sm: 480 },
          boxShadow: '-8px 0 32px rgba(0,0,0,0.08)',
          display: 'flex',
          flexDirection: 'column'
        }
      }}
    >
      {/* Top Header */}
      <Box sx={{ p: 2.5, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#f8fafc' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Chip
              size="small"
              label={entityType.toUpperCase()}
              color="primary"
              sx={{ fontWeight: 800, fontSize: '0.68rem', height: 22 }}
            />
            {statusText && (
              <Chip
                size="small"
                variant="outlined"
                label={statusText}
                sx={{ fontWeight: 700, fontSize: '0.7rem', height: 22 }}
              />
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title="Previous (Alt + ↑)">
              <span>
                <IconButton size="small" disabled={!hasPrevious} onClick={onNavigatePrevious}>
                  <ArrowBack fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Next (Alt + ↓)">
              <span>
                <IconButton size="small" disabled={!hasNext} onClick={onNavigateNext}>
                  <ArrowForward fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Open Full Page">
              <IconButton size="small" onClick={() => { onClose(); navigate(fullPageUrl); }}>
                <OpenInNew fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={onClose}>
              <Close fontSize="small" />
            </IconButton>
          </Box>
        </Box>

        <Typography variant="h6" fontWeight={800} sx={{ lineHeight: 1.25 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" fontWeight={600} sx={{ mt: 0.25 }}>
            {subtitle}
          </Typography>
        )}

        {/* Quick Actions Bar */}
        <Stack direction="row" spacing={1} sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
          {mobile && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<Phone />}
              href={`tel:${mobile}`}
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              Call
            </Button>
          )}
          {mobile && (
            <Button
              size="small"
              variant="outlined"
              color="success"
              startIcon={<WhatsApp />}
              href={`https://wa.me/${mobile.replace(/\D/g, '')}`}
              target="_blank"
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              WhatsApp
            </Button>
          )}
          {(entityType === 'lead' || entityType === 'deal') && (
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              startIcon={<ReceiptLong />}
              onClick={handleQuickCreateQuote}
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              {entity?.latestQuoteId ? 'Revise Quote' : 'Create Quote'}
            </Button>
          )}
          {entityType === 'lead' && entity?.status !== 'Convert to Deal' && entity?.status !== 'Converted' && onConvertLead && (
            <Button
              size="small"
              variant="contained"
              color="success"
              startIcon={<Transform />}
              onClick={() => { onClose(); onConvertLead(actualLead || entity); }}
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              Convert to Deal
            </Button>
          )}
          {((entityType === 'deal' && actualDeal?.status === 'Won') ||
            (entityType === 'quote' && actualQuote?.status === 'Accepted')) && (
            <Button
              size="small"
              variant="contained"
              color="primary"
              startIcon={<ReceiptLong />}
              onClick={handleGenerateInvoice}
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700 }}
            >
              Generate Invoice
            </Button>
          )}
        </Stack>
      </Box>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onChange={(_, v) => setActiveTab(v)}
        variant="fullWidth"
        sx={{ borderBottom: '1px solid', borderColor: 'divider', minHeight: 42 }}
      >
        <Tab label="Summary" sx={{ textTransform: 'none', fontWeight: 700, minHeight: 42 }} />
        <Tab label={`Activity & Notes (${timeline.length + notes.length})`} sx={{ textTransform: 'none', fontWeight: 700, minHeight: 42 }} />
        <Tab label={`Follow-Ups (${followUps.length})`} sx={{ textTransform: 'none', fontWeight: 700, minHeight: 42 }} />
      </Tabs>

      {/* Body Content */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5 }}>
        {loadingDetails && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={28} />
          </Box>
        )}

        {!loadingDetails && activeTab === 0 && (
          <Stack spacing={2.5}>
            {/* Key Value / Score Card */}
            {entityType === 'lead' && (
              <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.12), display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>LEAD FIT SCORE</Typography>
                  <Typography variant="h5" fontWeight={800} color="primary.main">
                    {actualLead?.leadScore ?? 50} / 100 ({actualLead?.leadGrade || 'Warm'})
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>AGE</Typography>
                  <Typography variant="body1" fontWeight={800}>
                    {actualLead?.leadAgeDays ?? 0} days
                  </Typography>
                </Box>
              </Box>
            )}

            {entityType === 'deal' && (
              <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha(theme.palette.success.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.success.main, 0.18), display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>DEAL VALUE</Typography>
                  <Typography variant="h5" fontWeight={800} color="success.main">
                    ₹{Number(actualDeal?.dealValue || 0).toLocaleString('en-IN')}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>WIN PROBABILITY</Typography>
                  <Typography variant="h6" fontWeight={800}>
                    {actualDeal?.winProbability ?? 10}%
                  </Typography>
                </Box>
              </Box>
            )}

            {entityType === 'quote' && (
              <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha(theme.palette.secondary.main, 0.05), border: '1px solid', borderColor: alpha(theme.palette.secondary.main, 0.18), display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>GRAND TOTAL</Typography>
                  <Typography variant="h5" fontWeight={800} color="secondary.main">
                    ₹{Number(actualQuote?.grandTotal || 0).toLocaleString('en-IN')}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>REVISION</Typography>
                  <Typography variant="h6" fontWeight={800}>
                    Rev {actualQuote?.revisionNumber || 1}
                  </Typography>
                </Box>
              </Box>
            )}

            {/* Contact & Ownership Details */}
            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, p: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ textTransform: 'uppercase', display: 'block', mb: 1.5 }}>
                Contact & Account Info
              </Typography>
              <Stack spacing={1.25}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Mobile</Typography>
                  <Typography variant="body2" fontWeight={700}>{mobile || '—'}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Email</Typography>
                  <Typography variant="body2" fontWeight={700}>{email || '—'}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="body2" color="text.secondary">Assigned Owner</Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {actualLead?.assignedEmployeeName || actualDeal?.dealOwnerName || actualQuote?.createdByName || 'Unassigned'}
                  </Typography>
                </Box>
                {actualLead?.source && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Source</Typography>
                    <Typography variant="body2" fontWeight={700}>{actualLead.source}</Typography>
                  </Box>
                )}
                {(actualLead?.city || actualLead?.state) && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">Location</Typography>
                    <Typography variant="body2" fontWeight={700}>{[actualLead.city, actualLead.state].filter(Boolean).join(', ')}</Typography>
                  </Box>
                )}
              </Stack>
            </Box>

            {/* Requirement / Remarks */}
            {(actualLead?.requirement || actualLead?.remarks || actualDeal?.remarks) && (
              <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, p: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={800} sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
                  Requirement & Remarks
                </Typography>
                <Typography variant="body2" color="text.primary" sx={{ whiteSpace: 'pre-wrap' }}>
                  {actualLead?.requirement || actualDeal?.remarks}
                </Typography>
                {actualLead?.remarks && actualLead?.requirement && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                    {actualLead.remarks}
                  </Typography>
                )}
              </Box>
            )}
          </Stack>
        )}

        {!loadingDetails && activeTab === 1 && (
          <Stack spacing={2.5}>
            {/* In-Drawer Quick Activity Logger */}
            {entityType === 'lead' && (
              <Box component="form" onSubmit={handleQuickLogActivity} sx={{ p: 2, borderRadius: 1.5, border: '1px solid', borderColor: 'divider', bgcolor: '#f8fafc' }}>
                <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 1.25 }}>
                  Quick Log Activity / Note
                </Typography>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1}>
                    <FormControl size="small" sx={{ minWidth: 130 }}>
                      <Select value={activityType} onChange={(e) => setActivityType(e.target.value)}>
                        <MenuItem value="Note">Internal Note</MenuItem>
                        <MenuItem value="Call">Schedule Call</MenuItem>
                        <MenuItem value="WhatsApp">WhatsApp</MenuItem>
                        <MenuItem value="Meeting">Meeting</MenuItem>
                        <MenuItem value="Email">Email</MenuItem>
                      </Select>
                    </FormControl>
                    {activityType !== 'Note' && (
                      <TextField
                        size="small"
                        type="datetime-local"
                        fullWidth
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                      />
                    )}
                  </Stack>
                  <TextField
                    size="small"
                    fullWidth
                    multiline
                    rows={2}
                    placeholder={activityType === 'Note' ? 'Add a quick note...' : 'Follow-up agenda or discussion notes...'}
                    value={activityText}
                    onChange={(e) => setActivityText(e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="small"
                    disabled={savingActivity}
                    startIcon={savingActivity ? <CircularProgress size={14} color="inherit" /> : <Send />}
                    sx={{ alignSelf: 'flex-end', textTransform: 'none', fontWeight: 700 }}
                  >
                    {activityType === 'Note' ? 'Save Note' : 'Schedule Follow-Up'}
                  </Button>
                </Stack>
              </Box>
            )}

            {/* Notes List */}
            {notes.length > 0 && (
              <Box>
                <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
                  Notes
                </Typography>
                <Stack spacing={1}>
                  {notes.map((n) => (
                    <Box key={n.id} sx={{ p: 1.5, borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: '#fffbeb' }}>
                      <Typography variant="body2">{n.note}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {n.createdByName || 'Team'} • {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
            )}

            {/* Timeline */}
            <Box>
              <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}>
                Activity History
              </Typography>
              {timeline.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No history recorded yet.</Typography>
              ) : (
                <Stack spacing={1.25}>
                  {timeline.map((t, idx) => (
                    <Box key={t.id || idx} sx={{ p: 1.25, borderLeft: '3px solid', borderColor: 'primary.main', bgcolor: '#f8fafc', borderRadius: '0 6px 6px 0' }}>
                      <Typography variant="body2" fontWeight={600}>
                        {t.description || t.remarks || t.stageName || t.actionType}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t.createdByName || t.changedByName || 'System'} • {t.createdAt || t.changedAt ? new Date(t.createdAt || t.changedAt).toLocaleString() : ''}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        )}

        {!loadingDetails && activeTab === 2 && (
          <Stack spacing={1.5}>
            {followUps.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Event sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">No follow-ups scheduled yet.</Typography>
              </Box>
            ) : (
              followUps.map((f) => (
                <Box key={f.id} sx={{ p: 1.75, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                    <Chip size="small" label={f.followUpType || 'Call'} color="primary" variant="outlined" sx={{ fontWeight: 700, fontSize: '0.7rem' }} />
                    <Chip
                      size="small"
                      label={f.outcomeStatus ? `Outcome: ${f.outcomeStatus}` : 'Pending'}
                      color={f.outcomeStatus ? 'success' : 'warning'}
                      sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                    />
                  </Box>
                  <Typography variant="body2" fontWeight={600}>{f.remarks}</Typography>
                  {f.outcomeRemarks && (
                    <Typography variant="caption" color="success.main" sx={{ display: 'block', mt: 0.5, fontWeight: 600 }}>
                      Result: {f.outcomeRemarks}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                    Scheduled: {f.followUpDate ? new Date(f.followUpDate).toLocaleString() : '—'} • By {f.createdByName || 'Rep'}
                  </Typography>
                </Box>
              ))
            )}
          </Stack>
        )}
      </Box>

      {/* Footer */}
      <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#f8fafc' }}>
        <Typography variant="caption" color="text.secondary">
          Tip: Use <strong>Alt + ↑ / ↓</strong> to cycle records
        </Typography>
        <Button size="small" variant="contained" onClick={() => { onClose(); navigate(fullPageUrl); }} endIcon={<OpenInNew />} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Open Full Page
        </Button>
      </Box>
    </Drawer>
  );
}

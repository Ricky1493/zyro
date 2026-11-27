import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Typography, Button, Grid, Card, CircularProgress,
  alpha, useTheme, Tabs, Tab, IconButton, Divider, Menu, MenuItem,
  ListItemIcon, ListItemText, TextField, Dialog, DialogTitle,
  DialogContent, DialogActions, Tooltip, Chip, LinearProgress,
  Snackbar, Alert, FormControl, InputLabel, Select,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import {
  ArrowBack, AddComment, Person, Phone, Email, LocationOn,
  Business, InboxOutlined, Phone as PhoneIcon, Groups, Place, Alarm, Circle,
  AssignmentInd, EventNote, Edit, WhatsApp, MoreVert, Delete, Description,
  NoteAdd, History, FileUpload, Close, Download, Visibility,
  PictureAsPdf, InsertDriveFile, Image as ImageIcon, Article,
  StickyNote2, DeleteOutlined, CheckCircle, Transform,
  Receipt, OpenInNew, ContentCopy, Add
} from '@mui/icons-material';
import { fetchLeadDetails, clearLeadDetails, addLeadNote, deleteLeadNote, uploadLeadDocument, deleteLeadDocument } from '../../redux/slices/crmSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import { crmService } from '../../services/crmServices';
import FollowUpModal from './FollowUpModal';
import LeadModal from './LeadModal';
import ConvertLeadModal from './deals/ConvertLeadModal';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { getFullAssetUrl } from '../../services/api';
import { useAppTheme } from '../../contexts/ThemeContext';

// ─── Config ─────────────────────────────────────────────────────────────────
import DocumentChecklistPanel from '../../components/crm/DocumentChecklistPanel';

const STATUS_CONFIG = {
  'New':            { color: '#2563eb', bg: '#eff6ff' },
  'Contacted':      { color: '#0891b2', bg: '#ecfeff' },
  'Interested':     { color: '#7c3aed', bg: '#f5f3ff' },
  'Follow-Up':      { color: '#d97706', bg: '#fffbeb' },
  'Quotation Sent': { color: '#4f46e5', bg: '#eef2ff' },
  'Convert to Deal': { color: '#059669', bg: '#ecfdf5' },
  'Converted':      { color: '#059669', bg: '#ecfdf5' },
  'Won':            { color: '#059669', bg: '#ecfdf5' },
  'Lost':           { color: '#dc2626', bg: '#fef2f2' },
  'Closed':         { color: '#6b7280', bg: '#f9fafb' },
};

const QUOTE_STATUS_CONFIG = {
  'Draft':           { color: 'default', label: 'Draft' },
  'PendingApproval': { color: 'warning', label: 'Pending Approval' },
  'Approved':        { color: 'primary', label: 'Approved' },
  'Sent':            { color: 'info', label: 'Sent to Client' },
  'Accepted':        { color: 'success', label: 'Accepted (Won)' },
  'Rejected':        { color: 'error', label: 'Rejected' },
  'Expired':         { color: 'warning', label: 'Expired' }
};

const TYPE_CONFIG = {
  'Call':     { color: '#059669', bg: '#ecfdf5', Icon: PhoneIcon },
  'Meeting':  { color: '#2563eb', bg: '#eff6ff', Icon: Groups },
  'Visit':    { color: '#d97706', bg: '#fffbeb', Icon: Place },
  'Reminder': { color: '#7c3aed', bg: '#f5f3ff', Icon: Alarm },
};

const PRIORITY_COLORS = {
  'Low': '#6b7280',
  'Medium': '#3b82f6',
  'High': '#f59e0b',
  'Urgent': '#ef4444'
};

// ─── Small Components ────────────────────────────────────────────────────────
function StatusChip({ status }) {
  const cfg = STATUS_CONFIG[status] || { color: '#6b7280', bg: '#f9fafb' };
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center',
      px: 1.5, py: 0.5, borderRadius: 999,
      bgcolor: cfg.bg, border: `1.5px solid ${alpha(cfg.color, 0.35)}`,
    }}>
      <Box sx={{ width: 7, height: 7, borderRadius: '4px', bgcolor: cfg.color, mr: 0.8 }} />
      <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: cfg.color, letterSpacing: 0.4 }}>
        {status}
      </Typography>
    </Box>
  );
}

function PriorityChip({ priority }) {
  const color = PRIORITY_COLORS[priority] || '#6b7280';
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center',
      px: 1.5, py: 0.5, borderRadius: 999,
      bgcolor: alpha(color, 0.1), border: `1px solid ${alpha(color, 0.3)}`,
    }}>
      <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: color, letterSpacing: 0.4 }}>
        Priority: {priority || 'Medium'}
      </Typography>
    </Box>
  );
}

function FollowUpTimeline({ followUps, theme, onLogOutcome }) {
  if (!followUps || followUps.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <InboxOutlined sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
        <Typography variant="body2" color="text.secondary">No follow-ups recorded yet.</Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ position: 'relative' }}>
      {followUps.length > 1 && (
        <Box sx={{ position: 'absolute', left: 19, top: 38, bottom: 24, width: 2, bgcolor: alpha(theme.palette.divider, 1.5), borderRadius: 1, zIndex: 0 }} />
      )}
      {followUps.map((f) => {
        const cfg = TYPE_CONFIG[f.followUpType] || { color: '#6b7280', bg: '#f9fafb', Icon: Circle };
        const { Icon } = cfg;
        const hasOutcome = f.outcomeStatus && f.outcomeStatus !== 'Pending';

        return (
          <Box key={f.id} sx={{ display: 'flex', gap: 2, mb: 2.5, position: 'relative', zIndex: 1 }}>
            <Box sx={{ width: 40, height: 40, borderRadius: '4px', flexShrink: 0, bgcolor: cfg.bg, border: `2px solid ${cfg.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon sx={{ fontSize: 18, color: cfg.color }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Card sx={{ p: 2, borderRadius: '12px', border: `1px solid ${alpha(cfg.color, 0.18)}`, background: alpha(cfg.color, 0.04), boxShadow: 'none' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ display: 'inline-flex', px: 1.25, py: 0.3, borderRadius: 999, bgcolor: cfg.bg, border: `1px solid ${alpha(cfg.color, 0.3)}` }}>
                      <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: cfg.color }}>{f.followUpType}</Typography>
                    </Box>
                    {hasOutcome ? (
                      <Chip
                        label={`Outcome: ${f.outcomeStatus}`}
                        size="small"
                        color={['Connected', 'Interested', 'Completed', 'Won'].includes(f.outcomeStatus) ? 'success' : ['Not Reachable', 'Lost', 'Wrong Number'].includes(f.outcomeStatus) ? 'error' : 'info'}
                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800 }}
                      />
                    ) : (
                      <Chip
                        label="Outcome: Pending"
                        size="small"
                        color="warning"
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                      />
                    )}
                  </Box>
                  <Typography variant="caption" color="text.secondary">{dayjs(f.followUpDate).format('MMM D, YYYY h:mm A')}</Typography>
                </Box>

                <Typography variant="body2" sx={{ color: 'text.primary', mb: 1, fontWeight: 500 }}>{f.remarks}</Typography>

                {/* Outcome Remarks Display */}
                {hasOutcome && f.outcomeRemarks && (
                  <Box sx={{ mb: 1, p: 1.25, borderRadius: 1.5, bgcolor: alpha(theme.palette.success.main, 0.06), border: `1px solid ${alpha(theme.palette.success.main, 0.2)}` }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.25 }}>
                      <Typography variant="caption" sx={{ fontWeight: 800, color: 'success.dark' }}>
                        Logged Outcome & Notes:
                      </Typography>
                      {f.completedAt && (
                        <Typography variant="caption" color="text.secondary">
                          {dayjs(f.completedAt).format('MMM D, YYYY h:mm A')}
                        </Typography>
                      )}
                    </Box>
                    <Typography variant="body2" sx={{ color: 'text.primary', fontStyle: 'italic', fontSize: '0.85rem' }}>
                      "{f.outcomeRemarks}"
                    </Typography>
                  </Box>
                )}

                {f.nextFollowUpDate && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.75, px: 1.25, py: 0.5, borderRadius: 1.5, bgcolor: alpha(cfg.color, 0.08) }}>
                    <EventNote sx={{ fontSize: 13, color: cfg.color }} />
                    <Typography variant="caption" sx={{ color: cfg.color, fontWeight: 600 }}>Next: {dayjs(f.nextFollowUpDate).format('MMM D, YYYY h:mm A')}</Typography>
                  </Box>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
                  <Typography variant="caption" color="text.secondary">By: {f.createdByName || 'Sales Rep'}</Typography>
                  {onLogOutcome && (
                    <Button
                      size="small"
                      variant={hasOutcome ? "outlined" : "contained"}
                      color={hasOutcome ? "inherit" : "primary"}
                      onClick={() => onLogOutcome(f)}
                      sx={{ fontSize: '0.72rem', py: 0.2, px: 1.5, borderRadius: 999, textTransform: 'none' }}
                    >
                      {hasOutcome ? 'Update Outcome' : 'Log Outcome'}
                    </Button>
                  )}
                </Box>
              </Card>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function LeadTimeline({ timeline, theme }) {
  if (!timeline || timeline.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <InboxOutlined sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
        <Typography variant="body2" color="text.secondary">No timeline events yet.</Typography>
      </Box>
    );
  }
  const getTimelineColor = (actionType = '') => {
    const t = actionType.toLowerCase();
    if (t.includes('creat')) return '#059669';
    if (t.includes('update') || t.includes('edit')) return '#2563eb';
    if (t.includes('assign')) return '#7c3aed';
    if (t.includes('follow')) return '#d97706';
    if (t.includes('status')) return '#4f46e5';
    return '#6b7280';
  };
  return (
    <Box sx={{ position: 'relative' }}>
      {timeline.length > 1 && (
        <Box sx={{ position: 'absolute', left: 19, top: 38, bottom: 24, width: 2, bgcolor: alpha(theme.palette.divider, 1.5), borderRadius: 1, zIndex: 0 }} />
      )}
      {timeline.map((t) => {
        const c = getTimelineColor(t.actionType);
        return (
          <Box key={t.id} sx={{ display: 'flex', gap: 2, mb: 2.5, position: 'relative', zIndex: 1 }}>
            <Box sx={{ width: 40, height: 40, borderRadius: '4px', flexShrink: 0, bgcolor: alpha(c, 0.1), border: `2px solid ${c}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Circle sx={{ fontSize: 10, color: c }} />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Card sx={{ p: 2, borderRadius: 1.5, border: `1px solid ${alpha(c, 0.15)}` }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.75 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: c, fontSize: '0.8rem' }}>{t.actionType}</Typography>
                  <Typography variant="caption" color="text.secondary">{dayjs(t.createdAt).format('MMM D, YYYY h:mm A')}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">{t.description}</Typography>
                <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.75 }}>By: {t.createdByName || 'System'}</Typography>
              </Card>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} id={`lead-tabpanel-${index}`} aria-labelledby={`lead-tab-${index}`} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

// ─── File Icon Helper ───────────────────────────────────────────────────────
function getFileIcon(fileType) {
  const t = (fileType || '').toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(t)) return ImageIcon;
  if (t === 'pdf') return PictureAsPdf;
  if (['doc', 'docx', 'txt'].includes(t)) return Article;
  if (['xls', 'xlsx', 'csv'].includes(t)) return InsertDriveFile;
  return InsertDriveFile;
}

function getFileColor(fileType) {
  const t = (fileType || '').toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(t)) return '#059669';
  if (t === 'pdf') return '#dc2626';
  if (['doc', 'docx'].includes(t)) return '#2563eb';
  if (['xls', 'xlsx'].includes(t)) return '#16a34a';
  return '#6b7280';
}

function formatFileSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isPreviewable(fileType) {
  const t = (fileType || '').toLowerCase();
  return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'].includes(t);
}

// ─── Document Preview Modal ──────────────────────────────────────────────────
function DocumentPreviewModal({ open, onClose, document: doc }) {
  const theme = useTheme();
  if (!doc) return null;

  const absoluteUrl = getFullAssetUrl(doc.fileUrl);
  const fileType = (doc.fileType || '').toLowerCase();
  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(fileType);
  const isPdf = fileType === 'pdf';
  const isOffice = ['doc', 'docx', 'xls', 'xlsx'].includes(fileType);
  const isText = fileType === 'txt';

  const renderPreview = () => {
    if (isImage) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300, p: 2 }}>
          <img
            src={absoluteUrl}
            alt={doc.fileName}
            style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 8 }}
          />
        </Box>
      );
    }
    if (isPdf) {
      return (
        <Box sx={{ height: '70vh' }}>
          <iframe
            src={absoluteUrl}
            title={doc.fileName}
            width="100%"
            height="100%"
            style={{ border: 'none', borderRadius: 8 }}
          />
        </Box>
      );
    }
    if (isOffice) {
      const googleDocsUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(absoluteUrl)}&embedded=true`;
      return (
        <Box sx={{ height: '70vh' }}>
          <iframe
            src={googleDocsUrl}
            title={doc.fileName}
            width="100%"
            height="100%"
            style={{ border: 'none', borderRadius: 8 }}
          />
        </Box>
      );
    }
    if (isText) {
      return (
        <Box sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.03), borderRadius: 1, minHeight: 200 }}>
          <Typography variant="body2" sx={{ fontFamily: 'monospace', whiteSpace: 'pre-wrap', color: 'text.primary' }}>
            Preview not available inline. Please download the file.
          </Typography>
        </Box>
      );
    }
    // Unsupported
    const FileIconComp = getFileIcon(fileType);
    const fileColor = getFileColor(fileType);
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <FileIconComp sx={{ fontSize: 72, color: fileColor, mb: 2 }} />
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Preview Not Available</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          This file type cannot be previewed in the browser.
        </Typography>
        <Button variant="contained" startIcon={<Download />} href={absoluteUrl} target="_blank" rel="noopener noreferrer" sx={{ borderRadius: 999 }}>
          Download to View
        </Button>
      </Box>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          overflow: 'hidden',
          boxShadow: '0 24px 64px rgba(0,0,0,0.18)'
        }
      }}
    >
      <DialogTitle sx={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: `1px solid ${theme.palette.divider}`,
        pb: 2, pt: 2.5, px: 3
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          {React.createElement(getFileIcon(fileType), {
            sx: { color: getFileColor(fileType), fontSize: 24, flexShrink: 0 }
          })}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doc.fileName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatFileSize(doc.fileSize)} {doc.uploadedByName && `• Uploaded by ${doc.uploadedByName}`}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ flexShrink: 0, ml: 1 }}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'hidden' }}>
        {renderPreview()}
      </DialogContent>

      <DialogActions sx={{ borderTop: `1px solid ${theme.palette.divider}`, px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 999 }}>Close</Button>
        <Button
          variant="contained"
          startIcon={<Download />}
          href={absoluteUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ borderRadius: 999 }}
        >
          Download
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function LeadDetailsPage() {
  const theme = useTheme();
  const { chartSeries } = useAppTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { leadDetails, leadDetailsLoading, noteLoading, docLoading, noteError, docError } = useSelector(s => s.crm);
  const { items: employees = [] } = useSelector(s => s.employees || { items: [] });

  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [convertModalOpen, setConvertModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignEmployeeId, setAssignEmployeeId] = useState('');
  const [assigningLead, setAssigningLead] = useState(false);
  const [deleteLeadDialogOpen, setDeleteLeadDialogOpen] = useState(false);
  const [deletingLead, setDeletingLead] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [anchorEl, setAnchorEl] = useState(null);

  // Notes & Conversation state
  const [noteText, setNoteText] = useState('');
  const [composeKind, setComposeKind] = useState('note');
  const [showAllTalk, setShowAllTalk] = useState(false);

  // Documents state
  const fileInputRef = useRef(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, type: null, id: null, label: '' });

  // Follow-up Outcome Dialog State
  const [outcomeDialogOpen, setOutcomeDialogOpen] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState(null);
  const [outcomeForm, setOutcomeForm] = useState({
    outcomeStatus: 'Connected',
    outcomeRemarks: '',
    leadStatus: 'Interested',
    scheduleNext: false,
    nextFollowUpDate: '',
    nextRemarks: ''
  });
  const [savingOutcome, setSavingOutcome] = useState(false);

  // Snackbar
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });

  // Quotations state
  const [quotations, setQuotations] = useState([]);
  const [quotationsLoading, setQuotationsLoading] = useState(false);

  // Relational Lead Products state
  const [leadProducts, setLeadProducts] = useState([]);
  const [leadProductsLoading, setLeadProductsLoading] = useState(false);

  const loadLeadProducts = () => {
    const compId = user?.companyId || user?.company_id || 1;
    if (!compId || !id) return;
    setLeadProductsLoading(true);
    crmService.getLeadProducts(compId, id)
      .then(res => setLeadProducts(res.data?.data || res.data || []))
      .catch(() => setLeadProducts([]))
      .finally(() => setLeadProductsLoading(false));
  };

  const loadQuotations = () => {
    const compId = user?.companyId || user?.company_id || 1;
    if (!compId || !id) return;
    setQuotationsLoading(true);
    crmService.getQuotations(compId, { leadId: id })
      .then(res => {
        const data = res.data?.data || res.data || {};
        const items = Array.isArray(data) ? data : (data?.items || []);
        // Deduplicate by ID and sort latest first
        const uniqueMap = new Map();
        items.forEach(q => { if (q && q.id) uniqueMap.set(q.id, q); });
        const uniqueItems = Array.from(uniqueMap.values()).sort((a, b) => (b.id || 0) - (a.id || 0));
        setQuotations(uniqueItems);
      })
      .catch(err => {
        console.error('Failed to load lead quotations', err);
      })
      .finally(() => {
        setQuotationsLoading(false);
      });
  };

  useEffect(() => {
    loadQuotations();
    loadLeadProducts();
  }, [user?.companyId, id]);

  const copyPublicQuoteLink = (token) => {
    const url = `${window.location.origin}/quote/${token}`;
    navigator.clipboard.writeText(url);
    setSnack({ open: true, message: 'Public Proposal link copied to clipboard! 📋', severity: 'success' });
  };

  useEffect(() => {
    if (user?.companyId && id) {
      dispatch(fetchLeadDetails({ companyId: user.companyId, id }));
      dispatch(fetchEmployees({ companyId: user.companyId, params: { page: 1, pageSize: 100 } }));
    }
    return () => dispatch(clearLeadDetails());
  }, [dispatch, user, id]);

  const handleAssignLead = async () => {
    setAssigningLead(true);
    try {
      await crmService.assignLead(user.companyId, id, assignEmployeeId || 0);
      toast.success('Lead assigned successfully! 👤');
      showSnack('Lead assigned successfully! 👤', 'success');
      setAssignModalOpen(false);
      dispatch(fetchLeadDetails({ companyId: user.companyId, id }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign lead');
      showSnack(err.response?.data?.message || 'Failed to assign lead', 'error');
    } finally {
      setAssigningLead(false);
    }
  };

  const handleDeleteLeadConfirm = async () => {
    setDeletingLead(true);
    try {
      await crmService.deleteLead(user.companyId, id);
      toast.success('Lead deleted successfully');
      setDeleteLeadDialogOpen(false);
      navigate('/ca/crm/leads');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete lead');
      showSnack(err.response?.data?.message || 'Failed to delete lead', 'error');
    } finally {
      setDeletingLead(false);
    }
  };

  const handleFollowUpSuccess = () => {
    dispatch(fetchLeadDetails({ companyId: user.companyId, id }));
  };

  const getInitials = (name = '') => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const showSnack = (message, severity = 'success') => setSnack({ open: true, message, severity });

  const handleOpenOutcome = (followUp) => {
    setSelectedFollowUp(followUp);
    setOutcomeForm({
      outcomeStatus: followUp.outcomeStatus && followUp.outcomeStatus !== 'Pending' ? followUp.outcomeStatus : 'Connected',
      outcomeRemarks: followUp.outcomeRemarks || '',
      leadStatus: leadDetails?.lead?.status || 'Interested',
      scheduleNext: false,
      nextFollowUpDate: '',
      nextRemarks: ''
    });
    setOutcomeDialogOpen(true);
  };

  const handleSaveOutcome = async () => {
    if (!outcomeForm.outcomeRemarks.trim()) {
      showSnack('Please enter outcome remarks / notes', 'error');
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
      await crmService.updateFollowUpOutcome(user.companyId, selectedFollowUp.id, payload);
      showSnack('Follow-up outcome logged successfully! 🎯');
      setOutcomeDialogOpen(false);
      dispatch(fetchLeadDetails({ companyId: user.companyId, id }));
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        (err.response?.data?.errors ? Object.values(err.response.data.errors).flat().join(', ') : null) ||
        err.response?.data?.title ||
        'Failed to record outcome';
      showSnack(errorMsg, 'error');
    } finally {
      setSavingOutcome(false);
    }
  };

  // ── Note Actions ────────────────────────────────────────────────────────────
  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    const result = await dispatch(addLeadNote({ companyId: user.companyId, leadId: id, note: noteText.trim() }));
    if (!result.error) {
      setNoteText('');
      showSnack('Note added successfully');
    } else {
      showSnack(noteError || 'Failed to add note', 'error');
    }
  };

  const handleDeleteNote = async (noteId) => {
    const result = await dispatch(deleteLeadNote({ companyId: user.companyId, leadId: id, noteId }));
    if (!result.error) showSnack('Note deleted');
    else showSnack('Failed to delete note', 'error');
    setDeleteConfirm({ open: false, type: null, id: null, label: '' });
  };

  // ── Document Actions ────────────────────────────────────────────────────────
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      showSnack('File size exceeds 10 MB limit', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    const result = await dispatch(uploadLeadDocument({ companyId: user.companyId, leadId: id, formData }));
    if (!result.error) showSnack('Document uploaded successfully');
    else showSnack(docError || 'Failed to upload document', 'error');

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteDocument = async (docId) => {
    const result = await dispatch(deleteLeadDocument({ companyId: user.companyId, leadId: id, docId }));
    if (!result.error) showSnack('Document deleted');
    else showSnack('Failed to delete document', 'error');
    setDeleteConfirm({ open: false, type: null, id: null, label: '' });
  };

  const confirmDelete = (type, itemId, label) => {
    setDeleteConfirm({ open: true, type, id: itemId, label });
  };

  const handleConfirmDelete = () => {
    if (deleteConfirm.type === 'note') handleDeleteNote(deleteConfirm.id);
    else if (deleteConfirm.type === 'doc') handleDeleteDocument(deleteConfirm.id);
  };

  if (leadDetailsLoading || !leadDetails) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh', flexDirection: 'column', gap: 2 }}>
        <CircularProgress size={48} thickness={4} />
        <Typography variant="body2" color="text.secondary">Loading lead profile…</Typography>
      </Box>
    );
  }

  const { lead, followUps = [], timeline = [], notes = [], documents = [] } = leadDetails;
  const stagePalette = chartSeries?.length ? chartSeries : ['#dc2b3f', '#e8772e', '#f0a63a', '#1ca878', '#059669'];
  const stageCfg = STATUS_CONFIG[lead.status] || { color: theme.palette.primary.main, bg: alpha(theme.palette.primary.main, 0.1) };
  const isLostOrClosed = lead.status === 'Lost' || lead.status === 'Closed';
  const isConverted = lead.status === 'Convert to Deal' || lead.status === 'Converted' || lead.status === 'Won';

  // 5-Step Stage Journey mapping
  const journeySteps = [
    { key: 'new', label: 'New', sub: lead.createdAt ? dayjs(lead.createdAt).format('MMM D') : 'Captured', color: stagePalette[0] },
    { key: 'contacted', label: 'Contacted', sub: followUps.length > 0 ? `${followUps.length} touch${followUps.length > 1 ? 'es' : ''}` : 'First reply', color: stagePalette[1] || '#e8772e' },
    { key: 'interested', label: 'Interested', sub: 'Qualified fit', color: stagePalette[2] || '#f0a63a' },
    { key: 'followup', label: 'Proposal / Follow-Up', sub: quotations.length > 0 ? `${quotations.length} quote${quotations.length > 1 ? 's' : ''}` : 'Quoting', color: stagePalette[3] || '#1ca878' },
    { key: 'converted', label: 'Converted', sub: isConverted ? 'Deal opened' : 'Target', color: '#059669' },
  ];
  const statusToStepIdx = {
    'New': 0,
    'Contacted': 1,
    'Interested': 2,
    'Follow-Up': 3,
    'Quotation Sent': 3,
    'Convert to Deal': 4,
    'Converted': 4,
    'Won': 4,
    'Lost': 2,
    'Closed': 2,
  };
  const currentStepIdx = statusToStepIdx[lead.status] ?? 0;

  return (
    <Box sx={{ width: '100%', maxWidth: '100%', p: { xs: 1.5, sm: 2.5, md: 3 }, boxSizing: 'border-box' }}>
      {/* ── Basalt Hero Header (.basalt-hero-detail.ld-head) ── */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'flex-end' },
          gap: 2.5,
          mb: 3,
        }}
      >
        <Box>
          <Button
            startIcon={<ArrowBack fontSize="small" />}
            onClick={() => navigate('/ca/crm/leads')}
            size="small"
            sx={{ mb: 1.5, px: 1, color: 'text.secondary', fontWeight: 600, '&:hover': { bgcolor: 'action.hover' } }}
          >
            Back to Leads
          </Button>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25 }}>
            <Box
              sx={{
                width: { xs: 56, sm: 68 },
                height: { xs: 56, sm: 68 },
                borderRadius: '16px',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: alpha(stageCfg.color, 0.14),
                color: stageCfg.color,
                border: `2px solid ${alpha(stageCfg.color, 0.25)}`,
                boxShadow: `0 0 0 3px ${theme.palette.background.default}`,
              }}
            >
              <Typography variant="h5" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
                {getInitials(lead.companyName || lead.leadName)}
              </Typography>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: 'text.primary', lineHeight: 1.15 }}>
                {lead.leadName}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4, fontWeight: 500 }}>
                {[lead.companyName, lead.designation, lead.industry].filter(Boolean).join(' • ') || 'Individual Lead'}
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                <StatusChip status={lead.status} />
                <PriorityChip priority={lead.priority} />
                {lead.source && (
                  <Chip
                    label={lead.source}
                    size="small"
                    variant="outlined"
                    sx={{ height: 24, fontSize: '0.72rem', fontWeight: 600, borderRadius: '8px' }}
                  />
                )}
              </Box>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {lead.mobile && (
            <Button variant="outlined" size="small" startIcon={<PhoneIcon />} onClick={() => window.open(`tel:${lead.mobile}`)} sx={{ borderRadius: '10px' }}>
              Call
            </Button>
          )}
          {lead.mobile && (
            <Button variant="outlined" size="small" startIcon={<WhatsApp sx={{ color: '#25D366' }} />} onClick={() => window.open(`https://wa.me/${lead.mobile}`)} sx={{ borderRadius: '10px' }}>
              WhatsApp
            </Button>
          )}
          {lead.email && (
            <Button variant="outlined" size="small" startIcon={<Email />} onClick={() => window.open(`mailto:${lead.email}`)} sx={{ borderRadius: '10px' }}>
              Email
            </Button>
          )}
          <Button variant="outlined" size="small" startIcon={<Edit />} onClick={() => setEditModalOpen(true)} sx={{ borderRadius: '10px' }}>
            Edit
          </Button>
          <Button variant="contained" size="small" startIcon={<AddComment />} onClick={() => setFollowUpModalOpen(true)} sx={{ borderRadius: '10px', fontWeight: 700 }}>
            Follow-up
          </Button>
          {!isConverted && (
            <Button
              variant="contained"
              color="success"
              size="small"
              startIcon={<Transform />}
              onClick={() => setConvertModalOpen(true)}
              sx={{ borderRadius: '10px', fontWeight: 700 }}
            >
              Convert to Deal
            </Button>
          )}
          <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '10px' }}>
            <MoreVert fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* ── Basalt 5-Step Stage Journey Track (.ld-journey) ── */}
      <Card
        sx={{
          mb: 3,
          px: { xs: 2, sm: 4 },
          py: 2.5,
          borderRadius: '16px',
          border: `1px solid ${theme.palette.divider}`,
          bgcolor: 'background.paper',
          boxShadow: 'none',
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: `repeat(${journeySteps.length}, minmax(0, 1fr))` },
            gap: { xs: 1.5, sm: 0 },
            position: 'relative',
          }}
        >
          {journeySteps.map((step, idx) => {
            const isDone = !isLostOrClosed && (idx < currentStepIdx || (idx === 4 && isConverted));
            const isNow = !isLostOrClosed && idx === currentStepIdx && !(idx === 4 && isConverted);
            const nextStepColor = journeySteps[idx + 1]?.color || step.color;
            return (
              <Box
                key={step.key}
                sx={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: { xs: 'row', sm: 'column' },
                  alignItems: 'center',
                  gap: { xs: 1.5, sm: 0.75 },
                  textAlign: { xs: 'left', sm: 'center' },
                  px: { sm: 1 },
                  '&:not(:last-child)::after': {
                    content: { xs: 'none', sm: '""' },
                    position: 'absolute',
                    top: '18px',
                    left: 'calc(50% + 22px)',
                    right: 'calc(-50% + 22px)',
                    height: '4px',
                    borderRadius: '4px',
                    background: isDone
                      ? `linear-gradient(90deg, ${step.color}, ${nextStepColor})`
                      : theme.palette.divider,
                  },
                }}
              >
                <Box
                  sx={{
                    width: isNow ? 38 : 34,
                    height: isNow ? 38 : 34,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    zIndex: 1,
                    flexShrink: 0,
                    bgcolor: isDone ? step.color : isNow ? alpha(step.color, 0.16) : 'background.paper',
                    color: isDone ? '#fff' : isNow ? step.color : 'text.disabled',
                    border: isDone ? 'none' : `2px solid ${isNow ? step.color : theme.palette.divider}`,
                    boxShadow: isNow ? `0 0 0 5px ${alpha(step.color, 0.14)}` : 'none',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {isDone ? <CheckCircle sx={{ fontSize: 18 }} /> : idx + 1}
                </Box>
                <Box>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: isNow || isDone ? 700 : 500,
                      color: isNow || isDone ? 'text.primary' : 'text.secondary',
                      lineHeight: 1.25,
                    }}
                  >
                    {step.label}
                  </Typography>
                  <Typography variant="caption" className="basalt-mono" sx={{ color: isNow ? step.color : 'text.secondary', fontWeight: isNow ? 700 : 400 }}>
                    {isNow ? `${lead.status} • Current` : step.sub}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
        {isLostOrClosed && (
          <Box sx={{ mt: 2, pt: 1.5, borderTop: `1px dashed ${theme.palette.divider}`, display: 'flex', alignItems: 'center', gap: 1 }}>
            <StatusChip status={lead.status} />
            <Typography variant="caption" color="text.secondary">
              This lead is currently marked as {lead.status}. You can reopen it by logging a new follow-up or editing the lead.
            </Typography>
          </Box>
        )}
      </Card>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)} PaperProps={{ sx: { minWidth: 200, borderRadius: 1, boxShadow: '0 8px 32px rgba(0,0,0,0.1)' } }}>
        <MenuItem onClick={() => { setAnchorEl(null); setEditModalOpen(true); }}>
          <ListItemIcon><Edit fontSize="small" /></ListItemIcon><ListItemText>Edit Lead</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setAnchorEl(null); setAssignEmployeeId(lead.assignedEmployeeId || ''); setAssignModalOpen(true); }}>
          <ListItemIcon><AssignmentInd fontSize="small" /></ListItemIcon><ListItemText>Assign</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { setAnchorEl(null); setDeleteLeadDialogOpen(true); }} sx={{ color: 'error.main' }}>
          <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon><ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>

      {/* ── Tabs ── */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="Overview" />
          <Tab label="Activities" />
          <Tab label="Follow-ups" />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                Notes
                {notes.length > 0 && (
                  <Chip label={notes.length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                )}
              </Box>
            }
          />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                Documents
                {documents.length > 0 && (
                  <Chip label={documents.length} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                )}
              </Box>
            }
          />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                Quotations
                {quotations.length > 0 && (
                  <Chip label={quotations.length} color="primary" size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                )}
              </Box>
            }
          />
          <Tab
            label={
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                Products
                {leadProducts.length > 0 && (
                  <Chip label={leadProducts.length} color="primary" size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }} />
                )}
              </Box>
            }
          />
        </Tabs>
      </Box>

      {/* ── Tab 0: Basalt Bento Overview ── */}
      <TabPanel value={tabValue} index={0}>
        {(() => {
          const pendingFollowUp = followUps.find((f) => !f.outcomeStatus || f.outcomeStatus === 'Pending') || followUps[0];
          const fitScore =
            (lead.priority === 'Urgent' || lead.priority === 'High' ? 40 : lead.priority === 'Medium' ? 25 : 15) +
            (lead.requirement ? 20 : 0) +
            (lead.companyName ? 15 : 0) +
            (lead.email || lead.mobile ? 15 : 0) +
            (followUps.length > 0 || quotations.length > 0 ? 10 : 0);
          const fitLabel = fitScore >= 75 ? 'Strong fit' : fitScore >= 50 ? 'Fair fit' : 'Early stage';
          const fitColor = fitScore >= 75 ? '#1ca878' : fitScore >= 50 ? '#f0a63a' : theme.palette.text.secondary;

          // Unified conversation feed (notes + followUps + timeline)
          const talkFeed = [
            ...notes.map((n) => ({
              id: `note-${n.id}`,
              rawId: n.id,
              kind: 'note',
              title: 'Team Note',
              body: n.note,
              actor: n.createdByName || 'Team',
              date: n.createdAt,
              deletable: true,
            })),
            ...followUps.map((f) => ({
              id: `fu-${f.id}`,
              kind: (f.followUpType || 'call').toLowerCase(),
              title: `${f.followUpType || 'Follow-up'}${f.outcomeStatus && f.outcomeStatus !== 'Pending' ? ` • ${f.outcomeStatus}` : ' (Scheduled)'}`,
              body: f.outcomeRemarks || f.remarks || 'Follow-up scheduled',
              actor: f.createdByName || lead.assignedEmployeeName || 'Sales',
              date: f.followUpDate || f.createdAt,
            })),
          ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

          const visibleTalk = showAllTalk ? talkFeed : talkFeed.slice(0, 4);

          const handleQuickCompose = async (e) => {
            e.preventDefault();
            if (!noteText.trim()) return;
            const prefix = composeKind === 'call' ? '[Call Log] ' : composeKind === 'email' ? '[Email Log] ' : '';
            const result = await dispatch(addLeadNote({ companyId: user.companyId, leadId: id, note: `${prefix}${noteText.trim()}` }));
            if (!result.error) {
              setNoteText('');
              showSnack(`${composeKind === 'note' ? 'Note' : composeKind === 'call' ? 'Call log' : 'Email log'} added to conversation`);
            } else {
              showSnack(noteError || 'Failed to add entry', 'error');
            }
          };

          return (
            <Grid container spacing={2.5}>
              {/* Row 1 Left: What they asked (.ld-ask) */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card
                  sx={{
                    p: 3,
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '16px',
                    border: `1px solid ${theme.palette.divider}`,
                    bgcolor: 'background.paper',
                    boxShadow: 'none',
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.4 }}>What they asked</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Captured product requirement and commercial context from the initial inquiry.
                  </Typography>

                  <Box
                    sx={{
                      position: 'relative',
                      mt: 2.5,
                      p: '1.15rem 1.35rem 1.15rem 1.65rem',
                      borderRadius: '14px',
                      bgcolor: alpha(stagePalette[0] || theme.palette.primary.main, 0.06),
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        top: 14,
                        bottom: 14,
                        left: 10,
                        width: 3,
                        borderRadius: 3,
                        bgcolor: stagePalette[0] || theme.palette.primary.main,
                      },
                    }}
                  >
                    <Typography variant="body1" sx={{ fontWeight: 600, lineHeight: 1.6, color: 'text.primary' }}>
                      {lead.requirement || 'No specific requirement text captured yet.'}
                    </Typography>
                    {lead.remarks && (
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {lead.remarks}
                      </Typography>
                    )}
                    {(() => {
                      let items = leadProducts.length > 0
                        ? leadProducts.map(lp => ({
                            productId: lp.productId,
                            productName: lp.itemName,
                            sku: lp.sku,
                            sellingPrice: lp.targetPrice,
                            imageUrl: lp.imageUrl
                          }))
                        : [];
                      if (items.length === 0) {
                        try {
                          if (lead.productInterests && lead.productInterests.trim().startsWith('[')) {
                            const parsed = JSON.parse(lead.productInterests);
                            if (Array.isArray(parsed)) items = parsed;
                          }
                        } catch { /* ignore */ }
                      }
                      if (items.length === 0 && lead.requirement) {
                        items = lead.requirement
                          .split(',')
                          .map(s => s.trim())
                          .filter(Boolean)
                          .map(name => ({ productName: name }));
                      }
                      if (items.length === 0) return null;
                      return (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
                          {items.map((p, idx) => (
                            <Chip
                              key={`${p.productId || p.productName}-${idx}`}
                              size="small"
                              onClick={() => setTabValue(6)}
                              label={`${p.productName}${p.sku ? ` (${p.sku})` : ''}${p.sellingPrice ? ` • ₹${Number(p.sellingPrice).toLocaleString('en-IN')}` : ''}`}
                              sx={{ fontWeight: 600, borderRadius: '8px', bgcolor: 'background.paper', border: `1px solid ${theme.palette.divider}`, cursor: 'pointer' }}
                            />
                          ))}
                        </Box>
                      );
                    })()}
                  </Box>

                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', mt: 'auto', pt: 2.5 }}>
                    {lead.source && (
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.6,
                          px: 1.25,
                          py: 0.35,
                          borderRadius: '8px',
                          bgcolor: alpha(stagePalette[2] || theme.palette.warning.main, 0.14),
                          color: 'text.primary',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                        }}
                      >
                        {lead.source}
                      </Box>
                    )}
                    {lead.mobile && (
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, fontSize: '0.85rem' }}>
                        <PhoneIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography
                          component="a"
                          href={`tel:${lead.mobile}`}
                          variant="body2"
                          className="basalt-mono"
                          sx={{ fontWeight: 600, color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                        >
                          {lead.mobile}
                        </Typography>
                      </Box>
                    )}
                    {lead.email && (
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, fontSize: '0.85rem' }}>
                        <Email sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography
                          component="a"
                          href={`mailto:${lead.email}`}
                          variant="body2"
                          sx={{ fontWeight: 600, color: 'primary.main', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                        >
                          {lead.email}
                        </Typography>
                      </Box>
                    )}
                    {(lead.address || lead.city) && (
                      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6 }}>
                        <LocationOn sx={{ fontSize: 16, color: 'text.secondary' }} />
                        <Typography variant="body2" color="text.secondary">
                          {[lead.address, lead.city, lead.state].filter(Boolean).join(', ')}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Card>
              </Grid>

              {/* Row 1 Right: Next step (.ld-next) */}
              <Grid size={{ xs: 12, lg: 4 }}>
                <Card
                  sx={{
                    p: 3,
                    pl: 3.5,
                    height: '100%',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: '16px',
                    border: `1px solid ${alpha(stageCfg.color, 0.28)}`,
                    bgcolor: alpha(stageCfg.color, 0.06),
                    boxShadow: 'none',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      top: 16,
                      bottom: 16,
                      left: 10,
                      width: 3,
                      borderRadius: 3,
                      bgcolor: stageCfg.color,
                    },
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.4 }}>Next step</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {lead.nextFollowUpDate ? 'Planned action to move this lead forward.' : 'No follow-up is currently on the calendar.'}
                  </Typography>

                  {lead.nextFollowUpDate ? (
                    <Box
                      sx={{
                        mt: 2,
                        p: 1.75,
                        borderRadius: '12px',
                        border: `1px solid ${alpha(stageCfg.color, 0.22)}`,
                        bgcolor: 'background.paper',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: '10px',
                              display: 'grid',
                              placeItems: 'center',
                              bgcolor: alpha(stageCfg.color, 0.14),
                              color: stageCfg.color,
                            }}
                          >
                            <EventNote fontSize="small" />
                          </Box>
                          <Box>
                            <Typography variant="body2" fontWeight={700}>
                              {pendingFollowUp?.followUpType || 'Follow-up'}
                            </Typography>
                            <Typography variant="caption" className="basalt-mono" color="text.secondary">
                              {dayjs(lead.nextFollowUpDate).format('MMM D, YYYY • h:mm A')}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                      {pendingFollowUp?.remarks && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                          "{pendingFollowUp.remarks}"
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                        {pendingFollowUp && (!pendingFollowUp.outcomeStatus || pendingFollowUp.outcomeStatus === 'Pending') && (
                          <Button size="small" variant="contained" onClick={() => handleOpenOutcome(pendingFollowUp)} sx={{ borderRadius: '8px' }}>
                            Log Outcome
                          </Button>
                        )}
                        <Button size="small" variant="outlined" onClick={() => setFollowUpModalOpen(true)} sx={{ borderRadius: '8px' }}>
                          Reschedule
                        </Button>
                      </Box>
                    </Box>
                  ) : (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Schedule a call, meeting, or visit so this lead stays on track.
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ mt: 'auto', pt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button variant="outlined" size="small" startIcon={<AddComment />} onClick={() => setFollowUpModalOpen(true)} sx={{ borderRadius: '9px' }}>
                      Schedule Follow-up
                    </Button>
                    {!isConverted && (
                      <Button variant="contained" color="success" size="small" startIcon={<Transform />} onClick={() => setConvertModalOpen(true)} sx={{ borderRadius: '9px' }}>
                        Convert to Deal
                      </Button>
                    )}
                  </Box>
                </Card>
              </Grid>

              {/* Row 2 Left: Fit & Qualification (.ld-fit) */}
              <Grid size={{ xs: 12, md: 6, lg: 4 }}>
                <Card sx={{ p: 3, height: '100%', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.4 }}>Fit</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Qualification signals and readiness score.
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                    <Box
                      sx={{
                        width: 58,
                        height: 58,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: `4px solid ${fitColor}`,
                        bgcolor: alpha(fitColor, 0.1),
                        flexShrink: 0,
                      }}
                    >
                      <Typography variant="subtitle1" className="basalt-mono" sx={{ fontWeight: 800, color: fitColor }}>
                        {fitScore}
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: fitColor }}>
                        {fitLabel}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Priority: {lead.priority || 'Medium'} • {followUps.length} follow-up{followUps.length === 1 ? '' : 's'}
                      </Typography>
                    </Box>
                  </Box>
                  <Box component="ul" sx={{ m: 0, pl: 2.2, display: 'flex', flexDirection: 'column', gap: 0.75, color: 'text.secondary', fontSize: '0.84rem' }}>
                    <li>{lead.companyName ? `Account identified: ${lead.companyName}` : 'No company name recorded yet'}</li>
                    <li>{lead.requirement ? 'Product requirement captured' : 'Requirement needs clarification'}</li>
                    <li>{lead.assignedEmployeeName ? `Owned by ${lead.assignedEmployeeName}` : 'Unassigned — needs owner'}</li>
                    <li>{quotations.length > 0 ? `${quotations.length} commercial quote${quotations.length > 1 ? 's' : ''} issued` : 'No quotation issued yet'}</li>
                  </Box>
                </Card>
              </Grid>

              {/* Row 2 Center: Quotations & Proposals */}
              <Grid size={{ xs: 12, md: 6, lg: 4 }}>
                <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Quotations</Typography>
                    {quotations.length > 0 && (
                      <Chip label={`${quotations.length} Proposals`} size="small" color="primary" sx={{ fontWeight: 700, height: 22, fontSize: '0.72rem' }} />
                    )}
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Commercial proposals linked to this lead.
                  </Typography>

                  {quotations.length > 0 ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, flex: 1 }}>
                      {quotations.slice(0, 3).map((q) => (
                        <Box
                          key={q.id}
                          sx={{
                            p: 1.4,
                            borderRadius: '12px',
                            border: `1px solid ${theme.palette.divider}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            '&:hover': { bgcolor: 'action.hover' },
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              variant="body2"
                              fontWeight={700}
                              color="primary.main"
                              sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                              onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                            >
                              {q.quoteNumber} {q.revisionNumber ? `(Rev ${q.revisionNumber})` : ''}
                            </Typography>
                            <Typography variant="caption" className="basalt-mono" color="text.secondary">
                              ₹{Number(q.grandTotal || 0).toLocaleString('en-IN')} • {q.status || 'Draft'}
                            </Typography>
                          </Box>
                          <IconButton size="small" onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}>
                            <OpenInNew fontSize="small" />
                          </IconButton>
                        </Box>
                      ))}
                      <Button fullWidth variant="outlined" size="small" onClick={() => setTabValue(5)} sx={{ mt: 'auto', borderRadius: '9px' }}>
                        View All ({quotations.length}) Quotations
                      </Button>
                    </Box>
                  ) : (
                    <Box sx={{ mt: 'auto' }}>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        No commercial quotation issued yet.
                      </Typography>
                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        startIcon={<Add />}
                        onClick={() => navigate(`/ca/crm/quotes/new?leadId=${lead.id}&leadName=${encodeURIComponent(lead.leadName || '')}&companyName=${encodeURIComponent(lead.companyName || '')}&dealId=${lead.dealId || ''}`)}
                        sx={{ borderRadius: '9px' }}
                      >
                        Create Quotation
                      </Button>
                    </Box>
                  )}
                </Card>
              </Grid>

              {/* Row 2 Right: Details & Owner (.ld-details) */}
              <Grid size={{ xs: 12, lg: 4 }}>
                <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>Details</Typography>
                      <Typography variant="body2" color="text.secondary">Contact &amp; account facts</Typography>
                    </Box>
                    <Button size="small" variant="outlined" startIcon={<Edit />} onClick={() => setEditModalOpen(true)} sx={{ borderRadius: '9px' }}>
                      Edit
                    </Button>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '110px 1fr', rowGap: 1.1, columnGap: 1.5, fontSize: '0.85rem' }}>
                    <Typography variant="caption" color="text.secondary">Company</Typography>
                    <Typography variant="body2" fontWeight={600}>{lead.companyName || '—'}</Typography>

                    <Typography variant="caption" color="text.secondary">Designation</Typography>
                    <Typography variant="body2" fontWeight={600}>{lead.designation || '—'}</Typography>

                    <Typography variant="caption" color="text.secondary">Industry</Typography>
                    <Typography variant="body2" fontWeight={600}>{lead.industry || '—'}</Typography>

                    <Typography variant="caption" color="text.secondary">Alt. Mobile</Typography>
                    <Typography variant="body2" className="basalt-mono" fontWeight={600}>{lead.alternateMobile || '—'}</Typography>

                    <Typography variant="caption" color="text.secondary">Created</Typography>
                    <Typography variant="body2" className="basalt-mono" fontWeight={600}>
                      {lead.createdAt ? dayjs(lead.createdAt).format('DD MMM YYYY') : '—'}
                    </Typography>
                  </Box>
                  <Box sx={{ mt: 'auto', pt: 2, borderTop: `1px solid ${theme.palette.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary" display="block">Owner</Typography>
                      <Typography variant="body2" fontWeight={700}>{lead.assignedEmployeeName || 'Unassigned'}</Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<AssignmentInd />}
                      onClick={() => { setAssignEmployeeId(lead.assignedEmployeeId || ''); setAssignModalOpen(true); }}
                      sx={{ borderRadius: '9px' }}
                    >
                      Assign
                    </Button>
                  </Box>
                </Card>
              </Grid>

              {/* Row 3 Left: Conversation (.ld-talk) */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card sx={{ p: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>Conversation</Typography>
                      <Typography variant="body2" color="text.secondary">Calls, follow-ups and notes, newest first.</Typography>
                    </Box>
                    {talkFeed.length > 4 && (
                      <Button size="small" onClick={() => setShowAllTalk((v) => !v)}>
                        {showAllTalk ? 'Show fewer' : `Show all (${talkFeed.length})`}
                      </Button>
                    )}
                  </Box>

                  <Box component="form" onSubmit={handleQuickCompose} sx={{ mb: 2.5 }}>
                    <Box sx={{ display: 'inline-flex', p: 0.4, borderRadius: '10px', border: `1px solid ${theme.palette.divider}`, mb: 1.25, gap: 0.4 }}>
                      {[
                        { key: 'note', label: 'Note' },
                        { key: 'call', label: 'Call' },
                        { key: 'email', label: 'Email' },
                      ].map((k) => (
                        <Button
                          key={k.key}
                          size="small"
                          onClick={() => setComposeKind(k.key)}
                          variant={composeKind === k.key ? 'contained' : 'text'}
                          sx={{ minWidth: 64, py: 0.3, borderRadius: '8px', fontSize: '0.78rem', fontWeight: 700 }}
                        >
                          {k.label}
                        </Button>
                      ))}
                    </Box>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      size="small"
                      placeholder={composeKind === 'call' ? 'What was said on the call?' : composeKind === 'email' ? 'What did the email say?' : 'Add a note for the team…'}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      disabled={noteLoading}
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
                      <Button
                        type="submit"
                        variant="outlined"
                        size="small"
                        startIcon={noteLoading ? <CircularProgress size={14} /> : <Add />}
                        disabled={!noteText.trim() || noteLoading}
                        sx={{ borderRadius: '9px' }}
                      >
                        Add to conversation
                      </Button>
                    </Box>
                  </Box>

                  <Divider sx={{ mb: 2 }} />

                  {visibleTalk.length === 0 ? (
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                      No notes or follow-ups logged yet.
                    </Typography>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                      {visibleTalk.map((item) => (
                        <Box
                          key={item.id}
                          sx={{
                            p: 1.75,
                            borderRadius: '12px',
                            border: `1px solid ${theme.palette.divider}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.4 }}>
                              <Typography variant="body2" fontWeight={700}>{item.title}</Typography>
                              <Typography variant="caption" color="text.secondary">• {item.actor}</Typography>
                              <Typography variant="caption" className="basalt-mono" color="text.secondary">
                                {item.date ? dayjs(item.date).format('MMM D, h:mm A') : ''}
                              </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                              {item.body}
                            </Typography>
                          </Box>
                          {item.deletable && (
                            <Tooltip title="Delete note">
                              <IconButton size="small" onClick={() => confirmDelete('note', item.rawId, 'this note')}>
                                <DeleteOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      ))}
                    </Box>
                  )}
                </Card>
              </Grid>

              {/* Row 3 Right: Documents Quick Panel */}
              <Grid size={{ xs: 12, lg: 4 }}>
                <Card sx={{ p: 3, height: '100%', display: 'flex', flexDirection: 'column', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, bgcolor: 'background.paper', boxShadow: 'none' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Documents</Typography>
                    <Chip label={documents.length} size="small" sx={{ fontWeight: 700, height: 22 }} />
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Files and KYC checklist attached to this lead.
                  </Typography>
                  {documents.length > 0 ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                      {documents.slice(0, 3).map((doc) => (
                        <Box
                          key={doc.id}
                          sx={{
                            p: 1.2,
                            borderRadius: '10px',
                            border: `1px solid ${theme.palette.divider}`,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 1,
                          }}
                        >
                          <Typography variant="body2" fontWeight={600} noWrap>
                            {doc.fileName || doc.documentName || 'Document'}
                          </Typography>
                          <IconButton size="small" onClick={() => setPreviewDoc(doc)}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      No documents uploaded yet.
                    </Typography>
                  )}
                  <Button fullWidth variant="outlined" size="small" onClick={() => setTabValue(4)} sx={{ mt: 'auto', borderRadius: '9px' }}>
                    Manage Documents
                  </Button>
                </Card>
              </Grid>
            </Grid>
          );
        })()}
      </TabPanel>

      {/* ── Tab 1: Activities ── */}
      <TabPanel value={tabValue} index={1}>
        <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <LeadTimeline timeline={timeline} theme={theme} />
        </Card>
      </TabPanel>

{/* ── Tab 2: Follow-ups ── */}
      <TabPanel value={tabValue} index={2}>
        <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Follow-up History</Typography>
            <Button variant="contained" size="small" startIcon={<AddComment />} onClick={() => setFollowUpModalOpen(true)} sx={{ borderRadius: 999 }}>Add Follow-up</Button>
          </Box>
          <FollowUpTimeline followUps={followUps} theme={theme} onLogOutcome={handleOpenOutcome} />
        </Card>
      </TabPanel>

{/* ── Tab 3: Notes (Dynamic) ── */}
      <TabPanel value={tabValue} index={3}>
        <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          {/* Add Note Section */}
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <StickyNote2 sx={{ color: 'warning.main' }} /> Notes
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={3}
              placeholder="Write a note about this lead… (e.g. discussed pricing, requested sample, follow up pending)"
              variant="outlined"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              disabled={noteLoading}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.5, gap: 1 }}>
              {noteText.trim() && (
                <Button variant="outlined" onClick={() => setNoteText('')} sx={{ borderRadius: 999 }} disabled={noteLoading}>
                  Clear
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={noteLoading ? <CircularProgress size={16} color="inherit" /> : <NoteAdd />}
                onClick={handleAddNote}
                disabled={!noteText.trim() || noteLoading}
                sx={{ borderRadius: 999 }}
              >
                {noteLoading ? 'Adding…' : 'Add Note'}
              </Button>
            </Box>
          </Box>

          <Divider sx={{ mb: 3 }} />

          {/* Notes List */}
          {notes.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 5 }}>
              <StickyNote2 sx={{ fontSize: 48, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="body2" color="text.secondary">No notes added yet. Add your first note above.</Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {notes.map((note) => (
                <Card
                  key={note.id}
                  variant="outlined"
                  sx={{
                    p: 2.5, borderRadius: 1,
                    border: `1px solid ${alpha(theme.palette.warning.main, 0.2)}`,
                    bgcolor: alpha(theme.palette.warning.main, 0.03),
                    transition: 'box-shadow 0.2s ease',
                    '&:hover': { boxShadow: `0 4px 16px ${alpha(theme.palette.warning.main, 0.12)}` }
                  }}
                >
                  <Typography variant="body2" sx={{ color: 'text.primary', lineHeight: 1.7, mb: 1.5, whiteSpace: 'pre-wrap' }}>
                    {note.note}
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{
                        width: 24, height: 24, borderRadius: '4px',
                        bgcolor: alpha(theme.palette.primary.main, 0.12),
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <Person sx={{ fontSize: 13, color: 'primary.main' }} />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {note.createdByName || 'Unknown'}
                      </Typography>
                      <Typography variant="caption" color="text.disabled">•</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {dayjs(note.createdAt).format('MMM D, YYYY [at] h:mm A')}
                      </Typography>
                    </Box>
                    <Tooltip title="Delete note">
                      <IconButton
                        size="small"
                        onClick={() => confirmDelete('note', note.id, 'this note')}
                        sx={{
                          color: 'text.disabled',
                          '&:hover': { color: 'error.main', bgcolor: alpha(theme.palette.error.main, 0.08) }
                        }}
                      >
                        <DeleteOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Card>
              ))}
            </Box>
          )}
        </Card>
      </TabPanel>

{/* ── Tab 4: Documents (Dynamic) ── */}
      <TabPanel value={tabValue} index={4}>
        <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <DocumentChecklistPanel
            companyId={user?.companyId || 1}
            entityType="Lead"
            entityId={id}
            customerId={lead?.convertedAccountId}
          />
        </Card>
      </TabPanel>

      {/* ── Tab 5: Quotations & Proposals ── */}
      <TabPanel value={tabValue} index={5}>
        <Card sx={{ width: '100%', p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Receipt sx={{ color: theme.palette.primary.main, fontSize: 28 }} />
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Commercial Quotations & CPQ Proposals</Typography>
                <Typography variant="caption" color="text.secondary">
                  {quotations.length} total quotation{quotations.length === 1 ? '' : 's'} linked to this lead and converted opportunity
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              size="small"
              startIcon={<Add />}
              onClick={() => navigate(`/ca/crm/quotes/new?leadId=${lead.id}&leadName=${encodeURIComponent(lead.leadName || '')}&companyName=${encodeURIComponent(lead.companyName || '')}&dealId=${lead.dealId || ''}`)}
              sx={{ borderRadius: 999, fontWeight: 700 }}
            >
              Create Quotation
            </Button>
          </Box>

          {quotationsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress size={32} />
            </Box>
          ) : quotations.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Receipt sx={{ fontSize: 56, color: 'text.disabled', mb: 2 }} />
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>No Quotations Generated Yet</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Generate configure-price-quote proposals with tiered discounts, taxes, and customer terms.
              </Typography>
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => navigate(`/ca/crm/quotes/new?leadId=${lead.id}&leadName=${encodeURIComponent(lead.leadName || '')}&companyName=${encodeURIComponent(lead.companyName || '')}&dealId=${lead.dealId || ''}`)}
                sx={{ borderRadius: 999 }}
              >
                Create First Quotation
              </Button>
            </Box>
          ) : (
            <TableContainer sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}` }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800 }}>Quote #</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Opportunity / Deal</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Amount</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Validity</TableCell>
                    <TableCell sx={{ fontWeight: 800 }}>Created Date</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 800 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {quotations.map(q => {
                    const st = QUOTE_STATUS_CONFIG[q.status] || { color: 'default', label: q.status || 'Draft' };
                    return (
                      <TableRow key={q.id} hover>
                        <TableCell>
                          <Typography
                            variant="body2"
                            fontWeight={800}
                            color="primary.main"
                            sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                            onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                          >
                            {q.quoteNumber}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Rev {q.revisionNumber || 1}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>
                            {q.dealName || `Deal #${q.dealId}`}
                          </Typography>
                          {q.dealCode && (
                            <Typography variant="caption" color="text.secondary">
                              {q.dealCode}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={800}>
                            ₹{Number(q.grandTotal || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                          </Typography>
                          {Number(q.discountAmount || 0) > 0 && (
                            <Typography variant="caption" color="error.main" display="block">
                              -₹{Number(q.discountAmount).toLocaleString('en-IN')} disc
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={st.label}
                            color={st.color}
                            size="small"
                            sx={{ fontWeight: 700, fontSize: '0.72rem' }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {q.validUntil ? dayjs(q.validUntil).format('DD MMM YYYY') : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {q.createdAt ? dayjs(q.createdAt).format('DD MMM YYYY') : '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5 }}>
                            {q.publicToken && (
                              <Tooltip title="Copy Public Link">
                                <IconButton size="small" onClick={() => copyPublicQuoteLink(q.publicToken)}>
                                  <ContentCopy fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                            <Tooltip title="Create Revision">
                              <IconButton
                                size="small"
                                color="secondary"
                                onClick={() => navigate(`/ca/crm/quotes/new?leadId=${lead.id}&leadName=${encodeURIComponent(lead.leadName || '')}&companyName=${encodeURIComponent(lead.companyName || '')}&dealId=${lead.dealId || ''}&quoteId=${q.id}&mode=revision`)}
                              >
                                <Add fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="View Proposal">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => navigate(`/ca/crm/quotes/${q.id}`)}
                              >
                                <Visibility fontSize="small" />
                              </IconButton>
                            </Tooltip>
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
      </TabPanel>

      {/* ── Tab 6: Products (Relational with Images) ── */}
      <TabPanel value={tabValue} index={6}>
        <Card sx={{ width: '100%', p: 3, borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Linked Catalog Products ({leadProducts.length})</Typography>
              <Typography variant="caption" color="text.secondary">
                Products selected for this inquiry — carried forward automatically to Deal &amp; Quotation Builder.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Edit />}
              onClick={() => navigate(`/ca/crm/leads/${id}/edit`)}
              sx={{ borderRadius: '9px' }}
            >
              Edit Products
            </Button>
          </Box>

          {leadProductsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
              <CircularProgress size={28} />
            </Box>
          ) : leadProducts.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="body2" color="text.secondary">No catalog products linked to this lead yet.</Typography>
            </Box>
          ) : (
            <TableContainer sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}` }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'action.hover' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Qty</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Unit Price (₹)</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Est. Total (₹)</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {leadProducts.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box
                            sx={{
                              width: 44,
                              height: 44,
                              borderRadius: '10px',
                              border: `1px solid ${theme.palette.divider}`,
                              bgcolor: 'background.default',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {p.imageUrl ? (
                              <Box
                                component="img"
                                src={getFullAssetUrl(p.imageUrl)}
                                alt={p.itemName}
                                sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 0.4 }}
                              />
                            ) : (
                              <ImageIcon sx={{ fontSize: 20, color: 'text.disabled' }} />
                            )}
                          </Box>
                          <Box>
                            <Typography variant="body2" fontWeight={700}>{p.itemName}</Typography>
                            {p.taxRate != null && (
                              <Typography variant="caption" color="text.secondary">GST {p.taxRate}%</Typography>
                            )}
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell className="basalt-mono">{p.sku || '—'}</TableCell>
                      <TableCell align="right" className="basalt-mono">{p.expectedQuantity} {p.unit || 'Nos'}</TableCell>
                      <TableCell align="right" className="basalt-mono">₹{Number(p.targetPrice || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell align="right" className="basalt-mono" sx={{ fontWeight: 700 }}>
                        ₹{(Number(p.targetPrice || 0) * Number(p.expectedQuantity || 1)).toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={async () => {
                            await crmService.deleteLeadProduct(user?.companyId || 1, id, p.id);
                            loadLeadProducts();
                          }}
                        >
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Card>
      </TabPanel>

      {/* ── Follow-up Modal ── */}
      <FollowUpModal
        open={followUpModalOpen}
        onClose={() => setFollowUpModalOpen(false)}
        leadId={id}
        currentStatus={lead?.status}
        onSuccess={handleFollowUpSuccess}
      />

      {/* ── Document Preview Modal ── */}
      <DocumentPreviewModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        document={previewDoc}
      />

      {/* ── Delete Confirm Dialog ── */}
      <Dialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, type: null, id: null, label: '' })}
        PaperProps={{ sx: { borderRadius: 4, minWidth: 340 } }}
      >
        <DialogTitle sx={{ pb: 1 }}>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete {deleteConfirm.label}? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button onClick={() => setDeleteConfirm({ open: false, type: null, id: null, label: '' })} variant="outlined" sx={{ borderRadius: 999 }}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDelete} variant="contained" color="error" sx={{ borderRadius: 999 }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Convert to Deal Modal ── */}
      <ConvertLeadModal
        open={convertModalOpen}
        onClose={() => setConvertModalOpen(false)}
        companyId={user?.companyId || 1}
        lead={lead}
        onSuccess={() => dispatch(fetchLeadDetails({ companyId: user?.companyId, id }))}
      />

      {/* ── Log Follow-up Outcome Dialog ── */}
      <Dialog open={outcomeDialogOpen} onClose={() => setOutcomeDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CheckCircle color="primary" />
            <Typography variant="h6" fontWeight={800}>Log Follow-Up Outcome</Typography>
          </Box>
          <IconButton onClick={() => setOutcomeDialogOpen(false)} size="small" disabled={savingOutcome}><Close /></IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 3 }}>
          {selectedFollowUp && (
            <Box sx={{ mb: 2.5, p: 2, bgcolor: alpha(theme.palette.primary.main, 0.05), borderRadius: 1, border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}` }}>
              <Typography variant="subtitle2" fontWeight={700}>
                {selectedFollowUp.followUpType} with {lead?.leadName} {lead?.companyName ? `(${lead.companyName})` : ''}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Scheduled for: {dayjs(selectedFollowUp.followUpDate).format('MMM D, YYYY h:mm A')}
              </Typography>
              {selectedFollowUp.remarks && (
                <Typography variant="body2" sx={{ mt: 0.5, fontStyle: 'italic', color: 'text.secondary' }}>
                  "{selectedFollowUp.remarks}"
                </Typography>
              )}
            </Box>
          )}

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2.5 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="outcome-status-label">Call / Interaction Outcome *</InputLabel>
              <Select
                labelId="outcome-status-label"
                value={outcomeForm.outcomeStatus}
                label="Call / Interaction Outcome *"
                onChange={(e) => setOutcomeForm({ ...outcomeForm, outcomeStatus: e.target.value })}
              >
                <MenuItem value="Connected">Connected & Discussed</MenuItem>
                <MenuItem value="Interested">High Interest / Requested Quote</MenuItem>
                <MenuItem value="Busy">Busy / Requested Call Back</MenuItem>
                <MenuItem value="Not Reachable">Not Reachable / Switched Off</MenuItem>
                <MenuItem value="Not Interested">Not Interested</MenuItem>
                <MenuItem value="Wrong Number">Wrong Number</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="outcome-lead-stage-label">Update Lead Stage</InputLabel>
              <Select
                labelId="outcome-lead-stage-label"
                value={outcomeForm.leadStatus}
                label="Update Lead Stage"
                onChange={(e) => setOutcomeForm({ ...outcomeForm, leadStatus: e.target.value })}
              >
                <MenuItem value="Contacted">Contacted</MenuItem>
                <MenuItem value="Interested">Interested</MenuItem>
                <MenuItem value="Follow-Up">Follow-Up</MenuItem>
                <MenuItem value="Quotation Sent">Quotation Sent</MenuItem>
                <MenuItem value="Convert to Deal">Convert to Deal (Deal Won 🎉)</MenuItem>
                <MenuItem value="Lost">Lost</MenuItem>
                <MenuItem value="Closed">Closed</MenuItem>
              </Select>
            </FormControl>

            <Box sx={{ gridColumn: { xs: 'span 1', sm: 'span 2' } }}>
              <TextField
                fullWidth
                size="small"
                multiline
                rows={3}
                required
                label="Outcome Discussion Notes *"
                placeholder="What did the client say? What was agreed upon?"
                value={outcomeForm.outcomeRemarks}
                onChange={(e) => setOutcomeForm({ ...outcomeForm, outcomeRemarks: e.target.value })}
              />
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, px: 3, gap: 1 }}>
          <Button onClick={() => setOutcomeDialogOpen(false)} disabled={savingOutcome} variant="outlined" sx={{ borderRadius: 1 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSaveOutcome}
            disabled={savingOutcome || !outcomeForm.outcomeRemarks.trim()}
            startIcon={savingOutcome ? <CircularProgress size={16} color="inherit" /> : <CheckCircle />}
            sx={{ borderRadius: 1, px: 3, fontWeight: 700 }}
          >
            {savingOutcome ? 'Saving...' : 'Save Outcome'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Edit Lead Modal ── */}
      <LeadModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        leadData={lead}
        employees={employees}
        onSuccess={() => {
          setEditModalOpen(false);
          dispatch(fetchLeadDetails({ companyId: user?.companyId, id }));
          showSnack('Lead updated successfully!', 'success');
        }}
      />

      {/* ── Assign Lead Dialog ── */}
      <Dialog
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        PaperProps={{ sx: { borderRadius: 1, minWidth: 360 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Assign Lead to Sales Representative</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Assign <strong>{lead.leadName}</strong> ({lead.companyName || 'Lead'}) to an active sales team member.
          </Typography>
          <FormControl fullWidth size="small">
            <InputLabel>Sales Representative</InputLabel>
            <Select
              value={assignEmployeeId}
              label="Sales Representative"
              onChange={(e) => setAssignEmployeeId(e.target.value)}
            >
              <MenuItem value=""><em>Unassigned</em></MenuItem>
              {employees.map(emp => (
                <MenuItem key={emp.id} value={emp.id}>
                  {emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || `Employee #${emp.id}`}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setAssignModalOpen(false)} disabled={assigningLead} variant="outlined" sx={{ borderRadius: 1 }}>
            Cancel
          </Button>
          <Button
            onClick={handleAssignLead}
            disabled={assigningLead}
            variant="contained"
            sx={{ borderRadius: 1 }}
          >
            {assigningLead ? 'Assigning...' : 'Assign Lead'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Delete Lead Confirm Dialog ── */}
      <Dialog
        open={deleteLeadDialogOpen}
        onClose={() => setDeleteLeadDialogOpen(false)}
        PaperProps={{ sx: { borderRadius: 1, minWidth: 360 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, color: 'error.main' }}>Delete Lead Profile</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to delete lead <strong>{lead.leadName}</strong>? This will permanently remove all associated interactions, documents, and records. This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setDeleteLeadDialogOpen(false)} disabled={deletingLead} variant="outlined" sx={{ borderRadius: 1 }}>
            Cancel
          </Button>
          <Button
            onClick={handleDeleteLeadConfirm}
            disabled={deletingLead}
            variant="contained"
            color="error"
            sx={{ borderRadius: 1 }}
          >
            {deletingLead ? 'Deleting...' : 'Confirm Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Snackbar ── */}
      <Snackbar
        open={snack.open}
        autoHideDuration={3000}
        onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnack(s => ({ ...s, open: false }))}
          severity={snack.severity}
          variant="filled"
          sx={{ borderRadius: 1, boxShadow: '0 8px 32px rgba(0,0,0,0.12)' }}
        >
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

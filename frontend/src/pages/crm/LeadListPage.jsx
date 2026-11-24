import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Button, IconButton, CircularProgress, Tooltip, MenuItem, Select, FormControl, InputLabel,
  Dialog, DialogContent, DialogActions, Checkbox, Collapse, alpha, useTheme, Menu, ListItemIcon, ListItemText, Divider, Pagination
} from '@mui/material';
import {
  Add, Edit, Visibility, AssignmentInd, FileUpload, Download, GetApp,
  AddComment, KeyboardArrowDown, KeyboardArrowUp, Phone, Groups, DirectionsWalk,
  NotificationsActive, InboxOutlined, Close, MoreVert, Delete, SwapHoriz, Refresh
} from '@mui/icons-material';
import { fetchLeads, fetchDashboardMetrics } from '../../redux/slices/crmSlice';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import LeadModal from './LeadModal';
import FollowUpModal from './FollowUpModal';
import { useNavigate } from 'react-router-dom';
import { crmService } from '../../services/crmServices';
import * as XLSX from 'xlsx';
import PageHeader from '../../components/common/PageHeader';
import LeadKPIs from '../../components/crm/LeadKPIs';
import LeadFilters from '../../components/crm/LeadFilters';

const STATUS_CONFIG = {
  'New':            { color: '#2563eb', bg: '#eff6ff' },
  'Contacted':      { color: '#0891b2', bg: '#ecfeff' },
  'Interested':     { color: '#7c3aed', bg: '#f5f3ff' },
  'Follow-Up':      { color: '#d97706', bg: '#fffbeb' },
  'Quotation Sent': { color: '#4f46e5', bg: '#eef2ff' },
  'Converted':      { color: '#059669', bg: '#ecfdf5' },
  'Won':            { color: '#059669', bg: '#ecfdf5' },
  'Lost':           { color: '#dc2626', bg: '#fef2f2' },
  'Closed':         { color: '#6b7280', bg: '#f9fafb' },
};

const TYPE_CONFIG = {
  'Call':     { color: '#059669', bg: '#ecfdf5', Icon: Phone },
  'Meeting':  { color: '#2563eb', bg: '#eff6ff', Icon: Groups },
  'Visit':    { color: '#d97706', bg: '#fffbeb', Icon: DirectionsWalk },
  'Reminder': { color: '#7c3aed', bg: '#f5f3ff', Icon: NotificationsActive },
};

function StatusChip({ status }) {
  const cfg = STATUS_CONFIG[status] || { color: '#6b7280', bg: '#f9fafb' };
  return (
    <Box
      sx={{
        display: 'inline-flex', alignItems: 'center', px: 1.5, py: 0.4,
        borderRadius: '999px', bgcolor: cfg.bg, border: `1px solid ${alpha(cfg.color, 0.3)}`,
      }}
    >
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cfg.color, mr: 0.8, flexShrink: 0 }} />
      <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: cfg.color, letterSpacing: 0.3 }}>
        {status}
      </Typography>
    </Box>
  );
}

function LeadAgingChip({ ageDays, bucket }) {
  let label = `${ageDays || 0}d Fresh`;
  let color = '#059669';
  let bg = '#ecfdf5';

  if (ageDays > 30 || bucket === 'rotten') {
    label = `${ageDays}d Rotten ❄️`;
    color = '#dc2626';
    bg = '#fef2f2';
  } else if (ageDays > 15 || bucket === 'stagnant') {
    label = `${ageDays}d Stale ⚠️`;
    color = '#d97706';
    bg = '#fffbeb';
  } else if (ageDays > 7 || bucket === 'active') {
    label = `${ageDays}d Active`;
    color = '#2563eb';
    bg = '#eff6ff';
  }

  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', px: 1, py: 0.2,
      borderRadius: '999px', bgcolor: bg, border: `1px solid ${alpha(color, 0.3)}`,
      whiteSpace: 'nowrap'
    }}>
      <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, color }}>{label}</Typography>
    </Box>
  );
}

function LeadScoreChip({ score, grade }) {
  const isHot = grade === 'Hot' || (score || 0) >= 70;
  const isWarm = grade === 'Warm' || ((score || 0) >= 45 && (score || 0) < 70);
  const color = isHot ? '#dc2626' : isWarm ? '#d97706' : '#6b7280';
  const bg = isHot ? '#fef2f2' : isWarm ? '#fffbeb' : '#f3f4f6';
  const icon = isHot ? '🔥' : isWarm ? '⚡' : '❄️';

  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', px: 1, py: 0.2,
      borderRadius: '999px', bgcolor: bg, border: `1px solid ${alpha(color, 0.3)}`,
      gap: 0.5, whiteSpace: 'nowrap'
    }}>
      <Typography sx={{ fontSize: '0.7rem' }}>{icon}</Typography>
      <Typography sx={{ fontSize: '0.68rem', fontWeight: 800, color }}>{score || 50}</Typography>
    </Box>
  );
}

function FollowUpTimeline({ followUps }) {
  if (!followUps || followUps.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <InboxOutlined sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
        <Typography variant="body2" color="text.secondary">No follow-ups recorded yet.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ position: 'relative', pl: 2 }}>
      <Box sx={{ position: 'absolute', left: 23, top: 20, bottom: 20, width: 2, bgcolor: 'divider', borderRadius: 1 }} />
      {followUps.map((f, idx) => {
        const cfg = TYPE_CONFIG[f.followUpType] || { color: '#6b7280', bg: '#f9fafb', Icon: Phone };
        const { Icon } = cfg;
        return (
          <Box key={f.id} sx={{ display: 'flex', gap: 2, mb: idx < followUps.length - 1 ? 2 : 0, position: 'relative' }}>
            <Box sx={{
              width: 36, height: 36, borderRadius: '50%', bgcolor: cfg.bg,
              border: `2px solid ${cfg.color}`, display: 'flex', alignItems: 'center',
              justifyContent: 'center', flexShrink: 0, zIndex: 1,
            }}>
              <Icon sx={{ fontSize: 16, color: cfg.color }} />
            </Box>
            <Box sx={{
              flex: 1, p: 1.5, borderRadius: 2, bgcolor: alpha(cfg.color, 0.05),
              border: `1px solid ${alpha(cfg.color, 0.15)}`, transition: 'all 0.2s ease',
              '&:hover': { boxShadow: `0 2px 12px ${alpha(cfg.color, 0.15)}` }
            }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                <Box sx={{ display: 'inline-flex', alignItems: 'center', px: 1, py: 0.25, borderRadius: '999px', bgcolor: cfg.bg, border: `1px solid ${alpha(cfg.color, 0.3)}` }}>
                  <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: cfg.color }}>{f.followUpType}</Typography>
                </Box>
                <Typography variant="caption" color="text.secondary">
                  {new Date(f.followUpDate).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: 'text.primary', mb: 0.5 }}>{f.remarks}</Typography>
              {f.nextFollowUpDate && (
                <Typography variant="caption" sx={{ color: cfg.color, display: 'block', mb: 0.25 }}>
                  Next: {new Date(f.nextFollowUpDate).toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">By: {f.createdByName}</Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export default function LeadListPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { leads, totalCount, leadsLoading, metrics, metricsLoading } = useSelector(s => s.crm);
  const { items: employees } = useSelector(s => s.employees);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState(null);

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignLeadId, setAssignLeadId] = useState(null);
  const [assignLeadName, setAssignLeadName] = useState('');
  const [assignEmployeeId, setAssignEmployeeId] = useState('');

  const [selectedLeads, setSelectedLeads] = useState([]);
  const [bulkAssignDialogOpen, setBulkAssignDialogOpen] = useState(false);
  const [bulkEmployeeId, setBulkEmployeeId] = useState('');
  const [bulkStatusDialogOpen, setBulkStatusDialogOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkDeleteDialogOpen, setBulkDeleteDialogOpen] = useState(false);
  const [singleDeleteDialogOpen, setSingleDeleteDialogOpen] = useState(false);

  const [expandedRows, setExpandedRows] = useState({});
  const [leadFollowUps, setLeadFollowUps] = useState({});

  const [actionAnchorEl, setActionAnchorEl] = useState(null);
  const [actionLead, setActionLead] = useState(null);

  const loadData = () => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : (employeeFilter || 0);

      dispatch(fetchLeads({
        companyId: user.companyId,
        params: { search: searchTerm, status: statusFilter, assignedEmployeeId: actualEmployeeId, page: currentPage, pageSize, source: sourceFilter, fromDate, toDate }
      }));
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));
    }
  };

  useEffect(() => {
    if (user?.companyId) {
      const isRestricted = user.roleName !== 'Company Admin';
      const actualEmployeeId = isRestricted ? user.id : (employeeFilter || 0);
      dispatch(fetchEmployees({ companyId: user.companyId, params: { page: 1, pageSize: 100 } }));
      dispatch(fetchDashboardMetrics({ companyId: user.companyId, employeeId: actualEmployeeId }));
    }
  }, [dispatch, user]);

  useEffect(() => {
    const timer = setTimeout(() => { loadData(); }, 500);
    return () => clearTimeout(timer);
  }, [dispatch, user, searchTerm, statusFilter, employeeFilter, sourceFilter, fromDate, toDate, currentPage]);

  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const handleEdit = (lead) => { setEditData(lead); setModalOpen(true); };
  const handleView = (leadId) => { navigate(`/ca/crm/leads/${leadId}`); };

  const handleAssignSubmit = async () => {
    if (!assignLeadId) return;
    try {
      await crmService.assignLead(user.companyId, assignLeadId, assignEmployeeId || 0);
      loadData();
      setAssignDialogOpen(false);
    } catch (err) { toast.error('Failed to assign lead'); }
  };

  const handleBulkAssignSubmit = async () => {
    if (selectedLeads.length === 0 || !bulkEmployeeId) return;
    try {
      await crmService.bulkAssignLeads(user.companyId, { leadIds: selectedLeads, employeeId: parseInt(bulkEmployeeId) });
      loadData();
      setBulkAssignDialogOpen(false);
      setSelectedLeads([]);
    } catch (err) { toast.error('Failed to bulk assign leads'); }
  };

  const handleBulkStatusSubmit = async () => {
    if (selectedLeads.length === 0 || !bulkStatus) return;
    try {
      toast(`Bulk changed status of ${selectedLeads.length} leads to ${bulkStatus}`);
      loadData();
      setBulkStatusDialogOpen(false);
      setSelectedLeads([]);
    } catch (err) { toast.error('Failed to bulk change status'); }
  };

  const handleBulkDeleteSubmit = async () => {
    if (selectedLeads.length === 0) return;
    try {
      await Promise.all(selectedLeads.map(id => crmService.deleteLead(user.companyId, id)));
      toast.success(`Successfully deleted ${selectedLeads.length} leads`);
      loadData();
      setBulkDeleteDialogOpen(false);
      setSelectedLeads([]);
    } catch (err) { toast.error('Failed to bulk delete, some leads may have related data'); }
  };

  const handleSingleDelete = () => {
    if (!actionLead) return;
    setSingleDeleteDialogOpen(true);
    setActionAnchorEl(null);
  };

  const confirmSingleDelete = async () => {
    if (!actionLead) return;
    try {
      await crmService.deleteLead(user.companyId, actionLead.id);
      toast.success('Lead deleted successfully');
      loadData();
      setSingleDeleteDialogOpen(false);
      setActionLead(null);
    } catch (err) { toast.error('Failed to delete lead, it may have related data'); }
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) setSelectedLeads(leads.map(l => l.id));
    else setSelectedLeads([]);
  };

  const handleSelectOne = (e, id) => {
    if (e.target.checked) setSelectedLeads(prev => [...prev, id]);
    else setSelectedLeads(prev => prev.filter(l => l !== id));
  };

  const toggleRow = async (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
    if (!leadFollowUps[id]) {
      try {
        const res = await crmService.getLeadById(user.companyId, id);
        setLeadFollowUps(prev => ({ ...prev, [id]: res.data?.data?.followUps || [] }));
      } catch (e) { console.error('Failed to fetch followups', e); }
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await crmService.importLeads(user.companyId, formData);
      toast.success(res.message || 'Import successful');
      loadData();
      dispatch(fetchDashboardMetrics(user.companyId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to import leads');
    }
 finally {
      setUploading(false);
      event.target.value = null;
    }
  };

  const handleDownloadSample = () => {
    const sampleData = [{
      'Lead Name': 'John Doe', 'Designation': 'Manager', 'Company Name': 'Acme Corp', 'Contact Person': 'Jane Smith',
      'Mobile': '9876543210', 'Alternate Mobile': '9876543211', 'Email': 'john@acmecorp.com', 'Industry': 'Technology',
      'Website': 'www.acmecorp.com', 'Source': 'Website Enquiry', 'Address': '123 Main St',
      'City': 'New York', 'State': 'NY', 'Requirement': 'Looking for CRM software', 'Remarks': 'Urgent requirement',
      'Lead Date': '2023-10-15 14:30:00'
    }];
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sample Leads');
    XLSX.writeFile(workbook, 'Sample_Leads.xlsx');
  };

  const handleExportExcel = async () => {
    try {
      const res = await crmService.getAllLeads(user.companyId, {
        search: searchTerm, status: statusFilter,
        assignedEmployeeId: employeeFilter || 0, page: 1, pageSize: 10000
      });
      const leadsToExport = res.data?.data?.items || [];
      if (leadsToExport.length === 0) { toast('No leads to export.'); return; }
      const exportData = leadsToExport.map(lead => ({
        'Lead Code': lead.leadCode, 'Lead Name': lead.leadName, 'Designation': lead.designation, 'Company Name': lead.companyName,
        'Contact Person': lead.contactPerson, 'Mobile': lead.mobile, 'Alternate Mobile': lead.alternateMobile, 'Email': lead.email,
        'Industry': lead.industry, 'Website': lead.website, 'Source': lead.source,
        'City': lead.city, 'State': lead.state, 'Status': lead.status,
        'Assigned To': lead.assignedEmployeeName || '-',
        'Next Follow-Up': lead.nextFollowUpDate ? new Date(lead.nextFollowUpDate).toLocaleDateString() : '-',
        'Requirement': lead.requirement, 'Remarks': lead.remarks,
        'Lead Date': lead.createdAt ? new Date(lead.createdAt).toLocaleString() : ''
      }));
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
      XLSX.writeFile(workbook, 'CRM_Leads_Export.xlsx');
    } catch (err) { console.error('Export failed', err); toast.error('Failed to export leads'); }
  };

  const getInitials = (name = '') => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const dialogHeaderSx = {
    background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
    color: '#fff', px: 3, py: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: '12px 12px 0 0',
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <PageHeader 
        title="CRM Leads" 
        description="Manage your CRM leads, assignments, and follow-ups."
        actions={
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button variant="outlined" size="small" startIcon={<GetApp />} onClick={handleDownloadSample} sx={{ borderRadius: 999 }}>Sample File</Button>
            <Button variant="outlined" size="small" startIcon={<FileUpload />} onClick={() => navigate('/ca/crm/leads/import')} sx={{ borderRadius: 999 }}>
              Import Excel
            </Button>
            <Button variant="outlined" size="small" color="success" startIcon={<Download />} onClick={handleExportExcel} sx={{ borderRadius: 999 }}>Export Excel</Button>
            <Button variant="contained" size="small" startIcon={<Add />} onClick={() => navigate('/ca/crm/leads/new')} sx={{ borderRadius: 999 }}>Add Lead</Button>
          </Box>
        }
      />

      {/* KPIs */}
      <LeadKPIs metrics={metrics} loading={metricsLoading} />

      {/* Advanced Filters */}
      <LeadFilters 
        searchTerm={searchTerm} setSearchTerm={setSearchTerm}
        statusFilter={statusFilter} setStatusFilter={setStatusFilter}
        employeeFilter={employeeFilter} setEmployeeFilter={setEmployeeFilter}
        sourceFilter={sourceFilter} setSourceFilter={setSourceFilter}
        fromDate={fromDate} setFromDate={setFromDate}
        toDate={toDate} setToDate={setToDate}
        employees={employees} isSalesExec={user?.roleName === 'Sales Executive'}
        onFilterChange={handleFilterChange}
      />

      {/* Bulk Actions Toolbar */}
      {selectedLeads.length > 0 && (
        <Card sx={{ p: 2, mb: 3, bgcolor: alpha(theme.palette.primary.main, 0.05), display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle2" color="primary.main">{selectedLeads.length} lead{selectedLeads.length > 1 ? 's' : ''} selected</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="contained" color="warning" size="small" startIcon={<AssignmentInd />} onClick={() => setBulkAssignDialogOpen(true)}>Assign</Button>
            <Button variant="contained" color="info" size="small" startIcon={<SwapHoriz />} onClick={() => setBulkStatusDialogOpen(true)}>Status</Button>
            <Button variant="contained" color="error" size="small" startIcon={<Delete />} onClick={() => setBulkDeleteDialogOpen(true)}>Delete</Button>
          </Box>
        </Card>
      )}

      {/* Leads Table */}
      <Box sx={{ bgcolor: '#fff', borderRadius: '16px', border: `1px solid ${theme.palette.divider}`, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.02)' }}>
        <TableContainer>
          <Table sx={{ minWidth: 1000 }}>
            <TableHead sx={{ bgcolor: '#f8fafc' }}>
              <TableRow>
                <TableCell padding="checkbox" sx={{ borderBottom: 'none' }}>
                  <Checkbox
                    sx={{ color: 'rgba(255,255,255,0.7)', '&.Mui-checked': { color: '#fff' } }}
                    checked={leads.length > 0 && selectedLeads.length === leads.length}
                    indeterminate={selectedLeads.length > 0 && selectedLeads.length < leads.length}
                    onChange={handleSelectAll}
                  />
                </TableCell>
                <TableCell padding="checkbox" sx={{ borderBottom: 'none' }} />
                {['Lead Info', 'Company', 'Mobile & Email', 'Score & Age', 'Source', 'Assigned To', 'Status', 'Next Follow-Up', 'Created Date', 'Actions'].map(h => (
                  <TableCell key={h} align={h === 'Actions' ? 'right' : 'left'} sx={{ borderBottom: `1px solid ${theme.palette.divider}`, py: 2, whiteSpace: 'nowrap', color: '#6b7280', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {leadsLoading ? (
                <TableRow><TableCell colSpan={11} align="center" sx={{ py: 8 }}><CircularProgress /></TableCell></TableRow>
              ) : leads.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 8 }}>
                    <InboxOutlined sx={{ fontSize: 52, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="body1" color="text.secondary">No leads found.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                leads.map((lead, rowIdx) => (
                  <React.Fragment key={lead.id}>
                    <TableRow
                        hover selected={selectedLeads.includes(lead.id)}
                        sx={{
                          transition: 'all 0.2s ease', 
                          '& td': { borderBottom: `1px solid ${theme.palette.divider}`, py: 1.25 }
                        }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox checked={selectedLeads.includes(lead.id)} onChange={(e) => handleSelectOne(e, lead.id)} size="small" />
                      </TableCell>
                      <TableCell padding="checkbox">
                        <IconButton size="small" onClick={() => toggleRow(lead.id)}>
                          {expandedRows[lead.id] ? <KeyboardArrowUp fontSize="small" sx={{ color: 'primary.main' }} /> : <KeyboardArrowDown fontSize="small" />}
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box sx={{ width: 32, height: 32, borderRadius: '50%', background: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Typography sx={{ fontSize: '0.75rem', fontWeight: 800, color: theme.palette.primary.main }}>{getInitials(lead.leadName)}</Typography>
                          </Box>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{lead.leadName}</Typography>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main', fontFamily: 'monospace' }}>{lead.leadCode}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        {lead.companyName ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 28, height: 28, borderRadius: '8px', background: alpha(theme.palette.info.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, color: theme.palette.info.main }}>{getInitials(lead.companyName)}</Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 500, color: 'text.secondary' }}>{lead.companyName}</Typography>
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.disabled">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{lead.mobile}</Typography>
                        <Typography variant="caption" color="text.secondary">{lead.email || '-'}</Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                          <LeadScoreChip score={lead.leadScore} grade={lead.leadGrade} />
                          <LeadAgingChip ageDays={lead.leadAgeDays} bucket={lead.agingBucket} />
                        </Box>
                      </TableCell>
                      <TableCell><Typography variant="body2" color="text.secondary">{lead.source}</Typography></TableCell>
                      <TableCell>
                        {lead.assignedEmployeeName ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 26, height: 26, borderRadius: '50%', background: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Typography sx={{ fontSize: '0.6rem', fontWeight: 800, color: theme.palette.primary.main }}>{getInitials(lead.assignedEmployeeName)}</Typography>
                            </Box>
                            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>{lead.assignedEmployeeName}</Typography>
                          </Box>
                        ) : <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>Unassigned</Typography>}
                      </TableCell>
                      <TableCell><StatusChip status={lead.status} /></TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                          {lead.nextFollowUpDate ? new Date(lead.nextFollowUpDate).toLocaleDateString() : <span style={{ color: theme.palette.text.disabled }}>—</span>}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }}>
                          {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString() : <span style={{ color: theme.palette.text.disabled }}>—</span>}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
                          <Tooltip title="View Details">
                            <IconButton size="small" onClick={() => navigate(`/ca/crm/leads/${lead.id}`)} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                              <Visibility fontSize="small" sx={{ color: 'text.secondary' }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Edit Lead">
                            <IconButton size="small" onClick={() => navigate(`/ca/crm/leads/${lead.id}/edit`)} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                              <Edit fontSize="small" sx={{ color: 'text.secondary' }} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="More Actions">
                            <IconButton size="small" onClick={(e) => { setActionAnchorEl(e.currentTarget); setActionLead(lead); }} sx={{ border: `1px solid ${theme.palette.divider}` }}>
                              <MoreVert fontSize="small" sx={{ color: 'text.secondary' }} />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell style={{ paddingBottom: 0, paddingTop: 0 }} colSpan={11} sx={{ border: 'none' }}>
                        <Collapse in={expandedRows[lead.id]} timeout="auto" unmountOnExit>
                          <Box sx={{ mx: 2, my: 2, p: 2.5, borderRadius: 3, background: alpha(theme.palette.primary.main, 0.03), border: `1px solid ${alpha(theme.palette.primary.main, 0.12)}` }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main' }}>Follow-Up History</Typography>
                              <Button variant="contained" size="small" startIcon={<AddComment />} onClick={() => { setSelectedLeadId(lead.id); setFollowUpModalOpen(true); }}>Add Follow-Up</Button>
                            </Box>
                            <FollowUpTimeline followUps={leadFollowUps[lead.id]} />
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${theme.palette.divider}` }}>
          <Typography variant="body2" color="text.secondary">Total {totalCount} leads</Typography>
          {totalCount > 0 && (
            <Pagination
              count={Math.ceil(totalCount / pageSize) || 1}
              page={currentPage}
              onChange={(e, v) => setCurrentPage(v)}
              color="primary"
              shape="rounded"
            />
          )}
        </Box>
      </Box>
      {/* Row Actions Menu */}
      <Menu
        anchorEl={actionAnchorEl}
        open={Boolean(actionAnchorEl)}
        onClose={() => { setActionAnchorEl(null); setActionLead(null); }}
        PaperProps={{ sx: { minWidth: 200, boxShadow: '0 8px 24px rgba(0,0,0,0.1)' } }}
      >
        <MenuItem onClick={() => { setAssignLeadId(actionLead?.id); setAssignLeadName(actionLead?.leadName); setAssignEmployeeId(''); setAssignDialogOpen(true); setActionAnchorEl(null); }}>
          <ListItemIcon><AssignmentInd fontSize="small" /></ListItemIcon>
          <ListItemText>Assign</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setSelectedLeadId(actionLead?.id); setFollowUpModalOpen(true); setActionAnchorEl(null); }}>
          <ListItemIcon><AddComment fontSize="small" /></ListItemIcon>
          <ListItemText>Add Follow-up</ListItemText>
        </MenuItem>
        <Divider />
          <MenuItem onClick={handleSingleDelete} sx={{ color: 'error.main' }}>
            <ListItemIcon><Delete fontSize="small" color="error" /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
      </Menu>

      {/* Modals */}
      <LeadModal open={modalOpen} onClose={() => setModalOpen(false)} leadData={editData} onSuccess={loadData} employees={employees} />
      <FollowUpModal open={followUpModalOpen} onClose={() => setFollowUpModalOpen(false)} leadId={selectedLeadId} onSuccess={loadData} />

      {/* Bulk Assign Dialog */}
      <Dialog open={bulkAssignDialogOpen} onClose={() => setBulkAssignDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={{ ...dialogHeaderSx, background: 'linear-gradient(135deg, #d97706, #b45309)' }}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Bulk Assign</Typography>
          <IconButton size="small" onClick={() => setBulkAssignDialogOpen(false)} sx={{ color: '#fff' }}><Close fontSize="small" /></IconButton>
        </Box>
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Select Employee</InputLabel>
            <Select value={bulkEmployeeId} label="Select Employee" onChange={(e) => setBulkEmployeeId(e.target.value)}>
              {employees.map(e => <MenuItem key={e.id} value={e.id}>{e.firstName} {e.lastName}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBulkAssignDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={handleBulkAssignSubmit}>Assign</Button>
        </DialogActions>
      </Dialog>
      
      {/* Assign Single Dialog */}
      <Dialog open={assignDialogOpen} onClose={() => setAssignDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={dialogHeaderSx}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Assign Lead</Typography>
          <IconButton size="small" onClick={() => setAssignDialogOpen(false)} sx={{ color: '#fff' }}><Close fontSize="small" /></IconButton>
        </Box>
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Select Employee</InputLabel>
            <Select value={assignEmployeeId} label="Select Employee" onChange={(e) => setAssignEmployeeId(e.target.value)}>
              <MenuItem value="">Unassigned</MenuItem>
              {employees.map(e => <MenuItem key={e.id} value={e.id}>{e.firstName} {e.lastName}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleAssignSubmit}>Assign</Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Status Dialog */}
      <Dialog open={bulkStatusDialogOpen} onClose={() => setBulkStatusDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={{ ...dialogHeaderSx, background: 'linear-gradient(135deg, #0288d1, #01579b)' }}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Change Status</Typography>
          <IconButton size="small" onClick={() => setBulkStatusDialogOpen(false)} sx={{ color: '#fff' }}><Close fontSize="small" /></IconButton>
        </Box>
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Select Status</InputLabel>
            <Select value={bulkStatus} label="Select Status" onChange={(e) => setBulkStatus(e.target.value)}>
              {['New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent', 'Converted', 'Won', 'Closed', 'Lost'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBulkStatusDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" color="info" onClick={handleBulkStatusSubmit}>Update Status</Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Delete Dialog */}
      <Dialog open={bulkDeleteDialogOpen} onClose={() => setBulkDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={{ p: 2, background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Delete {selectedLeads.length} Leads?</Typography>
        </Box>
        <DialogContent dividers>
          <Typography variant="body1">Are you sure you want to delete the selected leads? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: 'background.default' }}>
          <Button onClick={() => setBulkDeleteDialogOpen(false)} color="inherit">Cancel</Button>
          <Button onClick={handleBulkDeleteSubmit} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Single Delete Dialog */}
      <Dialog open={singleDeleteDialogOpen} onClose={() => setSingleDeleteDialogOpen(false)} maxWidth="xs" fullWidth>
        <Box sx={{ p: 2, background: 'linear-gradient(135deg, #ef4444, #b91c1c)' }}>
          <Typography variant="h6" sx={{ color: '#fff' }}>Delete Lead?</Typography>
        </Box>
        <DialogContent dividers>
          <Typography variant="body1">Are you sure you want to delete <strong>{actionLead?.leadName}</strong>? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: 'background.default' }}>
          <Button onClick={() => setSingleDeleteDialogOpen(false)} color="inherit">Cancel</Button>
          <Button onClick={confirmSingleDelete} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

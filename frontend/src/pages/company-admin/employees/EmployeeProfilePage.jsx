import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Typography, Grid, Button, Tab, Tabs,
  alpha, useTheme, CircularProgress, Divider, LinearProgress,
  Chip, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TablePagination, Tooltip, Paper,
} from '@mui/material';
import {
  ArrowBack, Email, Phone, Business, Group, TrendingUp, History, AccountCircle,
  Phone as PhoneIcon, Videocam, DirectionsWalk, NotificationsActive, OpenInNew,
} from '@mui/icons-material';
import { fetchEmployees } from '../../../redux/slices/employeeSlice';
import { crmService } from '../../../services/crmServices';

/* ── Type config for followup badge colours ─────────────────── */
const TYPE_CONFIG = {
  Call:    { color: '#2563eb', bg: '#dbeafe', Icon: PhoneIcon },
  Meeting: { color: '#7c3aed', bg: '#ede9fe', Icon: Videocam },
  Visit:   { color: '#059669', bg: '#d1fae5', Icon: DirectionsWalk },
  Reminder:{ color: '#d97706', bg: '#fef3c7', Icon: NotificationsActive },
};

const STATUS_COLOR = {
  New: 'default', Contacted: 'primary', Interested: 'success',
  'Follow-Up': 'warning', 'Quotation Sent': 'info',
  'Convert to Deal': 'success', Converted: 'success', Closed: 'default', Lost: 'error',
};

function TabPanel(props) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} id={`employee-tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

/* ── Stat Card ────────────────────────────────────────────────── */
function StatCard({ label, value, sub, subRight, progress, color = 'primary' }) {
  const theme = useTheme();
  return (
    <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', height: '100%' }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.07em' }}>
        {label}
      </Typography>
      <Typography variant="h3" sx={{ fontWeight: 800, color: `${color}.main`, mb: 2 }}>{value}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="caption" color="text.secondary">{sub}</Typography>
        {subRight !== undefined && <Typography variant="body2" fontWeight={600}>{subRight}</Typography>}
      </Box>
      {progress !== undefined && (
        <LinearProgress variant="determinate" value={Math.min(progress, 100)} color={color} sx={{ height: 6, borderRadius: 1 }} />
      )}
    </Card>
  );
}

/* ── Assigned Leads Tab ────────────────────────────────────────── */
function AssignedLeadsTab({ companyId, employeeId, employeeName }) {
  const theme = useTheme();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const rowsPerPage = 15;

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmService.getAllLeads(companyId, {
        assignedEmployeeId: employeeId,
        page: page + 1,
        pageSize: rowsPerPage,
      });
      setLeads(res.data?.data?.items || []);
      setTotalCount(res.data?.data?.totalCount || 0);
    } catch { /* silent */ } finally { setLoading(false); }
  }, [companyId, employeeId, page]);

  useEffect(() => { loadLeads(); }, [loadLeads]);

  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', py:6 }}><CircularProgress /></Box>;

  if (!leads.length) return (
    <Card sx={{ p:5, borderRadius: 1, border:`1px solid ${theme.palette.divider}`, boxShadow:'none', textAlign:'center' }}>
      <Group sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
      <Typography variant="h6" sx={{ fontWeight: 700, mb:1 }}>No Leads Assigned</Typography>
      <Typography variant="body2" color="text.secondary">
        {employeeName} has no leads assigned to them yet.
      </Typography>
    </Card>
  );

  return (
    <Paper elevation={0} sx={{ border:`1px solid ${theme.palette.divider}`, borderRadius: 1, overflow:'hidden' }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              {['Lead Code', 'Lead Name', 'Mobile', 'Source', 'Status', 'City', 'Created', ''].map(h => (
                <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', color: 'text.secondary', py: 1.5 }}>{h}</TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {leads.map(lead => (
              <TableRow key={lead.id} hover>
                <TableCell sx={{ fontFamily:'monospace', fontSize:'0.8rem', fontWeight:600 }}>{lead.leadCode}</TableCell>
                <TableCell sx={{ fontWeight:600 }}>{lead.leadName}</TableCell>
                <TableCell>{lead.mobile}</TableCell>
                <TableCell>
                  <Chip label={lead.source || '—'} size="small" variant="outlined" sx={{ fontSize:'0.68rem', fontWeight:600 }} />
                </TableCell>
                <TableCell>
                  <Chip label={lead.status} size="small" color={STATUS_COLOR[lead.status] || 'default'} sx={{ fontWeight:700, fontSize:'0.68rem' }} />
                </TableCell>
                <TableCell>{lead.city || '—'}</TableCell>
                <TableCell sx={{ color:'text.secondary', fontSize:'0.78rem' }}>
                  {new Date(lead.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'2-digit' })}
                </TableCell>
                <TableCell>
                  <Tooltip title="View Lead">
                    <RouterLink to={`/ca/crm/leads/${lead.id}`} style={{ color: 'inherit' }}>
                      <OpenInNew sx={{ fontSize:16, color:'text.disabled', '&:hover':{ color:'primary.main' } }} />
                    </RouterLink>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        rowsPerPageOptions={[15]}
        sx={{ borderTop:`1px solid ${theme.palette.divider}` }}
      />
    </Paper>
  );
}

/* ── Followup Activities Tab ────────────────────────────────────── */
function FollowupsTab({ companyId, employeeId, employeeName }) {
  const theme = useTheme();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const rowsPerPage = 20;

  const loadFollowups = useCallback(async () => {
    setLoading(true);
    try {
      const res = await crmService.getEmployeeFollowups(companyId, employeeId, { page: page + 1, pageSize: rowsPerPage });
      setActivities(res.data?.data || []);
    } catch { /* silent */ } finally { setLoading(false); }
  }, [companyId, employeeId, page]);

  useEffect(() => { loadFollowups(); }, [loadFollowups]);

  if (loading) return <Box sx={{ display:'flex', justifyContent:'center', py:6 }}><CircularProgress /></Box>;

  if (!activities.length) return (
    <Card sx={{ p:5, borderRadius: 1, border:`1px solid ${theme.palette.divider}`, boxShadow:'none', textAlign:'center' }}>
      <History sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
      <Typography variant="h6" sx={{ fontWeight: 700, mb:1 }}>No Activities Found</Typography>
      <Typography variant="body2" color="text.secondary">
        {employeeName} hasn't logged any follow-up activities yet.
      </Typography>
    </Card>
  );

  return (
    <Box sx={{ display:'flex', flexDirection:'column', gap:2 }}>
      {activities.map(f => {
        const cfg = TYPE_CONFIG[f.followupType] || { color:'#6b7280', bg:'#f3f4f6', Icon: History };
        const Icon = cfg.Icon;
        return (
          <Card key={f.id} sx={{ borderRadius: 1.5, border:`1px solid ${theme.palette.divider}`, boxShadow:'none', overflow:'hidden' }}>
            <Box sx={{ display:'flex', gap:0, alignItems:'stretch' }}>
              {/* Colour strip */}
              <Box sx={{ width:5, bgcolor: cfg.color, flexShrink:0 }} />
              <Box sx={{ p: 2.5, flex:1 }}>
                <Box sx={{ display:'flex', alignItems:'center', gap:1.5, mb:1.5, flexWrap:'wrap' }}>
                  <Box sx={{ display:'flex', alignItems:'center', gap:0.75, px:1.25, py:0.4, borderRadius:999, bgcolor: cfg.bg }}>
                    <Icon sx={{ fontSize:14, color: cfg.color }} />
                    <Typography sx={{ fontSize:'0.72rem', fontWeight:800, color: cfg.color }}>{f.followupType}</Typography>
                  </Box>
                  <Chip label={f.leadStatus} size="small" color={STATUS_COLOR[f.leadStatus] || 'default'} sx={{ fontWeight:700, fontSize:'0.65rem' }} />
                  <Typography variant="caption" color="text.disabled" sx={{ ml:'auto' }}>
                    {new Date(f.followupDate).toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                  </Typography>
                </Box>

                <Box sx={{ display:'flex', alignItems:'center', gap:1, mb:1 }}>
                  <RouterLink to={`/ca/crm/leads/${f.leadId}`} style={{ textDecoration:'none', color:'inherit', display:'flex', alignItems:'center', gap:4 }}>
                    <Typography variant="body2" fontWeight={700} sx={{ '&:hover':{ color:'primary.main' } }}>{f.leadName}</Typography>
                    <Typography variant="caption" sx={{ fontFamily:'monospace', color:'text.secondary' }}>{f.leadCode}</Typography>
                  </RouterLink>
                </Box>

                {f.remarks && (
                  <Typography variant="caption" sx={{ color:'text.secondary', display:'block', mb:1 }}>{f.remarks}</Typography>
                )}

                {f.nextFollowupDate && (
                  <Box sx={{ display:'inline-flex', alignItems:'center', gap:0.5, px:1, py:0.3, borderRadius:1, bgcolor: alpha(theme.palette.warning.main, 0.08), border:`1px solid ${alpha(theme.palette.warning.main,0.2)}` }}>
                    <Typography variant="caption" sx={{ color:'warning.main', fontWeight:700 }}>
                      Next: {new Date(f.nextFollowupDate).toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          </Card>
        );
      })}
      {activities.length === rowsPerPage && (
        <Button variant="outlined" sx={{ borderRadius:999 }} onClick={() => setPage(p => p + 1)}>Load More</Button>
      )}
    </Box>
  );
}

/* ── Main Page ────────────────────────────────────────────────── */
export default function EmployeeProfilePage() {
  const { id } = useParams();
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector(s => s.caAuth);
  const { items, loading } = useSelector(s => s.employees);
  const [tabValue, setTabValue] = useState(0);

  const [perf, setPerf] = useState(null);
  const [perfLoading, setPerfLoading] = useState(false);

  useEffect(() => {
    if (user?.companyId && items.length === 0) {
      dispatch(fetchEmployees({ companyId: user.companyId, params: { page: 1, pageSize: 100 } }));
    }
  }, [user, items.length, dispatch]);

  const employee = items.find(e => e.id === Number(id));

  /* Load performance when tab 0 is visible and employee is ready */
  useEffect(() => {
    if (!employee || !user?.companyId || perf !== null) return;
    setPerfLoading(true);
    crmService.getEmployeePerformance(user.companyId, employee.id)
      .then(res => setPerf(res.data?.data || null))
      .catch(() => setPerf(null))
      .finally(() => setPerfLoading(false));
  }, [employee, user?.companyId, perf]);

  if (loading && !employee) {
    return (
      <Box sx={{ display:'flex', justifyContent:'center', alignItems:'center', minHeight:'60vh', flexDirection:'column', gap:2 }}>
        <CircularProgress />
        <Typography color="text.secondary">Loading Profile...</Typography>
      </Box>
    );
  }

  if (!employee && !loading) {
    return (
      <Box sx={{ p:3, textAlign:'center' }}>
        <Typography variant="h5" color="error">Employee not found.</Typography>
        <Button onClick={() => navigate('/ca/employees')} sx={{ mt:2 }}>Back to Employees</Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p:{ xs:2, md:3 }, maxWidth:1400, margin:'0 auto' }}>
      <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/employees')} sx={{ mb:2, borderRadius:999 }}>
        Back to List
      </Button>

      {/* Hero Profile */}
      <Card sx={{
        mb:3, borderRadius:4, overflow:'visible', position:'relative',
        background:`linear-gradient(135deg, ${theme.palette.background.paper} 0%, ${alpha(theme.palette.primary.main, 0.05)} 100%)`,
        border:`1px solid ${theme.palette.divider}`,
        boxShadow:'0 4px 24px rgba(0,0,0,0.04)'
      }}>
        <Box sx={{ height:48, background:`linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`, borderTopLeftRadius:16, borderTopRightRadius:16 }} />
        <Box sx={{ p:{ xs:2.5, md:4 }, display:'flex', flexWrap:'wrap', gap:4, position:'relative' }}>
          <Box sx={{
            width:80, height:80, borderRadius: 1, mt:-6,
            background:`linear-gradient(135deg, ${theme.palette.secondary.main}, ${theme.palette.secondary.dark})`,
            display:'flex', alignItems:'center', justifyContent:'center',
            boxShadow:`0 8px 24px ${alpha(theme.palette.secondary.main, 0.4)}`,
            border:'4px solid', borderColor:'background.paper'
          }}>
            <Typography variant="h4" sx={{ color:'#fff', fontWeight:800 }}>
              {employee.fullName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
            </Typography>
          </Box>

          <Box sx={{ flex:1, minWidth:300 }}>
            <Box sx={{ display:'flex', alignItems:'center', gap:1.5, mb:1, flexWrap:'wrap' }}>
              <Typography variant="h5" sx={{ fontWeight:800, color:'text.primary' }}>{employee.fullName}</Typography>
              <Box sx={{ px:1, py:0.25, borderRadius:1, bgcolor:alpha(theme.palette.primary.main, 0.1), border:`1px solid ${alpha(theme.palette.primary.main, 0.2)}` }}>
                <Typography sx={{ fontSize:'0.7rem', fontWeight:700, color:'primary.main' }}>{employee.roleName || 'Unassigned'}</Typography>
              </Box>
              <Box sx={{ px:1, py:0.25, borderRadius:1, bgcolor:employee.isActive ? alpha(theme.palette.success.main, 0.1) : alpha(theme.palette.error.main, 0.1), border:`1px solid ${employee.isActive ? alpha(theme.palette.success.main, 0.2) : alpha(theme.palette.error.main, 0.2)}` }}>
                <Typography sx={{ fontSize:'0.7rem', fontWeight:700, color:employee.isActive ? 'success.main' : 'error.main' }}>
                  {employee.isActive ? 'Active' : 'Inactive'}
                </Typography>
              </Box>
            </Box>
            <Grid container spacing={2} sx={{ mt:1 }}>
              {[
                { Icon:Business, label:'Department', value:employee.department || 'No Dept' },
                { Icon:AccountCircle, label:'Designation', value:employee.designation || 'No Title' },
                { Icon:Phone, label:'Mobile', value:employee.mobile },
                { Icon:Email, label:'Email', value:employee.email },
              ].map(({ Icon, label, value }) => (
                <Grid key={label} item xs={12} sm={6} md={3}>
                  <Box sx={{ display:'flex', alignItems:'center', gap:1 }}>
                    <Icon sx={{ fontSize:16, color:'text.secondary' }} />
                    <Typography variant="body2">{value}</Typography>
                  </Box>
                  <Typography variant="caption" color="text.disabled" sx={{ ml:3 }}>{label}</Typography>
                </Grid>
              ))}
            </Grid>
          </Box>
        </Box>
      </Card>

      {/* Tabs */}
      <Box sx={{ borderBottom:1, borderColor:'divider' }}>
        <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} variant="scrollable" scrollButtons="auto">
          <Tab label="Performance Dashboard" icon={<TrendingUp fontSize="small" />} iconPosition="start" />
          <Tab
            label={
              <Box sx={{ display:'flex', alignItems:'center', gap:0.75 }}>
                Assigned Leads
                {perf && <Chip label={perf.totalAssigned ?? 0} size="small" color="primary" sx={{ height:18, fontSize:'0.6rem', fontWeight:800 }} />}
              </Box>
            }
            icon={<Group fontSize="small" />} iconPosition="start"
          />
          <Tab
            label={
              <Box sx={{ display:'flex', alignItems:'center', gap:0.75 }}>
                Follow-ups & Activities
                {perf && <Chip label={perf.totalFollowups ?? 0} size="small" color="secondary" sx={{ height:18, fontSize:'0.6rem', fontWeight:800 }} />}
              </Box>
            }
            icon={<History fontSize="small" />} iconPosition="start"
          />
        </Tabs>
      </Box>

      {/* Tab 0: Performance Dashboard */}
      <TabPanel value={tabValue} index={0}>
        {perfLoading ? (
          <Box sx={{ display:'flex', justifyContent:'center', py:6 }}><CircularProgress /></Box>
        ) : (
          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <StatCard
                label="Conversion Rate"
                value={perf ? `${perf.conversionRate}%` : '—'}
                sub={`Total Converted (This Month)`}
                subRight={perf ? `${perf.convertedThisMonth} / ${perf.totalThisMonth}` : '—'}
                progress={perf?.conversionRate}
                color="primary"
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <StatCard
                label="Open Deals"
                value={perf?.openDeals ?? '—'}
                sub="Total Assigned (All Time)"
                subRight={perf ? `${perf.totalAssigned} leads` : '—'}
                progress={perf && perf.totalAssigned > 0 ? (perf.openDeals / perf.totalAssigned) * 100 : 0}
                color="success"
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <StatCard
                label="Follow-up Adherence"
                value={perf ? `${perf.followupAdherence}%` : '—'}
                sub="Missed Follow-ups"
                subRight={perf?.missedFollowups ?? '—'}
                progress={perf?.followupAdherence}
                color="warning"
              />
            </Grid>
            {perf && (
              <Grid item xs={12}>
                <Card sx={{ p:2.5, borderRadius: 1, border:`1px solid ${theme.palette.divider}`, boxShadow:'none' }}>
                  <Grid container spacing={3} justifyContent="center">
                    {[
                      { label:'Total Assigned', value: perf.totalAssigned, color:'primary' },
                      { label:'Converted (Month)', value: perf.convertedThisMonth, color:'success' },
                      { label:'Open Deals', value: perf.openDeals, color:'info' },
                      { label:'Total Follow-ups', value: perf.totalFollowups, color:'secondary' },
                      { label:'Missed Follow-ups', value: perf.missedFollowups, color:'error' },
                    ].map(({ label, value, color }) => (
                      <Grid key={label} item xs={6} sm={4} md={2}>
                        <Box sx={{ textAlign:'center' }}>
                          <Typography variant="h4" sx={{ fontWeight:800, color:`${color}.main` }}>{value ?? 0}</Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontWeight:600 }}>{label}</Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </Card>
              </Grid>
            )}
          </Grid>
        )}
      </TabPanel>

      {/* Tab 1: Assigned Leads */}
      <TabPanel value={tabValue} index={1}>
        <AssignedLeadsTab companyId={user?.companyId} employeeId={employee.id} employeeName={employee.firstName} />
      </TabPanel>

      {/* Tab 2: Follow-ups & Activities */}
      <TabPanel value={tabValue} index={2}>
        <FollowupsTab companyId={user?.companyId} employeeId={employee.id} employeeName={employee.firstName} />
      </TabPanel>

    </Box>
  );
}

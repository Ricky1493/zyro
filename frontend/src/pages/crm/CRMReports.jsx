import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { 
  Box, Card, Typography, Grid, CircularProgress, Tab, Tabs, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  useTheme, alpha, Button, FormControl, InputLabel, Select, MenuItem, TextField,
  IconButton, Tooltip, Collapse, Divider, LinearProgress, Avatar, Chip
} from '@mui/material';
import {
  PieChart, Pie, BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';
import { useSelector, useDispatch } from 'react-redux';
import * as XLSX from 'xlsx';
import { crmService } from '../../services/crmServices';
import { fetchEmployees } from '../../redux/slices/employeeSlice';
import PageHeader from '../../components/common/PageHeader';
import CrmSubNav, { REPORTS_SUB_NAV_ITEMS } from '../../components/crm/CrmSubNav';
import {
  Download, Print, FilterList, Refresh, PictureAsPdf, Assessment,
  PieChart as PieChartIcon, BarChart as BarChartIcon, Timeline, Group,
  Cancel, Block, TrendingUp, FilterAlt, FileDownload, Speed
} from '@mui/icons-material';

const REPORT_TABS = [
  { label: 'Lead Pipeline & Status', icon: <PieChartIcon fontSize="small" /> },
  { label: 'Sales Rep Performance', icon: <Group fontSize="small" /> },
  { label: 'Lead Source ROI', icon: <BarChartIcon fontSize="small" /> },
  { label: 'Monthly Conversion Trends', icon: <Timeline fontSize="small" /> },
  { label: 'Pipeline Funnel & Velocity', icon: <Speed fontSize="small" /> },
  { label: 'Top Selling Products', icon: <TrendingUp fontSize="small" /> },
];

const getInitials = (name) => {
  if (!name) return 'U';
  return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

export default function CRMReports() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId || user?.company_id || 1;
  const { items: employees } = useSelector(s => s.employees || { items: [] });
  
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [dateFilter, setDateFilter] = useState('all'); // 'all', 'this_month', 'last_30_days', 'quarter'
  
  // Data States
  const [leadData, setLeadData] = useState([]);
  const [employeeData, setEmployeeData] = useState([]);
  const [sourceData, setSourceData] = useState([]);
  const [conversionData, setConversionData] = useState([]);
  const [agingData, setAgingData] = useState(null);
  const [topProductsData, setTopProductsData] = useState([]);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchEmployees({ companyId, params: { page: 1, pageSize: 100 } }));
      loadData(tab);
    }
  }, [companyId, tab, dateFilter]);

  const loadData = async (currentTab) => {
    setLoading(true);
    try {
      if (currentTab === 0) {
        const res = await crmService.getLeadReport(companyId);
        setLeadData(res.data?.data || []);
      } else if (currentTab === 1) {
        const res = await crmService.getEmployeeReport(companyId);
        setEmployeeData(res.data?.data || []);
      } else if (currentTab === 2) {
        const res = await crmService.getLeadSourceReport(companyId);
        setSourceData(res.data?.data || []);
      } else if (currentTab === 3) {
        const res = await crmService.getConversionReport(companyId);
        setConversionData(res.data?.data || []);
      } else if (currentTab === 4) {
        const [lRes, aRes] = await Promise.all([
          crmService.getLeadReport(companyId),
          crmService.getLeadAgingSummary(companyId)
        ]);
        setLeadData(lRes.data?.data || []);
        setAgingData(aRes.data?.data || aRes.data || null);
      } else if (currentTab === 5) {
        const res = await crmService.getTopProductsReport(companyId);
        setTopProductsData(res.data?.data || []);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportExcel = () => {
    try {
      let exportRows = [];
      let filename = 'CRM_Report.xlsx';

      if (tab === 0) {
        exportRows = leadData.map(r => ({ Status: r.status, Count: r.count }));
        filename = 'CRM_Lead_Status_Report.xlsx';
      } else if (tab === 1) {
        exportRows = employeeData.map(r => ({
          Employee: r.employeeName,
          Assigned: r.assignedLeads,
          Converted: r.convertedLeads,
          ConversionRate: `${((r.convertedLeads / (r.assignedLeads || 1)) * 100).toFixed(1)}%`
        }));
        filename = 'CRM_Employee_Performance_Report.xlsx';
      } else if (tab === 2) {
        exportRows = sourceData.map(r => ({ Source: r.source, LeadsCount: r.count }));
        filename = 'CRM_Lead_Source_Report.xlsx';
      } else if (tab === 3) {
        exportRows = conversionData.map(r => ({
          Month: r.month,
          TotalLeads: r.totalLeads,
          ConvertedLeads: r.convertedLeads,
          Rate: `${Number(r.conversionRate || 0).toFixed(1)}%`
        }));
        filename = 'CRM_Monthly_Conversion_Trends.xlsx';
      } else if (tab === 5) {
        exportRows = topProductsData.map((r, idx) => ({
          Rank: idx + 1,
          ProductName: r.productName,
          SKU: r.sku || '',
          DealsOrQuotes: r.dealCount,
          QtySold: r.totalQuantity,
          RevenueINR: r.totalRevenue
        }));
        filename = 'CRM_Top_Selling_Products_Report.xlsx';
      } else {
        exportRows = leadData.map(r => ({ PipelineStage: r.status, Volume: r.count }));
        filename = 'CRM_Pipeline_Funnel_Report.xlsx';
      }

      const ws = XLSX.utils.json_to_sheet(exportRows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Report');
      XLSX.writeFile(wb, filename);
      toast.success(`Exported ${filename} successfully! 📊`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to export report');
    }
  };

  const renderTable = (headers, rows, mapRow) => (
    <TableContainer sx={{ boxShadow: 'none' }}>
      <Table sx={{ minWidth: 600 }}>
        <TableHead>
          <TableRow sx={{ background: '#f8fafc' }}>
            {headers.map((h, i) => (
              <TableCell key={i} sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', fontSize: '0.75rem', py: 2 }}>
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={headers.length} align="center" sx={{ py: 8 }}>
                <Block sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                <Typography variant="body1" color="text.secondary" fontWeight={500}>No report data available for selected criteria.</Typography>
                <Typography variant="body2" color="text.disabled">Try adjusting your filters or date range.</Typography>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r, i) => (
              <TableRow key={i} hover sx={{ '& td': { borderBottom: `1px solid ${theme.palette.divider}` } }}>
                {mapRow(r, i)}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

  const renderKpiCard = (title, value, subtitle, color) => (
    <Card sx={{ p: 2.5, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', bgcolor: '#fff', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <Typography variant="body2" color="text.secondary" fontWeight={600} mb={1}>{title}</Typography>
      <Typography variant="h4" fontWeight="bold" sx={{ color: color || 'primary.main' }}>{value}</Typography>
      {subtitle && <Typography variant="caption" color="text.secondary" mt={1} display="block">{subtitle}</Typography>}
    </Card>
  );

  // Compute Funnel Data from Lead Statuses
  const totalLeadsVolume = leadData.reduce((acc, curr) => acc + curr.count, 0) || 1;
  const newLeads = leadData.find(d => d.status === 'New')?.count || 0;
  const contactedLeads = leadData.find(d => d.status === 'Contacted')?.count || 0;
  const interestedLeads = leadData.find(d => d.status === 'Interested')?.count || 0;
  const quotedLeads = leadData.find(d => d.status === 'Quotation Sent')?.count || 0;
  const convertedLeads = leadData.filter(d => d.status === 'Convert to Deal' || d.status === 'Converted').reduce((s, d) => s + (d.count || 0), 0);

  const funnelStages = [
    { stage: '1. New Enquiries', count: totalLeadsVolume, color: '#3b82f6' },
    { stage: '2. Contacted & Vetted', count: (contactedLeads + interestedLeads + quotedLeads + convertedLeads), color: '#06b6d4' },
    { stage: '3. Qualified & Interested', count: (interestedLeads + quotedLeads + convertedLeads), color: '#8b5cf6' },
    { stage: '4. Quotation Sent', count: (quotedLeads + convertedLeads), color: '#f59e0b' },
    { stage: '5. Won Deals (Convert to Deal)', count: convertedLeads, color: '#10b981' },
  ];

  const overallWinRate = totalLeadsVolume > 0 ? ((convertedLeads / totalLeadsVolume) * 100).toFixed(1) : 0;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, margin: '0 auto' }}>
      <PageHeader 
        title="CRM Intelligence & Analytics Reports" 
        subtitle="Executive conversion funnels, rep performance benchmarks, and source acquisition ROI"
        action={
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              startIcon={<FileDownload />}
              onClick={handleExportExcel}
              size="small"
              sx={{ bgcolor: '#059669', '&:hover': { bgcolor: '#047857' } }}
            >
              Export Excel
            </Button>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={() => loadData(tab)}
              disabled={loading}
              size="small"
            >
              Refresh
            </Button>
          </Box>
        }
      />

      <CrmSubNav items={REPORTS_SUB_NAV_ITEMS} />

      {/* Top Level Metric Summary Banner */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}` }}>
            <Typography variant="caption" color="primary.main" fontWeight={800}>TOTAL PIPELINE LEADS</Typography>
            <Typography variant="h4" fontWeight={900} color="primary.main" sx={{ mt: 0.5 }}>
              {totalLeadsVolume}
            </Typography>
            <Typography variant="caption" color="text.secondary">All stages tracked</Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, bgcolor: alpha('#10b981', 0.05), border: '1px solid', borderColor: alpha('#10b981', 0.2) }}>
            <Typography variant="caption" color="#059669" fontWeight={800}>CONVERTED (WON DEALS)</Typography>
            <Typography variant="h4" fontWeight={900} color="#059669" sx={{ mt: 0.5 }}>
              {convertedLeads}
            </Typography>
            <Typography variant="caption" color="text.secondary">Successful conversions</Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, bgcolor: alpha('#8b5cf6', 0.05), border: '1px solid', borderColor: alpha('#8b5cf6', 0.2) }}>
            <Typography variant="caption" color="#7c3aed" fontWeight={800}>PIPELINE WIN RATE</Typography>
            <Typography variant="h4" fontWeight={900} color="#7c3aed" sx={{ mt: 0.5 }}>
              {overallWinRate}%
            </Typography>
            <Typography variant="caption" color="text.secondary">Overall closure velocity</Typography>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card sx={{ p: 2, bgcolor: alpha('#f59e0b', 0.05), border: '1px solid', borderColor: alpha('#f59e0b', 0.2) }}>
            <Typography variant="caption" color="#d97706" fontWeight={800}>ACTIVE QUOTATIONS</Typography>
            <Typography variant="h4" fontWeight={900} color="#d97706" sx={{ mt: 0.5 }}>
              {quotedLeads}
            </Typography>
            <Typography variant="caption" color="text.secondary">In closing stage</Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Main Report Container */}
      <Box sx={{ bgcolor: '#fff', borderRadius: 1, border: `1px solid ${theme.palette.divider}`, overflow: 'hidden', boxShadow: 'none' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', px: 2 }}>
          <Tabs 
            value={tab} 
            onChange={(e, val) => setTab(val)} 
            variant="scrollable" 
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': { minHeight: 48, fontWeight: 700, textTransform: 'none', fontSize: '0.85rem' },
              '& .Mui-selected': { color: 'primary.main' }
            }}
          >
            {REPORT_TABS.map((t, idx) => (
              <Tab key={idx} label={t.label} icon={t.icon} iconPosition="start" />
            ))}
          </Tabs>

          <Box sx={{ display: 'flex', gap: 1, py: 1 }}>
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Time Range</InputLabel>
              <Select
                value={dateFilter}
                label="Time Range"
                onChange={(e) => setDateFilter(e.target.value)}
              >
                <MenuItem value="all">All Time</MenuItem>
                <MenuItem value="this_month">This Month</MenuItem>
                <MenuItem value="last_30_days">Last 30 Days</MenuItem>
                <MenuItem value="quarter">This Quarter</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>
        
        <Box sx={{ position: 'relative' }}>
          {loading && (
            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: alpha(theme.palette.background.paper, 0.7), zIndex: 10 }}>
              <CircularProgress />
            </Box>
          )}

          {/* Tab 0: Lead Status Report */}
          {tab === 0 && (
            <Box>
              {leadData.length === 0 ? (
                <Box sx={{ p: 6, textAlign: 'center' }}>
                  <Assessment sx={{ fontSize: 56, color: 'text.disabled', mb: 1, opacity: 0.6 }} />
                  <Typography variant="h6" fontWeight={700}>No Pipeline Leads Data</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Leads data will populate here as prospects progress through qualification gates.
                  </Typography>
                </Box>
              ) : (
                <>
                  <Box sx={{ p: 3, bgcolor: '#f8fafc', borderBottom: `1px solid ${theme.palette.divider}` }}>
                    <Grid container spacing={3} alignItems="stretch">
                      <Grid size={{ xs: 12, md: 4 }}>
                        <Grid container spacing={2} sx={{ height: '100%' }}>
                          <Grid size={12}>
                            {renderKpiCard('Total Leads', totalLeadsVolume, 'Across all pipeline stages', theme.palette.primary.main)}
                          </Grid>
                          <Grid size={12}>
                            {renderKpiCard(
                              'Highest Volume Stage',
                              leadData.length > 0 ? leadData.reduce((prev, current) => (prev.count > current.count) ? prev : current).status : 'N/A',
                              'Most populated stage',
                              theme.palette.success.main
                            )}
                          </Grid>
                        </Grid>
                      </Grid>
                      <Grid size={{ xs: 12, md: 8 }}>
                        <Card sx={{ p: 2, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', bgcolor: '#fff', height: 260 }}>
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie data={leadData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={85} label>
                                {leadData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                              </Pie>
                              <RechartsTooltip />
                              <Legend />
                            </PieChart>
                          </ResponsiveContainer>
                        </Card>
                      </Grid>
                    </Grid>
                  </Box>
                  {renderTable(
                    ['Stage / Status', 'Lead Count', 'Distribution %'],
                    leadData,
                    (r, i) => {
                      const pct = totalLeadsVolume > 0 ? ((r.count / totalLeadsVolume) * 100) : 0;
                      return (
                        <React.Fragment key={i}>
                          <TableCell>
                            <Box sx={{ display: 'inline-block', px: 1.5, py: 0.5, borderRadius: 1, fontSize: '0.8rem', fontWeight: 700, bgcolor: alpha(COLORS[i % COLORS.length], 0.1), color: COLORS[i % COLORS.length] }}>
                              {r.status}
                            </Box>
                          </TableCell>
                          <TableCell sx={{ fontWeight: 800 }}>{r.count}</TableCell>
                          <TableCell sx={{ width: '40%' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                              <Box sx={{ flexGrow: 1 }}><LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 1, '& .MuiLinearProgress-bar': { bgcolor: COLORS[i % COLORS.length] }, bgcolor: alpha(COLORS[i % COLORS.length], 0.2) }} /></Box>
                              <Typography variant="body2" fontWeight={800} sx={{ minWidth: 45 }}>{pct.toFixed(1)}%</Typography>
                            </Box>
                          </TableCell>
                        </React.Fragment>
                      );
                    }
                  )}
                </>
              )}
            </Box>
          )}

          {/* Tab 1: Employee Performance */}
          {tab === 1 && (
            <Box>
              <Box sx={{ p: 3, bgcolor: '#f8fafc', borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        {renderKpiCard('Top Closer', employeeData.length > 0 ? employeeData.reduce((prev, current) => (prev.convertedLeads > current.convertedLeads) ? prev : current).employeeName : 'N/A', 'Most converted deals', theme.palette.success.main)}
                      </Grid>
                      <Grid size={12}>
                        {renderKpiCard('Total Won Deals', employeeData.reduce((acc, curr) => acc + curr.convertedLeads, 0), 'By active sales reps', theme.palette.primary.main)}
                      </Grid>
                    </Grid>
                  </Grid>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Card sx={{ p: 2, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', bgcolor: '#fff', height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={employeeData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="employeeName" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <RechartsTooltip />
                          <Legend />
                          <Bar dataKey="assignedLeads" name="Assigned Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="convertedLeads" name="Converted (Won)" fill="#10b981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Card>
                  </Grid>
                </Grid>
              </Box>
              {renderTable(
                ['Sales Representative', 'Assigned Leads', 'Converted Deals', 'Conversion Yield %'],
                employeeData,
                (r, i) => {
                  const cr = r.assignedLeads > 0 ? ((r.convertedLeads / r.assignedLeads) * 100) : 0;
                  return (
                    <React.Fragment key={i}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 32, height: 32, fontSize: '0.75rem', bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', fontWeight: 800 }}>
                            {getInitials(r.employeeName)}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{r.employeeName}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{r.assignedLeads}</TableCell>
                      <TableCell sx={{ color: 'success.main', fontWeight: 800 }}>{r.convertedLeads}</TableCell>
                      <TableCell sx={{ width: '35%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Box sx={{ flexGrow: 1 }}><LinearProgress variant="determinate" value={cr} color="success" sx={{ height: 8, borderRadius: 4 }} /></Box>
                          <Typography variant="body2" fontWeight={800} sx={{ minWidth: 50 }}>{cr.toFixed(1)}%</Typography>
                        </Box>
                      </TableCell>
                    </React.Fragment>
                  );
                }
              )}
            </Box>
          )}

          {/* Tab 2: Lead Source ROI */}
          {tab === 2 && (
            <Box>
              <Box sx={{ p: 3, bgcolor: '#f8fafc', borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        {renderKpiCard('Leading Inbound Channel', sourceData.length > 0 ? sourceData.reduce((prev, current) => (prev.count > current.count) ? prev : current).source : 'N/A', 'Highest volume origin', theme.palette.secondary.main)}
                      </Grid>
                      <Grid size={12}>
                        {renderKpiCard('Total Inbound', sourceData.reduce((acc, curr) => acc + curr.count, 0), 'Attributed enquiries', theme.palette.primary.main)}
                      </Grid>
                    </Grid>
                  </Grid>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Card sx={{ p: 2, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', bgcolor: '#fff', height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={sourceData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 12 }} />
                          <YAxis dataKey="source" type="category" tick={{ fontSize: 12 }} width={90} />
                          <RechartsTooltip />
                          <Legend />
                          <Bar dataKey="count" name="Enquiries Generated" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={22} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Card>
                  </Grid>
                </Grid>
              </Box>
              {renderTable(
                ['Acquisition Channel', 'Total Leads', 'Channel Share %'],
                sourceData,
                (r, i) => {
                  const total = sourceData.reduce((acc, curr) => acc + curr.count, 0);
                  const pct = total > 0 ? ((r.count / total) * 100) : 0;
                  return (
                    <React.Fragment key={i}>
                      <TableCell>
                        <Box sx={{ display: 'inline-block', px: 1.5, py: 0.5, borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, bgcolor: alpha(theme.palette.secondary.main, 0.1), color: 'secondary.main' }}>
                          {r.source}
                        </Box>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800 }}>{r.count}</TableCell>
                      <TableCell sx={{ width: '40%' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Box sx={{ flexGrow: 1 }}><LinearProgress variant="determinate" value={pct} color="secondary" sx={{ height: 8, borderRadius: 4 }} /></Box>
                          <Typography variant="body2" fontWeight={800} sx={{ minWidth: 45 }}>{pct.toFixed(1)}%</Typography>
                        </Box>
                      </TableCell>
                    </React.Fragment>
                  );
                }
              )}
            </Box>
          )}

          {/* Tab 3: Monthly Conversion Trends */}
          {tab === 3 && (
            <Box>
              <Box sx={{ p: 3, bgcolor: '#f8fafc', borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        {renderKpiCard('Peak Conversion Month', conversionData.length > 0 ? conversionData.reduce((prev, current) => (Number(prev.conversionRate) > Number(current.conversionRate)) ? prev : current).month : 'N/A', 'Month with top conversion yield', theme.palette.success.main)}
                      </Grid>
                      <Grid size={12}>
                        {renderKpiCard('Cumulative Won', conversionData.reduce((acc, curr) => acc + curr.convertedLeads, 0), 'Deals closed in period', theme.palette.primary.main)}
                      </Grid>
                    </Grid>
                  </Grid>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Card sx={{ p: 2, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', bgcolor: '#fff', height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={conversionData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                          <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                          <RechartsTooltip />
                          <Legend />
                          <Line yAxisId="left" type="monotone" dataKey="totalLeads" name="Total Leads" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                          <Line yAxisId="right" type="monotone" dataKey="conversionRate" name="Conversion Rate (%)" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </Card>
                  </Grid>
                </Grid>
              </Box>
              {renderTable(
                ['Timeline (Month)', 'Total Leads', 'Won Deals', 'Conversion Rate %'],
                conversionData,
                (r, i) => (
                  <React.Fragment key={i}>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                        <Assessment fontSize="small" color="primary" /> {r.month}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{r.totalLeads}</TableCell>
                    <TableCell sx={{ color: 'success.main', fontWeight: 800 }}>{r.convertedLeads}</TableCell>
                    <TableCell sx={{ width: '35%' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ flexGrow: 1 }}><LinearProgress variant="determinate" value={Number(r.conversionRate || 0)} color="success" sx={{ height: 8, borderRadius: 4 }} /></Box>
                        <Typography variant="body2" fontWeight={800} sx={{ minWidth: 50 }}>{Number(r.conversionRate || 0).toFixed(1)}%</Typography>
                      </Box>
                    </TableCell>
                  </React.Fragment>
                )
              )}
            </Box>
          )}

          {/* Tab 4: Pipeline Funnel & Velocity */}
          {tab === 4 && (
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
                Executive Pipeline Conversion Funnel
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Visualize stage-by-stage progression from initial prospect to converted business revenue.
              </Typography>

              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 7 }}>
                  <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}` }}>
                    {funnelStages.map((stg, idx) => {
                      const pctOfTop = totalLeadsVolume > 0 ? ((stg.count / totalLeadsVolume) * 100) : 0;
                      return (
                        <Box key={idx} sx={{ mb: 2.5 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="subtitle2" fontWeight={800} sx={{ color: stg.color }}>
                              {stg.stage}
                            </Typography>
                            <Typography variant="subtitle2" fontWeight={800}>
                              {stg.count} leads ({pctOfTop.toFixed(1)}%)
                            </Typography>
                          </Box>
                          <LinearProgress
                            variant="determinate"
                            value={Math.max(5, pctOfTop)}
                            sx={{
                              height: 18,
                              borderRadius: 1,
                              bgcolor: alpha(stg.color, 0.15),
                              '& .MuiLinearProgress-bar': { bgcolor: stg.color, borderRadius: 1 }
                            }}
                          />
                        </Box>
                      );
                    })}
                  </Card>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                  <Card sx={{ p: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, height: '100%' }}>
                    <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2 }}>
                      Funnel Velocity Insights
                    </Typography>

                    <Box sx={{ mb: 2, p: 2, bgcolor: alpha('#10b981', 0.08), borderRadius: 1, border: '1px solid #10b981' }}>
                      <Typography variant="caption" color="#059669" fontWeight={800} display="block">OVERALL CONVERSION YIELD</Typography>
                      <Typography variant="h4" fontWeight={900} color="#059669">{overallWinRate}%</Typography>
                      <Typography variant="caption" color="text.secondary">Total deals closed from created enquiries</Typography>
                    </Box>

                    <Box sx={{ mb: 2, p: 2, bgcolor: alpha('#3b82f6', 0.08), borderRadius: 1, border: '1px solid #3b82f6' }}>
                      <Typography variant="caption" color="primary.main" fontWeight={800} display="block">QUOTE-TO-CLOSE RATIO</Typography>
                      <Typography variant="h4" fontWeight={900} color="primary.main">
                        {quotedLeads > 0 ? ((convertedLeads / quotedLeads) * 100).toFixed(1) : 100}%
                      </Typography>
                      <Typography variant="caption" color="text.secondary">Leads converting after receiving quotations</Typography>
                    </Box>

                    {agingData && (
                      <Box sx={{ p: 2, bgcolor: alpha('#f59e0b', 0.08), borderRadius: 1, border: '1px solid #f59e0b' }}>
                        <Typography variant="caption" color="#d97706" fontWeight={800} display="block">AGING HEALTH</Typography>
                        <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
                          🟢 {agingData.freshCount} Fresh • 🟡 {agingData.activeCount} Active • 🔴 {agingData.rottenCount} Rotten
                        </Typography>
                      </Box>
                    )}
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}

          {/* TAB 5: TOP SELLING PRODUCTS (DESCENDING) */}
          {!loading && tab === 5 && (
            <Box>
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, md: 4 }}>
                  {renderKpiCard(
                    'Top Selling Product',
                    topProductsData[0]?.productName || 'N/A',
                    topProductsData[0] ? `₹${Number(topProductsData[0].totalRevenue || 0).toLocaleString('en-IN')} revenue` : 'No sales yet',
                    theme.palette.primary.main
                  )}
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  {renderKpiCard(
                    'Total Units Sold / Quoted',
                    topProductsData.reduce((s, p) => s + Number(p.totalQuantity || 0), 0).toLocaleString('en-IN'),
                    `Across ${topProductsData.length} products`,
                    '#059669'
                  )}
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  {renderKpiCard(
                    'Total Product Revenue',
                    `₹${topProductsData.reduce((s, p) => s + Number(p.totalRevenue || 0), 0).toLocaleString('en-IN')}`,
                    'Sorted highest to lowest',
                    '#7c3aed'
                  )}
                </Grid>
              </Grid>

              {topProductsData.length > 0 && (
                <Card sx={{ p: 3, mb: 3, borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none' }}>
                  <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2 }}>
                    Most Sold Products (Descending by Revenue)
                  </Typography>
                  <Box sx={{ height: 300, width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={topProductsData.slice(0, 10)} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} />
                        <XAxis type="number" tick={{ fontSize: 12 }} />
                        <YAxis dataKey="productName" type="category" width={180} tick={{ fontSize: 11 }} />
                        <RechartsTooltip formatter={(v) => `₹${Number(v || 0).toLocaleString('en-IN')}`} />
                        <Bar dataKey="totalRevenue" name="Revenue (₹)" fill={theme.palette.primary.main} radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </Card>
              )}

              <Card sx={{ borderRadius: 1, border: `1px solid ${theme.palette.divider}`, boxShadow: 'none', overflow: 'hidden' }}>
                {renderTable(
                  ['Rank', 'Product Name', 'SKU', 'Deals / Quotes', 'Total Qty Sold', 'Total Revenue (₹)'],
                  topProductsData,
                  (r, i) => (
                    <>
                      <TableCell sx={{ fontWeight: 800 }}>#{i + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>{r.productName}</TableCell>
                      <TableCell className="basalt-mono">{r.sku || '—'}</TableCell>
                      <TableCell className="basalt-mono">{r.dealCount}</TableCell>
                      <TableCell className="basalt-mono" sx={{ fontWeight: 700 }}>{Number(r.totalQuantity || 0).toLocaleString('en-IN')}</TableCell>
                      <TableCell className="basalt-mono" sx={{ fontWeight: 800, color: 'primary.main' }}>
                        ₹{Number(r.totalRevenue || 0).toLocaleString('en-IN')}
                      </TableCell>
                    </>
                  )
                )}
              </Card>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

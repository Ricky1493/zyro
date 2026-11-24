import { useEffect, useState } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, TextField, Button,
  Chip, CircularProgress, Tabs, Tab,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import { reportsService } from '../../services/apiServices';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const tooltipStyle = {
  contentStyle: { backgroundColor: '#1a1a2e', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8 },
};

export default function ReportsPage() {
  const [tab, setTab] = useState(0);
  const [companyReport, setCompanyReport] = useState([]);
  const [subReport, setSubReport] = useState([]);
  const [usageReport, setUsageReport] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cr, sr, ur] = await Promise.all([
        reportsService.getCompanyReport({ fromDate: fromDate || undefined, toDate: toDate || undefined }),
        reportsService.getSubscriptionReport(),
        reportsService.getUsageReport(),
      ]);
      setCompanyReport(cr.data.data || []);
      setSubReport(sr.data.data || []);
      setUsageReport(ur.data.data || []);
    } catch {}
    finally { setLoading(false); }
  };

  const statusColor = { active: 'success', inactive: 'warning', suspended: 'error', expired: 'error', cancelled: 'default' };

  const companyColumns = [
    { field: 'companyName', headerName: 'Company', flex: 1.5, minWidth: 200 },
    { field: 'companyCode', headerName: 'Code', flex: 0.8, minWidth: 100 },
    {
      field: 'status', headerName: 'Status', flex: 1, minWidth: 120,
      renderCell: (params) => <Chip label={params.value} size="small" color={statusColor[params.value] || 'default'} />
    },
    { field: 'planName', headerName: 'Plan', flex: 1.2, minWidth: 150 },
    {
      field: 'modules', headerName: 'Modules', flex: 1.5, minWidth: 180,
      renderCell: (params) => (
        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', height: '100%' }}>
          {params.row.crmEnabled && <Chip label="CRM" size="small" color="primary" variant="outlined" />}
          {params.row.commerceEnabled && <Chip label="Commerce" size="small" color="secondary" variant="outlined" />}
        </Box>
      )
    },
    {
      field: 'createdAt', headerName: 'Created', flex: 1, minWidth: 120,
      renderCell: (params) => new Date(params.value).toLocaleDateString()
    }
  ];

  const subColumns = [
    { field: 'planName', headerName: 'Plan', flex: 1.5, minWidth: 150 },
    {
      field: 'planType', headerName: 'Type', flex: 1, minWidth: 120,
      renderCell: (params) => <Chip label={params.value} size="small" />
    },
    { field: 'totalSubscriptions', headerName: 'Total', type: 'number', flex: 1, minWidth: 100 },
    {
      field: 'activeCount', headerName: 'Active', type: 'number', flex: 1, minWidth: 100,
      renderCell: (params) => <Typography sx={{ color: 'success.main', fontWeight: 700 }}>{params.value}</Typography>
    },
    {
      field: 'totalRevenue', headerName: 'Revenue (₹)', type: 'number', flex: 1, minWidth: 120,
      renderCell: (params) => <Typography sx={{ color: 'warning.main', fontWeight: 700 }}>₹{params.value?.toLocaleString()}</Typography>
    }
  ];

  const usageColumns = [
    { field: 'companyName', headerName: 'Company', flex: 1.5, minWidth: 200 },
    {
      field: 'status', headerName: 'Status', flex: 1, minWidth: 120,
      renderCell: (params) => <Chip label={params.value} size="small" color={statusColor[params.value] || 'default'} />
    },
    { field: 'planName', headerName: 'Plan', flex: 1.2, minWidth: 150 },
    {
      field: 'crmEnabled', headerName: 'CRM', flex: 0.8, minWidth: 100,
      renderCell: (params) => <Chip label={params.value ? 'ON' : 'OFF'} size="small" color={params.value ? 'success' : 'default'} />
    },
    {
      field: 'commerceEnabled', headerName: 'Commerce', flex: 0.8, minWidth: 100,
      renderCell: (params) => <Chip label={params.value ? 'ON' : 'OFF'} size="small" color={params.value ? 'success' : 'default'} />
    },
    { field: 'userLimit', headerName: 'Users', flex: 0.8, minWidth: 100 },
    { field: 'storageLimitGb', headerName: 'Storage', flex: 0.8, minWidth: 100, renderCell: (params) => params.value ? `${params.value} GB` : '—' },
    {
      field: 'daysRemaining', headerName: 'Days Left', flex: 1, minWidth: 120,
      renderCell: (params) => (
        <Typography sx={{ color: params.value < 30 ? 'error.main' : 'success.main', fontWeight: 700 }}>
          {params.value ?? '—'}
        </Typography>
      )
    }
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Reports</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Platform-wide analytics and reporting</Typography>
        </Box>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Companies', value: companyReport.length, color: '#1976D2' },
          { label: 'Active Subscriptions', value: subReport.reduce((a, r) => a + r.activeCount, 0), color: '#10b981' },
          { label: 'Total Revenue (₹)', value: subReport.reduce((a, r) => a + (r.totalRevenue || 0), 0).toLocaleString(), color: '#f59e0b' },
        ].map((c) => (
          <Grid item xs={12} sm={4} key={c.label}>
            <Card sx={{ border: `1px solid ${c.color}30`, height: '100%' }}>
              <CardContent>
                <Typography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{c.label}</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, color: c.color }}>{c.value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Tabs */}
      <Card sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: '1px solid rgba(0,0,0,0.08)' }}>
          <Tab label="Company Report" />
          <Tab label="Subscription Report" />
          <Tab label="Usage Report" />
        </Tabs>

        <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column', minHeight: 400 }}>
          {/* Company Report */}
          {tab === 0 && (
            <>
              <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
                <TextField id="report-from" label="From Date" type="date" size="small" InputLabelProps={{ shrink: true }}
                  value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
                <TextField id="report-to" label="To Date" type="date" size="small" InputLabelProps={{ shrink: true }}
                  value={toDate} onChange={(e) => setToDate(e.target.value)} />
                <Button variant="outlined" size="small" onClick={loadAll} disabled={loading}>Apply Filter</Button>
              </Box>
              <Box sx={{ flexGrow: 1, minHeight: 300 }}>
                <DataGrid
                  rows={companyReport}
                  columns={companyColumns}
                  loading={loading}
                  disableRowSelectionOnClick
                  getRowId={(row) => row.id}
                  sx={{ border: 'none' }}
                />
              </Box>
            </>
          )}

          {/* Subscription Report */}
          {tab === 1 && (
            <Grid container spacing={3} sx={{ flexGrow: 1 }}>
              <Grid item xs={12} md={7} sx={{ display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ flexGrow: 1, minHeight: 300 }}>
                  <DataGrid
                    rows={subReport}
                    columns={subColumns}
                    loading={loading}
                    disableRowSelectionOnClick
                    getRowId={(row) => row.planName}
                    sx={{ border: 'none' }}
                  />
                </Box>
              </Grid>
              <Grid item xs={12} md={5}>
                <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>Revenue by Plan</Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={subReport}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" />
                    <XAxis dataKey="planName" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="totalRevenue" fill="#1976D2" radius={[4, 4, 0, 0]} name="Revenue (₹)" />
                  </BarChart>
                </ResponsiveContainer>
              </Grid>
            </Grid>
          )}

          {/* Usage Report */}
          {tab === 2 && (
            <Box sx={{ flexGrow: 1, minHeight: 300 }}>
              <DataGrid
                rows={usageReport}
                columns={usageColumns}
                loading={loading}
                disableRowSelectionOnClick
                getRowId={(row) => row.id}
                sx={{ border: 'none' }}
              />
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}

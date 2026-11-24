import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOrderReport, fetchDispatchReport, fetchRevenueReport, clearReports } from '../../redux/slices/commerceOrderReportSlice';
import {
  Box, Typography, Paper, Grid, TextField, Button, MenuItem, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tab, Tabs, Card, CardContent, Chip, Avatar, alpha, CircularProgress
} from '@mui/material';
import { Download, Analytics, LocalShipping, Receipt, FilterList, TrendingUp } from '@mui/icons-material';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

const STATUS_CONFIG = {
  Draft:                { color: '#78909c', bg: '#eceff1' },
  New:                  { color: '#1976d2', bg: '#e3f2fd' },
  'Pending Approval':   { color: '#f57c00', bg: '#fff3e0' },
  Approved:             { color: '#388e3c', bg: '#e8f5e9' },
  Processing:           { color: '#0288d1', bg: '#e1f5fe' },
  'Partially Dispatched': { color: '#f57c00', bg: '#fff8e1' },
  Dispatched:           { color: '#00897b', bg: '#e0f2f1' },
  Delivered:            { color: '#2e7d32', bg: '#c8e6c9' },
  Cancelled:            { color: '#c62828', bg: '#ffebee' },
  Rejected:             { color: '#ad1457', bg: '#fce4ec' },
};

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { color: '#607d8b', bg: '#f5f5f5' };
  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1.2, py: 0.4, borderRadius: 20, bgcolor: cfg.bg, color: cfg.color, fontSize: '0.72rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cfg.color }} />
      {status}
    </Box>
  );
};

export default function OrderReportsPage() {
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const { orderReport, dispatchReport, revenueReport, loading } = useSelector(state => state.commerceOrderReport);

  const [tabIndex, setTabIndex] = useState(0);

  // Filters
  const [startDate, setStartDate] = useState(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    if (companyId) {
      const params = {
        startDate: startDate ? new Date(startDate).toISOString() : null,
        endDate: endDate ? new Date(endDate + 'T23:59:59').toISOString() : null,
      };

      if (tabIndex === 0) {
        dispatch(fetchOrderReport({ companyId, params: { ...params, status: statusFilter, orderType: typeFilter } }));
      } else if (tabIndex === 1) {
        dispatch(fetchDispatchReport({ companyId, params: { ...params, status: statusFilter } }));
      } else if (tabIndex === 2) {
        dispatch(fetchRevenueReport({ companyId, params }));
      }
    }
  }, [dispatch, companyId, tabIndex, startDate, endDate, statusFilter, typeFilter]);

  const handleTabChange = (event, newIndex) => {
    setTabIndex(newIndex);
    setStatusFilter('');
    setTypeFilter('');
  };

  const downloadCSV = (data, filename, headers) => {
    if (data.length === 0) return;
    let csvRows = [];
    csvRows.push(headers.join(','));
    data.forEach(row => {
      const values = headers.map(header => {
        const val = row[header];
        const escaped = ('' + (val ?? '')).replace(/"/g, '\\"');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    });
    const csvData = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const csvUrl = URL.createObjectURL(csvData);
    const link = document.createElement('a');
    link.href = csvUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportOrders = () => {
    const headers = ['orderNumber', 'orderDate', 'orderType', 'orderSource', 'paymentMode', 'totalQty', 'totalAmount', 'netAmount', 'customerName', 'dealerName', 'orderStatus'];
    downloadCSV(orderReport, `Orders_Report_${startDate}_to_${endDate}.csv`, headers);
  };

  const handleExportDispatches = () => {
    const headers = ['dispatchNumber', 'dispatchDate', 'orderNumber', 'orderType', 'customerName', 'dealerName', 'courierName', 'trackingNumber', 'status'];
    downloadCSV(dispatchReport, `Dispatches_Report_${startDate}_to_${endDate}.csv`, headers);
  };

  const handleExportRevenue = () => {
    const headers = ['date', 'revenue', 'orderCount'];
    downloadCSV(revenueReport, `Revenue_Report_${startDate}_to_${endDate}.csv`, headers);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* Page Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Order & Shipping Analytics</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Analyze sales, dispatches, and revenue reports</Typography>
        </Box>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabIndex} onChange={handleTabChange} sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.9rem' }, '& .MuiTabs-indicator': { height: 3, borderRadius: 2 } }}>
          <Tab icon={<Receipt sx={{ fontSize: 18 }} />} iconPosition="start" label="Orders Audit Logs" />
          <Tab icon={<LocalShipping sx={{ fontSize: 18 }} />} iconPosition="start" label="Dispatches Audit Logs" />
          <Tab icon={<TrendingUp sx={{ fontSize: 18 }} />} iconPosition="start" label="Revenue Summary" />
        </Tabs>
      </Box>

      {/* Filter Bar */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <FilterList fontSize="small" sx={{ color: 'text.secondary' }} />
        
        <TextField type="date" size="small" label="Start Date" value={startDate} onChange={(e) => setStartDate(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 150 }} />
        <TextField type="date" size="small" label="End Date" value={endDate} onChange={(e) => setEndDate(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ minWidth: 150 }} />

        {tabIndex === 0 && (
          <>
            <TextField select size="small" label="Order Type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} sx={{ minWidth: 170 }}>
              <MenuItem value="">All Types</MenuItem>
              <MenuItem value="Customer Order">Customer Order</MenuItem>
              <MenuItem value="Dealer Order">Dealer Order</MenuItem>
              <MenuItem value="Order On Behalf">Order On Behalf</MenuItem>
              <MenuItem value="Internal Order">Internal Order</MenuItem>
            </TextField>

            <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 170 }}>
              <MenuItem value="">All Statuses</MenuItem>
              {Object.keys(STATUS_CONFIG).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
            </TextField>
          </>
        )}

        {tabIndex === 1 && (
          <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} sx={{ minWidth: 170 }}>
            <MenuItem value="">All Statuses</MenuItem>
            <MenuItem value="Dispatched">Dispatched</MenuItem>
            <MenuItem value="Delivered">Delivered</MenuItem>
            <MenuItem value="Cancelled">Cancelled</MenuItem>
          </TextField>
        )}

        <Box sx={{ flexGrow: 1 }} />

        {tabIndex === 0 && (
          <Button variant="contained" startIcon={<Download />} onClick={handleExportOrders} disabled={orderReport.length === 0} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Export CSV
          </Button>
        )}
        {tabIndex === 1 && (
          <Button variant="contained" startIcon={<Download />} onClick={handleExportDispatches} disabled={dispatchReport.length === 0} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Export CSV
          </Button>
        )}
        {tabIndex === 2 && (
          <Button variant="contained" startIcon={<Download />} onClick={handleExportRevenue} disabled={revenueReport.length === 0} sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            Export CSV
          </Button>
        )}
      </Paper>

      {/* Reports Content */}
      {tabIndex === 0 && (
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                  {['Order No', 'Date', 'Type', 'Party Name', 'Payment', 'Qty', 'Net Amount', 'Status'].map(h => (
                    <TableCell key={h} align={['Qty', 'Net Amount'].includes(h) ? 'right' : h === 'Status' ? 'center' : 'left'}
                      sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading logs…</Typography></TableCell></TableRow>
                ) : orderReport.length === 0 ? (
                  <TableRow><TableCell colSpan={8} align="center" sx={{ py: 8 }}><Receipt sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No records found</Typography></TableCell></TableRow>
                ) : orderReport.map((row, idx) => (
                  <TableRow key={row.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{row.orderNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{new Date(row.orderDate).toLocaleDateString()}</Typography></TableCell>
                    <TableCell><Chip label={row.orderType === 'Customer Order' ? 'Customer' : row.orderType === 'Dealer Order' ? 'Dealer' : row.orderType} size="small" variant="outlined" sx={{ fontSize: '0.7rem', fontWeight: 600, borderRadius: 1.5 }} /></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={500}>{row.dealerName || row.customerName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{row.paymentMode}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2" fontWeight={600}>{row.totalQty}</Typography></TableCell>
                    <TableCell align="right"><Typography variant="body2" sx={{ fontWeight: 700, color: '#1b5e20' }}>₹{row.netAmount?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}</Typography></TableCell>
                    <TableCell align="center"><StatusBadge status={row.orderStatus} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {tabIndex === 1 && (
        <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                  {['Dispatch #', 'Order Ref', 'Shipped Date', 'Recipient Name', 'Courier Partner', 'Tracking Code', 'Status'].map(h => (
                    <TableCell key={h} align={h === 'Status' ? 'center' : 'left'}
                      sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading logs…</Typography></TableCell></TableRow>
                ) : dispatchReport.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 8 }}><LocalShipping sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No records found</Typography></TableCell></TableRow>
                ) : dispatchReport.map((row, idx) => (
                  <TableRow key={row.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{row.dispatchNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{row.orderNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{new Date(row.dispatchDate).toLocaleDateString()}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={500}>{row.dealerName || row.customerName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" color="text.secondary">{row.courierName || '—'}</Typography></TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary', fontSize: '0.8rem' }}>{row.trackingNumber || '—'}</Typography></TableCell>
                    <TableCell align="center"><StatusBadge status={row.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {tabIndex === 2 && (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.04)' }}>
              <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha('#1a237e', 0.03) }}>
                <Avatar sx={{ bgcolor: alpha('#1a237e', 0.1), color: '#1a237e', width: 32, height: 32 }}><TrendingUp fontSize="small" /></Avatar>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>Revenue Timeline Trend</Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                {loading ? (
                  <Box sx={{ height: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                    <CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading revenue trend…</Typography>
                  </Box>
                ) : revenueReport.length === 0 ? (
                  <Box sx={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography color="text.secondary">No revenue data available for selection range.</Typography>
                  </Box>
                ) : (
                  <Box sx={{ width: '100%', height: 320 }}>
                    <ResponsiveContainer>
                      <AreaChart data={revenueReport} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3949ab" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#3949ab" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e0e0e0" />
                        <XAxis dataKey="date" tickFormatter={(tick) => new Date(tick).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })} stroke="#9e9e9e" tick={{ fontSize: 12 }} dy={10} />
                        <YAxis tickFormatter={(tick) => `₹${(tick/1000).toFixed(0)}k`} stroke="#9e9e9e" tick={{ fontSize: 12 }} dx={-10} />
                        <RechartsTooltip formatter={(value) => [`₹${value.toLocaleString()}`, 'Revenue']} labelFormatter={(label) => new Date(label).toLocaleDateString()} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                        <Area type="monotone" dataKey="revenue" stroke="#3949ab" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                      <TableCell sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>Date</TableCell>
                      <TableCell align="right" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>Orders Fulfilled</TableCell>
                      <TableCell align="right" sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>Revenue Amount (₹)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={3} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading revenue logs…</Typography></TableCell></TableRow>
                    ) : revenueReport.length === 0 ? (
                      <TableRow><TableCell colSpan={3} align="center" sx={{ py: 8 }}><Analytics sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No revenue data</Typography></TableCell></TableRow>
                    ) : revenueReport.map((row, idx) => (
                      <TableRow key={idx} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                        <TableCell><Typography variant="body2" fontWeight={500}>{new Date(row.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" fontWeight={600}>{row.orderCount}</Typography></TableCell>
                        <TableCell align="right"><Typography variant="body2" sx={{ fontWeight: 800, color: '#1b5e20' }}>₹{row.revenue?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Typography></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}

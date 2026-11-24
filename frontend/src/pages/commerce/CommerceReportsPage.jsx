import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Button, Card, CardContent, Grid, MenuItem, Paper, Tab, Table,
  TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography
} from '@mui/material';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import * as XLSX from 'xlsx';
import { fetchCommerceDashboard } from '../../redux/slices/commerceDashboardSlice';
import {
  fetchCustomerReport,
  fetchDealerPricingReport,
  fetchDealerReport,
  fetchOutstandingCommerceReport
} from '../../redux/slices/commerceReportsSlice';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

function exportRows(rows, name, type) {
  const sheet = XLSX.utils.json_to_sheet(rows);
  if (type === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(sheet);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Report');
  XLSX.writeFile(workbook, `${name}.xlsx`);
}

export default function CommerceReportsPage() {
  const dispatch = useDispatch();
  const companyId = useSelector(state => state.caAuth.user?.companyId);
  const { data } = useSelector(state => state.commerceDashboard);
  const reports = useSelector(state => state.commerceReports);
  const [tabValue, setTabValue] = useState(0);
  const [filters, setFilters] = useState({
    customerId: '', dealerId: '', city: '', state: '', status: '', fromDate: '', toDate: ''
  });

  useEffect(() => {
    if (companyId) dispatch(fetchCommerceDashboard(companyId));
  }, [dispatch, companyId]);

  const currentRows = useMemo(() => {
    if (tabValue === 1) return reports.customerReport;
    if (tabValue === 2) return reports.dealerReport;
    if (tabValue === 3) return reports.outstandingReport;
    if (tabValue === 4) return reports.dealerPricingReport;
    return [];
  }, [tabValue, reports]);

  const runReport = () => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ''));
    if (tabValue === 1) dispatch(fetchCustomerReport({ companyId, params }));
    if (tabValue === 2) dispatch(fetchDealerReport({ companyId, params }));
    if (tabValue === 3) dispatch(fetchOutstandingCommerceReport({ companyId, params }));
    if (tabValue === 4) dispatch(fetchDealerPricingReport({ companyId, params }));
  };

  const fileName = ['dashboard', 'customers', 'dealers', 'outstanding', 'dealer-pricing'][tabValue];

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 800 }}>Commerce Reports & Dashboard</Typography>
      <Paper sx={{ p: 3 }}>
        <Tabs value={tabValue} onChange={(_, value) => setTabValue(value)} variant="scrollable">
          <Tab label="Dashboard" />
          <Tab label="Customers" />
          <Tab label="Dealers" />
          <Tab label="Outstanding" />
          <Tab label="Dealer Pricing" />
        </Tabs>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={2} sx={{ mb: 4 }}>
            {[
              ['Total Customers', data.metrics?.totalCustomers],
              ['Active Customers', data.metrics?.activeCustomers],
              ['Blocked Customers', data.metrics?.blockedCustomers],
              ['Total Dealers', data.metrics?.totalDealers],
              ['Active Dealers', data.metrics?.activeDealers],
              ['Outstanding', money(data.metrics?.outstandingAmount)],
              ['Overdue', money(data.metrics?.overdueAmount)],
              ['New Customers', data.metrics?.newCustomersThisMonth],
              ['New Dealers', data.metrics?.newDealersThisMonth]
            ].map(([label, value]) => (
              <Grid item xs={12} sm={6} md={4} key={label}>
                <Card><CardContent>
                  <Typography color="text.secondary">{label}</Typography>
                  <Typography variant="h5">{value || 0}</Typography>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6">Customer Growth</Typography>
                <Box sx={{ height: 280 }}><ResponsiveContainer>
                  <LineChart data={data.customerGrowth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Legend /><Line dataKey="count" name="Customers" stroke="#8884d8" /></LineChart>
                </ResponsiveContainer></Box>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6">Dealer Growth</Typography>
                <Box sx={{ height: 280 }}><ResponsiveContainer>
                  <LineChart data={data.dealerGrowth}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Legend /><Line dataKey="count" name="Dealers" stroke="#82ca9d" /></LineChart>
                </ResponsiveContainer></Box>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card><CardContent>
                <Typography variant="h6">Outstanding Trend</Typography>
                <Box sx={{ height: 280 }}><ResponsiveContainer>
                  <BarChart data={data.outstandingTrend}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis /><Tooltip /><Bar dataKey="amount" name="Outstanding" fill="#ff7300" /></BarChart>
                </ResponsiveContainer></Box>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card><CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Top Dealers</Typography>
                {(data.topDealers || []).map(item => <Typography key={item.id} variant="body2">{item.name}: {money(item.value)}</Typography>)}
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card><CardContent>
                <Typography variant="h6" sx={{ mb: 2 }}>Top Customers</Typography>
                {(data.topCustomers || []).map(item => <Typography key={item.id} variant="body2">{item.name}: {item.value} activities</Typography>)}
              </CardContent></Card>
            </Grid>
          </Grid>
        </TabPanel>

        {[1, 2, 3, 4].map(index => (
          <TabPanel key={index} value={tabValue} index={index}>
            <Grid container spacing={2} sx={{ mb: 2 }}>
              {index === 1 && <Grid item xs={12} md={2}><TextField fullWidth type="number" label="Customer ID" value={filters.customerId} onChange={e => setFilters({ ...filters, customerId: e.target.value })} /></Grid>}
              {[2, 3, 4].includes(index) && <Grid item xs={12} md={2}><TextField fullWidth type="number" label="Dealer ID" value={filters.dealerId} onChange={e => setFilters({ ...filters, dealerId: e.target.value })} /></Grid>}
              {index !== 4 && <>
                <Grid item xs={12} md={2}><TextField fullWidth label="City" value={filters.city} onChange={e => setFilters({ ...filters, city: e.target.value })} /></Grid>
                <Grid item xs={12} md={2}><TextField fullWidth label="State" value={filters.state} onChange={e => setFilters({ ...filters, state: e.target.value })} /></Grid>
                <Grid item xs={12} md={2}>
                  <TextField fullWidth select label="Status" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
                    <MenuItem value="">All</MenuItem>
                    {(index === 3 ? ['Good Standing', 'Near Limit', 'Credit Hold', 'Overdue'] : ['Active', 'Inactive', 'Blocked']).map(status => <MenuItem key={status} value={status}>{status}</MenuItem>)}
                  </TextField>
                </Grid>
              </>}
              <Grid item xs={12} md={2}><TextField fullWidth type="date" label="From" InputLabelProps={{ shrink: true }} value={filters.fromDate} onChange={e => setFilters({ ...filters, fromDate: e.target.value })} /></Grid>
              <Grid item xs={12} md={2}><TextField fullWidth type="date" label="To" InputLabelProps={{ shrink: true }} value={filters.toDate} onChange={e => setFilters({ ...filters, toDate: e.target.value })} /></Grid>
            </Grid>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <Button variant="contained" onClick={runReport}>Run Report</Button>
              <Button variant="outlined" disabled={!currentRows.length} onClick={() => exportRows(currentRows, fileName, 'xlsx')}>Excel</Button>
              <Button variant="outlined" disabled={!currentRows.length} onClick={() => exportRows(currentRows, fileName, 'csv')}>CSV</Button>
            </Box>

            <Box sx={{ overflowX: 'auto' }}>
              {index === 1 && <CustomerTable rows={currentRows} />}
              {index === 2 && <DealerTable rows={currentRows} />}
              {index === 3 && <OutstandingTable rows={currentRows} />}
              {index === 4 && <PricingTable rows={currentRows} />}
            </Box>
          </TabPanel>
        ))}
      </Paper>
    </Box>
  );
}

function CustomerTable({ rows }) {
  return <Table size="small"><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Name</TableCell><TableCell>Mobile</TableCell><TableCell>Email</TableCell><TableCell>Status</TableCell><TableCell>Created</TableCell></TableRow></TableHead>
    <TableBody>{rows.map(item => <TableRow key={item.id}><TableCell>{item.customerCode}</TableCell><TableCell>{item.customerName}</TableCell><TableCell>{item.mobile}</TableCell><TableCell>{item.email}</TableCell><TableCell>{item.status}</TableCell><TableCell>{new Date(item.createdAt).toLocaleDateString()}</TableCell></TableRow>)}</TableBody></Table>;
}

function DealerTable({ rows }) {
  return <Table size="small"><TableHead><TableRow><TableCell>Code</TableCell><TableCell>Name</TableCell><TableCell>Mobile</TableCell><TableCell>Status</TableCell><TableCell align="right">Credit Limit</TableCell><TableCell align="right">Outstanding</TableCell></TableRow></TableHead>
    <TableBody>{rows.map(item => <TableRow key={item.id}><TableCell>{item.dealerCode}</TableCell><TableCell>{item.dealerName}</TableCell><TableCell>{item.mobile}</TableCell><TableCell>{item.status}</TableCell><TableCell align="right">{money(item.creditLimit)}</TableCell><TableCell align="right">{money(item.outstandingAmount)}</TableCell></TableRow>)}</TableBody></Table>;
}

function OutstandingTable({ rows }) {
  return <Table size="small"><TableHead><TableRow><TableCell>Dealer</TableCell><TableCell align="right">Credit Limit</TableCell><TableCell align="right">Available</TableCell><TableCell align="right">Outstanding</TableCell><TableCell align="right">Overdue</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
    <TableBody>{rows.map(item => <TableRow key={item.dealerId}><TableCell>{item.dealerName}</TableCell><TableCell align="right">{money(item.creditLimit)}</TableCell><TableCell align="right">{money(item.availableCredit)}</TableCell><TableCell align="right">{money(item.outstandingAmount)}</TableCell><TableCell align="right">{money(item.overdueAmount)}</TableCell><TableCell>{item.status}</TableCell></TableRow>)}</TableBody></Table>;
}

function PricingTable({ rows }) {
  return <Table size="small"><TableHead><TableRow><TableCell>Dealer ID</TableCell><TableCell>Type</TableCell><TableCell>Product</TableCell><TableCell>Category</TableCell><TableCell align="right">Discount</TableCell><TableCell align="right">Fixed Price</TableCell></TableRow></TableHead>
    <TableBody>{rows.map(item => <TableRow key={item.id}><TableCell>{item.dealerId}</TableCell><TableCell>{item.pricingType}</TableCell><TableCell>{item.productName || '-'}</TableCell><TableCell>{item.categoryName || '-'}</TableCell><TableCell align="right">{item.discountPercentage == null ? '-' : `${item.discountPercentage}%`}</TableCell><TableCell align="right">{item.fixedPrice == null ? '-' : money(item.fixedPrice)}</TableCell></TableRow>)}</TableBody></Table>;
}

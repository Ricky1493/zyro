import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Box, Typography, Button, Card, Tabs, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Stack, Chip, Grid,
  CircularProgress, Tooltip, Divider, MenuItem, Select, FormControl, InputLabel
} from '@mui/material';
import {
  Download, Assessment, Refresh, FileDownload, CheckCircle, Calculate
} from '@mui/icons-material';
import { DashboardHeader } from '../../components/dashboard';
import { billingService } from '../../services/billingServices';

export default function BillingGstPage() {
  const { user } = useSelector(s => s.caAuth || {});
  const companyId = user?.companyId || parseInt(localStorage.getItem('companyId') || '3');

  const [tab, setTab] = useState(0); // 0: GSTR-1, 1: GSTR-3B, 2: HSN Summary
  const [loading, setLoading] = useState(false);
  const [period, setPeriod] = useState('month'); // 'today', 'month', 'quarter', 'year'

  const [gstReport, setGstReport] = useState({
    rateSummary: [],
    summary3B: { outwardTaxable: 0, outwardTax: 0, inwardTaxable: 0, eligibleItc: 0, netTaxPayable: 0 },
    hsnSummary: []
  });

  useEffect(() => {
    loadGstData();
  }, [companyId, period]);

  const getDateRange = () => {
    const now = new Date();
    if (period === 'today') {
      const todayStr = now.toISOString().split('T')[0];
      return { fromDate: todayStr, toDate: todayStr };
    }
    if (period === 'month') {
      const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const to = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      return { fromDate: from, toDate: to };
    }
    if (period === 'quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const from = new Date(now.getFullYear(), qMonth, 1).toISOString().split('T')[0];
      const to = new Date(now.getFullYear(), qMonth + 3, 0).toISOString().split('T')[0];
      return { fromDate: from, toDate: to };
    }
    // Year
    const from = `${now.getFullYear()}-04-01`;
    const to = `${now.getFullYear() + 1}-03-31`;
    return { fromDate: from, toDate: to };
  };

  const loadGstData = async () => {
    try {
      setLoading(true);
      const { fromDate, toDate } = getDateRange();
      const res = await billingService.getGstSummary(companyId, { fromDate, toDate });
      setGstReport(res.data?.data || {
        rateSummary: [],
        summary3B: { outwardTaxable: 0, outwardTax: 0, inwardTaxable: 0, eligibleItc: 0 },
        hsnSummary: []
      });
    } catch (err) {
      toast.error('Failed to load GST reports');
    } finally {
      setLoading(false);
    }
  };

  // Export JSON for GST Portal
  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(gstReport, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `GSTR_Summary_${period}_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast.success('GSTR summary exported as JSON');
  };

  const summary3B = gstReport.summary3B || {};
  const netTaxPayable = Math.max(0, (summary3B.outwardTax || 0) - (summary3B.eligibleItc || 0));

  return (
    <Box sx={{ width: '100%', boxSizing: 'border-box' }}>
      <DashboardHeader
        title="GST Reports & Tax Filing"
        subtitle="Automated GSTR-1, GSTR-3B monthly summaries, HSN summary, and tax liability registers"
        extraActions={
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<Refresh />} onClick={loadGstData}>
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<Download />}
              onClick={handleExportJson}
              sx={{ fontWeight: 700 }}
            >
              Export JSON / Excel
            </Button>
          </Stack>
        }
      />

      {/* Period Selector & Tabs */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              textColor="primary"
              indicatorColor="primary"
            >
              <Tab icon={<Assessment />} iconPosition="start" label="GSTR-1 (Outward Supplies)" sx={{ fontWeight: 700 }} />
              <Tab icon={<Calculate />} iconPosition="start" label="GSTR-3B (Net Computation)" sx={{ fontWeight: 700 }} />
              <Tab icon={<FileDownload />} iconPosition="start" label="HSN / SAC Summary" sx={{ fontWeight: 700 }} />
            </Tabs>
          </Grid>
          <Grid item xs={12} md={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Filing Period</InputLabel>
              <Select
                value={period}
                label="Filing Period"
                onChange={(e) => setPeriod(e.target.value)}
              >
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="month">This Month (Current Filing)</MenuItem>
                <MenuItem value="quarter">This Quarter</MenuItem>
                <MenuItem value="year">Current Financial Year (FY 2026-27)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Card>

      {/* ── TAB 0: GSTR-1 SUMMARY ─────────────────────────────────────────── */}
      {tab === 0 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Rate-Wise Outward Supplies Summary (Table 4, 5, 7)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Aggregated from sales invoices and POS cash sales
            </Typography>
          </Box>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell>Tax Rate (%)</TableCell>
                  <TableCell align="center">Invoices</TableCell>
                  <TableCell align="right">Taxable Value (₹)</TableCell>
                  <TableCell align="right">CGST (₹)</TableCell>
                  <TableCell align="right">SGST (₹)</TableCell>
                  <TableCell align="right">IGST (₹)</TableCell>
                  <TableCell align="right">Total Tax (₹)</TableCell>
                  <TableCell align="right">Invoice Value (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} />
                    </TableCell>
                  </TableRow>
                ) : gstReport.rateSummary.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                      No outward taxable supplies recorded for this period.
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {gstReport.rateSummary.map((r, idx) => {
                      const totalLineTax = (r.cgstAmount || 0) + (r.sgstAmount || 0) + (r.igstAmount || 0);
                      return (
                        <TableRow key={idx} hover>
                          <TableCell>
                            <Chip label={`${r.gstRate}% GST`} size="small" sx={{ fontWeight: 700, height: 22 }} />
                          </TableCell>
                          <TableCell align="center">{r.invoiceCount}</TableCell>
                          <TableCell align="right">₹{r.taxableValue?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell align="right">₹{r.cgstAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell align="right">₹{r.sgstAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell align="right">₹{r.igstAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            ₹{totalLineTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, color: 'primary.main' }}>
                            ₹{r.totalAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* ── TAB 1: GSTR-3B COMPUTATION ────────────────────────────────────── */}
      {tab === 1 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', bgcolor: '#fef2f2', border: '1px solid #fecaca' }}>
              <Typography variant="caption" fontWeight={800} color="#991b1b">
                SECTION 3.1: OUTWARD TAX LIABILITY
              </Typography>
              <Typography variant="h4" fontWeight={900} color="#b91c1c" sx={{ my: 1 }}>
                ₹{(summary3B.outwardTax || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Typography>
              <Typography variant="body2" color="#7f1d1d">
                Taxable Turn-over: ₹{(summary3B.outwardTaxable || 0).toLocaleString('en-IN')}
              </Typography>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <Typography variant="caption" fontWeight={800} color="#1e40af">
                SECTION 4: ELIGIBLE INPUT TAX CREDIT (ITC)
              </Typography>
              <Typography variant="h4" fontWeight={900} color="#2563eb" sx={{ my: 1 }}>
                ₹{(summary3B.eligibleItc || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Typography>
              <Typography variant="body2" color="#1e3a8a">
                Inward Purchase Value: ₹{(summary3B.inwardTaxable || 0).toLocaleString('en-IN')}
              </Typography>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', bgcolor: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <Typography variant="caption" fontWeight={800} color="#166534">
                SECTION 6.1: NET TAX PAYABLE IN CASH
              </Typography>
              <Typography variant="h4" fontWeight={900} color="#15803d" sx={{ my: 1 }}>
                ₹{netTaxPayable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Typography>
              <Typography variant="body2" color="#14532d">
                Net = Outward Tax Liability - Eligible ITC
              </Typography>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* ── TAB 2: HSN / SAC SUMMARY ──────────────────────────────────────── */}
      {tab === 2 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
          <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Table 12: HSN-Wise Summary of Outward Supplies
            </Typography>
          </Box>
          <TableContainer component={Paper} elevation={0}>
            <Table size="small">
              <TableHead sx={{ bgcolor: '#f8fafc', '& th': { fontWeight: 700 } }}>
                <TableRow>
                  <TableCell>HSN / SAC Code</TableCell>
                  <TableCell>UQC (Unit)</TableCell>
                  <TableCell align="right">Total Quantity</TableCell>
                  <TableCell align="right">Total Taxable Value (₹)</TableCell>
                  <TableCell align="center">Rate (%)</TableCell>
                  <TableCell align="right">CGST (₹)</TableCell>
                  <TableCell align="right">SGST (₹)</TableCell>
                  <TableCell align="right">Total Amount (₹)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={30} />
                    </TableCell>
                  </TableRow>
                ) : gstReport.hsnSummary.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: '#94a3b8' }}>
                      No HSN items recorded in this period.
                    </TableCell>
                  </TableRow>
                ) : (
                  gstReport.hsnSummary.map((h, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ fontWeight: 700 }}>{h.hsnCode || '9983'}</TableCell>
                      <TableCell>{h.unit || 'PCS'}</TableCell>
                      <TableCell align="right">{h.totalQty}</TableCell>
                      <TableCell align="right">₹{h.taxableValue?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell align="center">{h.gstRate}%</TableCell>
                      <TableCell align="right">₹{h.cgstAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell align="right">₹{h.sgstAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800 }}>
                        ₹{h.totalAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Box>
  );
}

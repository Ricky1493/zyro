import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Autocomplete, Box, Button, Card, CardContent, CircularProgress, Grid,
  MenuItem, Paper, Tab, Table, TableBody, TableCell, TableHead, TableRow,
  Tabs, TextField, Typography, Avatar, alpha
} from '@mui/material';
import { ArrowBack, AccountBalanceWallet, History, ReceiptLong, Storefront } from '@mui/icons-material';
import { fetchDealers } from '../../redux/slices/commerceDealerSlice';
import {
  addDealerLedgerEntry,
  fetchDealerCreditHistory,
  fetchDealerCreditSummary,
  fetchDealerLedger,
  fetchDealerLedgerSummary,
  updateDealerCreditLimit
} from '../../redux/slices/commerceCreditSlice';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const today = new Date().toISOString().slice(0, 10);

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

export default function DealerCreditScreen() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const companyId = useSelector(state => state.caAuth.user?.companyId);
  const { dealers = [], loading: dealersLoading } = useSelector(state => state.commerceDealer);
  const { summary, creditHistory, ledger, ledgerSummary, loading } = useSelector(state => state.commerceCredit);

  const [selectedDealer, setSelectedDealer] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [newCreditLimit, setNewCreditLimit] = useState(null);
  const [entry, setEntry] = useState({
    transactionDate: today,
    transactionType: 'Invoice',
    referenceNo: '',
    debitAmount: '',
    creditAmount: '',
    remarks: ''
  });

  useEffect(() => {
    if (companyId) dispatch(fetchDealers({ companyId, params: { page: 1, pageSize: 1000 } }));
  }, [dispatch, companyId]);

  const refreshDealer = useCallback(dealerId => {
    dispatch(fetchDealerCreditSummary({ companyId, dealerId }));
    dispatch(fetchDealerCreditHistory({ companyId, dealerId }));
    dispatch(fetchDealerLedger({ companyId, dealerId }));
    dispatch(fetchDealerLedgerSummary({ companyId, dealerId }));
  }, [dispatch, companyId]);

  useEffect(() => {
    if (companyId && selectedDealer) refreshDealer(selectedDealer.id);
  }, [companyId, selectedDealer, refreshDealer]);

  const handleUpdateLimit = async () => {
    const value = newCreditLimit ?? summary?.creditLimit;
    if (!selectedDealer || value == null || value === '') return;
    await dispatch(updateDealerCreditLimit({
      companyId,
      dealerId: selectedDealer.id,
      creditLimit: Number(value)
    })).unwrap();
    setNewCreditLimit(null);
    refreshDealer(selectedDealer.id);
  };

  const handleAddEntry = async () => {
    if (!selectedDealer) return;
    await dispatch(addDealerLedgerEntry({
      companyId,
      dealerId: selectedDealer.id,
      data: {
        ...entry,
        debitAmount: Number(entry.debitAmount || 0),
        creditAmount: Number(entry.creditAmount || 0)
      }
    })).unwrap();
    setEntry({ transactionDate: today, transactionType: 'Invoice', referenceNo: '', debitAmount: '', creditAmount: '', remarks: '' });
    refreshDealer(selectedDealer.id);
  };

  return (
    <Box sx={{ bgcolor: '#f8f9fc', minHeight: '100vh', pb: 4 }}>
      {/* ── Hero Header ── */}
      <Box sx={{
        background: `linear-gradient(135deg, #1a237e 0%, #283593 60%, #3949ab 100%)`,
        color: 'white', px: { xs: 2, md: 4 }, pt: 3, pb: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
      }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/ca/commerce/dealers')}
          sx={{ color: 'rgba(255,255,255,0.75)', mb: 2, textTransform: 'none', fontWeight: 600, '&:hover': { color: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}
        >
          Back to Network
        </Button>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: -0.5 }}>
              Dealer Ledger & Credit Limits
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Manage outstanding balances, track ledgers, and adjust distributor credit limits securely.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Content Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        
        {/* Dealer Selector */}
        <Paper sx={{ p: 3, mb: 3, borderRadius: 1, boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <Storefront sx={{ color: '#3949ab' }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }}>Select Dealer Account</Typography>
          </Box>
          <Autocomplete
            options={dealers}
            getOptionLabel={option => `${option.dealerName} (${option.dealerCode || option.mobile})`}
            value={selectedDealer}
            onChange={(_, value) => {
              setSelectedDealer(value);
              setNewCreditLimit(null);
            }}
            renderInput={params => <TextField {...params} size="small" placeholder="Search by dealer name or code..." />}
            loading={dealersLoading}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
          />
        </Paper>

        {selectedDealer && (
          <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,0.9)' }}>
              <Tabs value={tabValue} onChange={(_, value) => setTabValue(value)} sx={{ px: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' } }}>
                <Tab icon={<AccountBalanceWallet fontSize="small" sx={{ mr: 1, mb: 0 }} />} iconPosition="start" label="Credit Summary" />
                <Tab icon={<ReceiptLong fontSize="small" sx={{ mr: 1, mb: 0 }} />} iconPosition="start" label="Ledger History" />
                <Tab icon={<History fontSize="small" sx={{ mr: 1, mb: 0 }} />} iconPosition="start" label="Credit History" />
              </Tabs>
            </Box>

            <Box sx={{ p: 3, bgcolor: 'white' }}>
              <TabPanel value={tabValue} index={0}>
                {loading && !summary ? (
                  <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={32} /></Box>
                ) : (
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={3}>
                      <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: alpha('#1a237e', 0.02) }}>
                        <CardContent>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#1a237e', textTransform: 'uppercase', mb: 1 }}>Credit Limit</Typography>
                          <Typography variant="h5" sx={{ fontWeight: 800 }}>{money(summary?.creditLimit)}</Typography>
                          <Box sx={{ mt: 3, display: 'flex', gap: 1 }}>
                            <TextField size="small" type="number" placeholder="New Limit" value={newCreditLimit ?? summary?.creditLimit ?? ''} onChange={e => setNewCreditLimit(e.target.value)} sx={{ bgcolor: 'white', borderRadius: 1 }} />
                            <Button variant="contained" onClick={handleUpdateLimit} sx={{ textTransform: 'none', fontWeight: 600, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>Update</Button>
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mb: 1 }}>Outstanding</Typography>
                          <Typography variant="h4" color="error.main" sx={{ fontWeight: 800 }}>{money(summary?.outstandingAmount)}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mb: 1 }}>Overdue</Typography>
                          <Typography variant="h4" color="error.main" sx={{ fontWeight: 800 }}>{money(summary?.overdueAmount)}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Card sx={{ borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: alpha('#2e7d32', 0.04) }}>
                        <CardContent>
                          <Typography variant="body2" sx={{ fontWeight: 700, color: '#2e7d32', textTransform: 'uppercase', mb: 1 }}>Available Credit</Typography>
                          <Typography variant="h4" color="success.main" sx={{ fontWeight: 800 }}>{money(summary?.availableCredit)}</Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  </Grid>
                )}
              </TabPanel>

              <TabPanel value={tabValue} index={1}>
                <Paper sx={{ p: 3, mb: 4, borderRadius: 1, border: '1px solid', borderColor: 'divider', bgcolor: alpha('#1a237e', 0.02) }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: '#1a237e' }}>Add Manual Ledger Entry</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="date" label="Date" InputLabelProps={{ shrink: true }} value={entry.transactionDate} onChange={e => setEntry({ ...entry, transactionDate: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}>
                      <TextField fullWidth size="small" select label="Type" value={entry.transactionType} onChange={e => setEntry({ ...entry, transactionType: e.target.value })}>
                        {['Invoice', 'Payment', 'Credit Note', 'Debit Note', 'Adjustment'].map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" label="Reference No" value={entry.referenceNo} onChange={e => setEntry({ ...entry, referenceNo: e.target.value })} /></Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="number" label="Debit (Receivable)" value={entry.debitAmount} onChange={e => setEntry({ ...entry, debitAmount: e.target.value, creditAmount: '' })} /></Grid>
                    <Grid item xs={12} md={2}><TextField fullWidth size="small" type="number" label="Credit (Payment)" value={entry.creditAmount} onChange={e => setEntry({ ...entry, creditAmount: e.target.value, debitAmount: '' })} /></Grid>
                    <Grid item xs={12} md={2}><Button fullWidth sx={{ height: '100%', borderRadius: 1, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)' }} variant="contained" onClick={handleAddEntry}>Add Entry</Button></Grid>
                    <Grid item xs={12}><TextField fullWidth size="small" label="Remarks" value={entry.remarks} onChange={e => setEntry({ ...entry, remarks: e.target.value })} /></Grid>
                  </Grid>
                </Paper>

                {ledgerSummary && (
                  <Box sx={{ mb: 3, display: 'flex', gap: 4, flexWrap: 'wrap', p: 2, bgcolor: alpha('#2e7d32', 0.04), borderRadius: 1, border: '1px solid', borderColor: 'success.light' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Total Debit: <span style={{ color: '#d32f2f', fontWeight: 800, fontSize: '1.1em' }}>{money(ledgerSummary.totalDebit)}</span></Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Total Credit: <span style={{ color: '#2e7d32', fontWeight: 800, fontSize: '1.1em' }}>{money(ledgerSummary.totalCredit)}</span></Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Current Balance: <span style={{ color: '#1a237e', fontWeight: 800, fontSize: '1.1em' }}>{money(ledgerSummary.currentBalance)}</span></Typography>
                  </Box>
                )}
                <Paper sx={{ border: '1px solid', borderColor: 'divider', overflow: 'hidden', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: alpha('#1a237e', 0.04) }}>
                      <TableRow>
                        {['Date', 'Type', 'Reference', 'Remarks', 'Debit', 'Credit', 'Balance'].map((h, i) => (
                          <TableCell key={h} align={i > 3 ? 'right' : 'left'} sx={{ fontWeight: 700, py: 1.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {ledger.map(item => (
                        <TableRow key={item.ledgerId} hover>
                          <TableCell sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>{new Date(item.transactionDate).toLocaleDateString()}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{item.transactionType}</TableCell>
                          <TableCell>{item.referenceNo || '-'}</TableCell>
                          <TableCell>{item.remarks || '-'}</TableCell>
                          <TableCell align="right" sx={{ color: 'error.main', fontWeight: 600 }}>{item.debit ? money(item.debit) : '-'}</TableCell>
                          <TableCell align="right" sx={{ color: 'success.main', fontWeight: 600 }}>{item.credit ? money(item.credit) : '-'}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 800, color: '#1a237e' }}>{money(item.balance)}</TableCell>
                        </TableRow>
                      ))}
                      {!ledger.length && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>No ledger entries found.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </Paper>
              </TabPanel>

              <TabPanel value={tabValue} index={2}>
                <Paper sx={{ border: '1px solid', borderColor: 'divider', overflow: 'hidden', borderRadius: 1 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: alpha('#1a237e', 0.04) }}>
                      <TableRow>
                        {['Timestamp', 'Old Limit', 'New Limit', 'Changed By'].map((h, i) => (
                          <TableCell key={h} align={i === 1 || i === 2 ? 'right' : 'left'} sx={{ fontWeight: 700, py: 1.5 }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {creditHistory.map(item => (
                        <TableRow key={item.historyId} hover>
                          <TableCell sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>{new Date(item.changedAt).toLocaleString()}</TableCell>
                          <TableCell align="right" sx={{ color: 'text.secondary', textDecoration: 'line-through' }}>{money(item.oldCreditLimit)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#1a237e' }}>{money(item.newCreditLimit)}</TableCell>
                          <TableCell sx={{ fontWeight: 500 }}>{item.changedBy || 'System'}</TableCell>
                        </TableRow>
                      ))}
                      {!creditHistory.length && <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>No credit limit changes found.</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </Paper>
              </TabPanel>
            </Box>
          </Paper>
        )}
      </Box>
    </Box>
  );
}

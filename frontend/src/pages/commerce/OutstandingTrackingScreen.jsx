import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Box, Chip, Typography, Paper, Table, TableBody, TableCell,
  TableHead, TableRow, CircularProgress, Button, alpha
} from '@mui/material';
import { ArrowBack, TrendingDown } from '@mui/icons-material';
import { fetchOutstandingReport } from '../../redux/slices/commerceReportsSlice';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function OutstandingTrackingScreen() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const companyId = useSelector(state => state.caAuth.user?.companyId);
  const { outstandingList, loading } = useSelector(state => state.commerceReports);

  useEffect(() => {
    if (companyId) dispatch(fetchOutstandingReport(companyId));
  }, [dispatch, companyId]);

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
              Dealer Outstanding Tracking
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>
              Monitor overdue accounts, credit utilization, and ageing receivables across the network.
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Content Container ── */}
      <Box sx={{ px: { xs: 2, md: 4 }, mt: -4 }}>
        <Paper sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
          {loading ? (
            <Box sx={{ p: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <CircularProgress size={42} sx={{ color: '#1a237e' }} />
              <Typography color="text.secondary">Fetching outstanding report…</Typography>
            </Box>
          ) : (
            <Box sx={{ overflowX: 'auto', bgcolor: 'white' }}>
              <Table size="medium">
                <TableHead sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                  <TableRow>
                    {['Dealer', 'Credit Limit', 'Available Credit', 'Outstanding', 'Overdue', 'Last Payment', 'Ageing Days', 'Status'].map((h, i) => (
                      <TableCell key={h} align={i > 0 && i < 5 ? 'right' : i === 6 ? 'right' : 'left'} sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {outstandingList?.map((item, idx) => (
                    <TableRow key={item.dealerId} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), transition: 'background 0.15s' }}>
                      <TableCell>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1a237e' }}>{item.dealerName}</Typography>
                        <Typography variant="caption" color="text.secondary">{item.dealerCode}</Typography>
                      </TableCell>
                      <TableCell align="right"><Typography variant="body2">{money(item.creditLimit)}</Typography></TableCell>
                      <TableCell align="right"><Typography variant="body2" sx={{ color: 'success.main', fontWeight: 600 }}>{money(item.availableCredit)}</Typography></TableCell>
                      <TableCell align="right">
                        <Typography color="error.main" sx={{ fontWeight: 800 }}>{money(item.outstandingAmount)}</Typography>
                      </TableCell>
                      <TableCell align="right"><Typography color="error.main" sx={{ fontWeight: 600 }}>{money(item.overdueAmount)}</Typography></TableCell>
                      <TableCell sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>{item.lastPaymentDate ? new Date(item.lastPaymentDate).toLocaleDateString() : 'No payments'}</TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" sx={{ fontWeight: item.ageingDays > 30 ? 800 : 500, color: item.ageingDays > 30 ? 'error.main' : 'text.primary' }}>
                          {item.ageingDays || 0}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={item.status}
                          sx={{
                            fontWeight: 700, fontSize: '0.7rem',
                            bgcolor: item.status === 'Good Standing' ? alpha('#2e7d32', 0.1) : item.status === 'Near Limit' ? alpha('#f57c00', 0.1) : alpha('#c62828', 0.1),
                            color: item.status === 'Good Standing' ? '#2e7d32' : item.status === 'Near Limit' ? '#f57c00' : '#c62828'
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {!outstandingList?.length && (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 8 }}>
                        <TrendingDown sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                        <Typography color="text.secondary" fontWeight={600}>No outstanding records found.</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}

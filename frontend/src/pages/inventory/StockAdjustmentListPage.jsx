import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Avatar, alpha, CircularProgress } from '@mui/material';
import { Add, Build, TrendingUp, TrendingDown } from '@mui/icons-material';
import api from '../../services/api';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, color }) => (
  <Paper sx={{ flex: 1, p: 2.5, borderRadius: 3, background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`, border: `1px solid ${alpha(color, 0.18)}`, display: 'flex', alignItems: 'center', gap: 2, minWidth: 200 }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 48, height: 48 }}>{icon}</Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
    </Box>
  </Paper>
);

export default function StockAdjustmentListPage() {
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector(state => state.caAuth);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.companyId) {
      setLoading(true);
      api.get(`/companies/${user.companyId}/inventory/adjustments`)
        .then(res => setAdjustments(res.data.data.items || []))
        .catch(err => {
          console.error(err);
          toast.error("Failed to load stock adjustments");
        })
        .finally(() => setLoading(false));
    }
  }, [user]);

  const positiveAdjustments = adjustments.filter(a => a.adjustedQty > 0).length;
  const negativeAdjustments = adjustments.filter(a => a.adjustedQty < 0).length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>
      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Stock Adjustments</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Correct inventory discrepancies based on physical counts.</Typography>
        </Box>
        <Box>
          <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/ca/inventory/adjustments/new')} sx={{ borderRadius: 2.5, px: 3, textTransform: 'none', fontWeight: 700, background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)', boxShadow: 'none' }}>
            New Adjustment
          </Button>
        </Box>
      </Box>

      {/* ── Stats ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<Build />} label="Total Adjustments" value={adjustments.length} color="#3949ab" />
        <StatCard icon={<TrendingUp />} label="Positive (Gains)" value={positiveAdjustments} color="#2e7d32" />
        <StatCard icon={<TrendingDown />} label="Negative (Losses)" value={negativeAdjustments} color="#c62828" />
      </Box>

      {/* ── Data Table ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Date', 'Adjustment #', 'Warehouse', 'Product', 'Reason', 'Physical Qty', 'Adjusted Qty'].map((h, i) => (
                  <TableCell key={h} align={h.includes('Qty') ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress size={36} /><Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading adjustments…</Typography></TableCell></TableRow>
              ) : adjustments.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 8 }}><Build sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} /><Typography color="text.secondary" fontWeight={600}>No adjustments found</Typography></TableCell></TableRow>
              ) : (
                adjustments.map((a, idx) => (
                  <TableRow key={a.id} hover sx={{ bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4), '&:hover': { bgcolor: alpha('#3949ab', 0.04) }, transition: 'background 0.15s' }}>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 500 }}>{new Date(a.adjustmentDate).toLocaleDateString()}</Typography></TableCell>
                    <TableCell><Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab' }}>{a.adjustmentNumber}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{a.warehouseName}</Typography></TableCell>
                    <TableCell><Typography variant="body2" fontWeight={600}>{a.productName}</Typography></TableCell>
                    <TableCell><Typography variant="caption" color="text.secondary">{a.reason}</Typography></TableCell>
                    <TableCell align="center"><Typography variant="body2" sx={{ fontWeight: 600 }}>{a.physicalQty}</Typography></TableCell>
                    <TableCell align="center">
                      <Chip label={a.adjustedQty > 0 ? `+${a.adjustedQty}` : a.adjustedQty} size="small" sx={{ fontWeight: 700, fontSize: '0.75rem', minWidth: 50, bgcolor: a.adjustedQty > 0 ? alpha('#2e7d32', 0.1) : alpha('#c62828', 0.1), color: a.adjustedQty > 0 ? '#2e7d32' : '#c62828' }} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
}

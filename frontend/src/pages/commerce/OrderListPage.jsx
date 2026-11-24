import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchOrders, updateOrderStatus } from '../../redux/slices/commerceOrderSlice';
import {
  Box, Typography, Paper, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, IconButton, Chip, InputAdornment, TextField,
  TablePagination, MenuItem, Tooltip, Dialog, DialogContent, DialogActions,
  CircularProgress, Stack, Avatar, Fade, alpha
} from '@mui/material';
import {
  Add, Search, Visibility, Edit, Cancel, Block, Check,
  ShoppingCart, CurrencyRupee, HourglassEmpty, LocalShipping, FilterList
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';

// ── Status config ──────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  Draft:                { color: '#78909c', bg: '#eceff1', label: 'Draft' },
  New:                  { color: '#1976d2', bg: '#e3f2fd', label: 'New' },
  'Pending Approval':   { color: '#f57c00', bg: '#fff3e0', label: 'Pending Approval' },
  Approved:             { color: '#388e3c', bg: '#e8f5e9', label: 'Approved' },
  Processing:           { color: '#0288d1', bg: '#e1f5fe', label: 'Processing' },
  'Partially Dispatched': { color: '#f57c00', bg: '#fff8e1', label: 'Partially Dispatched' },
  Dispatched:           { color: '#00897b', bg: '#e0f2f1', label: 'Dispatched' },
  Delivered:            { color: '#2e7d32', bg: '#c8e6c9', label: 'Delivered' },
  Cancelled:            { color: '#c62828', bg: '#ffebee', label: 'Cancelled' },
  Rejected:             { color: '#ad1457', bg: '#fce4ec', label: 'Rejected' },
};

const StatusChip = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || { color: '#607d8b', bg: '#f5f5f5', label: status };
  return (
    <Box sx={{
      display: 'inline-flex', alignItems: 'center', gap: 0.6,
      px: 1.2, py: 0.4, borderRadius: 20,
      bgcolor: cfg.bg, color: cfg.color,
      fontSize: '0.72rem', fontWeight: 700, letterSpacing: 0.3,
      whiteSpace: 'nowrap',
    }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: cfg.color, flexShrink: 0 }} />
      {cfg.label}
    </Box>
  );
};

// ── Stat Card ──────────────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, color, sub }) => (
  <Paper sx={{
    flex: 1, p: 2.5, borderRadius: 3,
    background: `linear-gradient(135deg, ${alpha(color, 0.08)} 0%, ${alpha(color, 0.02)} 100%)`,
    border: `1px solid ${alpha(color, 0.18)}`,
    display: 'flex', alignItems: 'center', gap: 2, minWidth: 180,
  }}>
    <Avatar sx={{ bgcolor: alpha(color, 0.15), color, width: 46, height: 46 }}>
      {icon}
    </Avatar>
    <Box>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.68rem' }}>
        {label}
      </Typography>
      <Typography variant="h5" sx={{ fontWeight: 800, color, lineHeight: 1.1 }}>{value}</Typography>
      {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
    </Box>
  </Paper>
);

export default function OrderListPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const companyId = user?.companyId;
  const { orders, totalCount, loading } = useSelector(s => s.commerceOrder);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [targetStatus, setTargetStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (companyId) {
      dispatch(fetchOrders({ companyId, params: { search, status: statusFilter, orderType: typeFilter, page: page + 1, pageSize: rowsPerPage } }));
    }
  }, [dispatch, companyId, search, statusFilter, typeFilter, page, rowsPerPage]);

  const openStatusDialog = (orderId, status) => {
    setSelectedOrderId(orderId);
    setTargetStatus(status);
    setRemarks('');
    setStatusDialogOpen(true);
  };

  const handleStatusChangeSubmit = async () => {
    if (!selectedOrderId || !targetStatus) return;
    setIsSubmitting(true);
    try {
      await dispatch(updateOrderStatus({ companyId, id: selectedOrderId, status: targetStatus, remarks })).unwrap();
      toast.success(`Order ${targetStatus.toLowerCase()} successfully`);
      setStatusDialogOpen(false);
      dispatch(fetchOrders({ companyId, params: { search, status: statusFilter, orderType: typeFilter, page: page + 1, pageSize: rowsPerPage } }));
    } catch (err) {
      toast.error(err || 'Failed to update status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getOrderPartnerName = (order) =>
    order.orderType === 'Dealer Order'
      ? order.dealerName || `Dealer #${order.dealerId}`
      : order.customerName || `Customer #${order.customerId}`;

  const isDangerous = targetStatus === 'Cancelled' || targetStatus === 'Rejected';
  const dialogGradient = isDangerous
    ? 'linear-gradient(135deg, #b71c1c 0%, #e53935 100%)'
    : targetStatus === 'Approved'
    ? 'linear-gradient(135deg, #1b5e20 0%, #43a047 100%)'
    : 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)';

  // Quick stats computed from current page
  const activeOrders = orders.filter(o => !['Cancelled', 'Rejected', 'Delivered'].includes(o.orderStatus)).length;
  const totalValue = orders.reduce((s, o) => s + (o.netAmount || 0), 0);
  const pending = orders.filter(o => o.orderStatus === 'Pending Approval').length;
  const dispatched = orders.filter(o => ['Dispatched', 'Delivered'].includes(o.orderStatus)).length;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh' }}>

      {/* ── Page Header ── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>
            Sales Orders
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>
            Manage and track all your sales orders in one place
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => navigate('/ca/commerce/orders/new')}
          sx={{
            borderRadius: 2.5, px: 3, py: 1.2, textTransform: 'none', fontWeight: 700,
            background: 'linear-gradient(135deg, #1a237e 0%, #3949ab 100%)',
            boxShadow: '0 4px 16px rgba(57,73,171,0.35)',
            '&:hover': { boxShadow: '0 6px 20px rgba(57,73,171,0.45)', transform: 'translateY(-1px)' },
            transition: 'all 0.2s ease',
          }}
        >
          Create Order
        </Button>
      </Box>

      {/* ── Stats Row ── */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <StatCard icon={<ShoppingCart fontSize="small" />} label="Active Orders" value={activeOrders} color="#3949ab" />
        <StatCard icon={<CurrencyRupee fontSize="small" />} label="Total Value" value={`₹${(totalValue / 1000).toFixed(1)}K`} color="#00897b" sub="(current page)" />
        <StatCard icon={<HourglassEmpty fontSize="small" />} label="Awaiting Approval" value={pending} color="#f57c00" />
        <StatCard icon={<LocalShipping fontSize="small" />} label="Dispatched" value={dispatched} color="#2e7d32" />
      </Box>

      {/* ── Filter Bar ── */}
      <Paper sx={{ p: 2, mb: 2.5, borderRadius: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.04)', border: '1px solid', borderColor: 'divider' }}>
        <FilterList fontSize="small" sx={{ color: 'text.secondary' }} />
        <TextField
          size="small"
          placeholder="Search order no, customer, dealer…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          InputProps={{
            startAdornment: <InputAdornment position="start"><Search fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>,
            sx: { borderRadius: 2 }
          }}
          sx={{ flexGrow: 1, minWidth: 220 }}
        />
        <TextField select size="small" label="Order Type" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }} sx={{ minWidth: 170 }}>
          <MenuItem value="">All Types</MenuItem>
          <MenuItem value="Customer Order">Customer Order</MenuItem>
          <MenuItem value="Dealer Order">Dealer Order</MenuItem>
          <MenuItem value="Order On Behalf">Order On Behalf</MenuItem>
          <MenuItem value="Internal Order">Internal Order</MenuItem>
        </TextField>
        <TextField select size="small" label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} sx={{ minWidth: 170 }}>
          <MenuItem value="">All Statuses</MenuItem>
          {Object.keys(STATUS_CONFIG).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
        </TextField>
        {(search || statusFilter || typeFilter) && (
          <Button size="small" onClick={() => { setSearch(''); setStatusFilter(''); setTypeFilter(''); setPage(0); }} sx={{ borderRadius: 2, textTransform: 'none', color: 'error.main' }}>
            Clear
          </Button>
        )}
      </Paper>

      {/* ── Table ── */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider' }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #1a237e 0%, #283593 100%)' }}>
                {['Order No', 'Date', 'Type', 'Party Name', 'Payment', 'Qty', 'Net Amount', 'Status', 'Actions'].map(h => (
                  <TableCell key={h} align={['Qty', 'Net Amount'].includes(h) ? 'right' : h === 'Actions' || h === 'Status' ? 'center' : 'left'}
                    sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 700, fontSize: '0.75rem', letterSpacing: 0.5, py: 1.8, borderBottom: 'none' }}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>Loading orders…</Typography>
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                    <ShoppingCart sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                    <Typography color="text.secondary" fontWeight={600}>No orders found</Typography>
                    <Typography variant="caption" color="text.disabled">Try adjusting your filters</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order, idx) => (
                  <TableRow
                    key={order.id}
                    hover
                    sx={{
                      bgcolor: idx % 2 === 0 ? 'transparent' : alpha('#f0f4ff', 0.4),
                      cursor: 'pointer',
                      '&:hover': { bgcolor: alpha('#3949ab', 0.04) },
                      transition: 'background 0.15s ease',
                    }}
                  >
                    <TableCell onClick={() => navigate(`/ca/commerce/orders/${order.id}`)}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#3949ab', cursor: 'pointer' }}>
                        {order.orderNumber}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {new Date(order.orderDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={order.orderType === 'Customer Order' ? 'Customer' : order.orderType === 'Dealer Order' ? 'Dealer' : order.orderType}
                        size="small"
                        variant="outlined"
                        sx={{ fontSize: '0.7rem', fontWeight: 600, borderRadius: 1.5 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>{getOrderPartnerName(order)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">{order.paymentMode}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600}>{order.totalQty}</Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#1b5e20' }}>
                        ₹{order.netAmount?.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <StatusChip status={order.orderStatus} />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" justifyContent="center" spacing={0.5}>
                        <Tooltip title="View Details">
                          <IconButton size="small" onClick={() => navigate(`/ca/commerce/orders/${order.id}`)}
                            sx={{ color: '#3949ab', '&:hover': { bgcolor: alpha('#3949ab', 0.08) } }}>
                            <Visibility fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {['Draft', 'New', 'Pending Approval'].includes(order.orderStatus) && (
                          <Tooltip title="Edit Order">
                            <IconButton size="small" onClick={() => navigate(`/ca/commerce/orders/${order.id}/edit`)}
                              sx={{ color: '#0288d1', '&:hover': { bgcolor: alpha('#0288d1', 0.08) } }}>
                              <Edit fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {['New', 'Pending Approval', 'Draft'].includes(order.orderStatus) && ['Company Admin', 'Order Executive'].includes(user?.roleName) && (
                          <>
                            <Tooltip title="Approve">
                              <IconButton size="small" onClick={() => openStatusDialog(order.id, 'Approved')}
                                sx={{ color: '#2e7d32', '&:hover': { bgcolor: alpha('#2e7d32', 0.08) } }}>
                                <Check fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Reject">
                              <IconButton size="small" onClick={() => openStatusDialog(order.id, 'Rejected')}
                                sx={{ color: '#c62828', '&:hover': { bgcolor: alpha('#c62828', 0.08) } }}>
                                <Block fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </>
                        )}
                        {!['Cancelled', 'Rejected', 'Delivered', 'Dispatched'].includes(order.orderStatus) && (
                          <Tooltip title="Cancel Order">
                            <IconButton size="small" onClick={() => openStatusDialog(order.id, 'Cancelled')}
                              sx={{ color: '#e53935', '&:hover': { bgcolor: alpha('#e53935', 0.08) } }}>
                              <Cancel fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <Box sx={{ borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha('#f0f4ff', 0.3) }}>
          <TablePagination
            component="div"
            count={totalCount}
            page={page}
            onPageChange={(_, p) => setPage(p)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </Box>
      </Paper>

      {/* ── Status Dialog ── */}
      <Dialog open={statusDialogOpen} onClose={() => !isSubmitting && setStatusDialogOpen(false)} maxWidth="sm" fullWidth
        TransitionComponent={Fade}
        PaperProps={{ sx: { borderRadius: 4, overflow: 'hidden', boxShadow: '0 24px 80px rgba(0,0,0,0.18)' } }}>
        <Box sx={{ px: 3.5, pt: 3.5, pb: 2.5, background: dialogGradient, color: 'white' }}>
          <Typography variant="h6" sx={{ fontWeight: 800, mb: 0.5 }}>
            {targetStatus === 'Cancelled' ? '⛔ Cancel Order'
              : targetStatus === 'Rejected' ? '🚫 Reject Order'
              : targetStatus === 'Approved' ? '✅ Approve Order'
              : `Change Status → ${targetStatus}`}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            {isDangerous ? 'This action cannot be easily undone.' : 'Please confirm this status transition.'}
          </Typography>
        </Box>
        <DialogContent sx={{ p: 3.5 }}>
          <Typography sx={{ mb: 2.5, color: 'text.secondary' }}>
            Are you sure you want to change this order to <strong style={{ color: '#1a1a2e' }}>{targetStatus}</strong>?
          </Typography>
          <TextField
            label="Remarks (Optional)"
            fullWidth
            multiline
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            disabled={isSubmitting}
            placeholder={targetStatus === 'Cancelled' ? 'Reason for cancellation…' : 'Add notes about this status change…'}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3.5, pb: 3, gap: 1.5 }}>
          <Button onClick={() => setStatusDialogOpen(false)} disabled={isSubmitting} variant="outlined"
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 600, px: 3 }}>
            Go Back
          </Button>
          <Button
            variant="contained"
            color={isDangerous ? 'error' : 'primary'}
            onClick={handleStatusChangeSubmit}
            disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3, background: dialogGradient, boxShadow: 'none' }}
          >
            {isSubmitting ? 'Processing…' : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

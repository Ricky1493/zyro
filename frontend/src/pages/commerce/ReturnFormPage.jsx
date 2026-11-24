import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { fetchOrderDetails } from '../../redux/slices/commerceOrderSlice';
import { createReturn } from '../../redux/slices/commerceReturnSlice';
import {
  Box, Typography, Paper, Grid, Button, TextField, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, MenuItem, IconButton, Card, CardContent, CircularProgress
} from '@mui/material';
import { ArrowBack, Save, Delete } from '@mui/icons-material';
import { toast } from 'react-hot-toast';

export default function ReturnFormPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const orderIdParam = queryParams.get('orderId');

  const { user } = useSelector(state => state.caAuth);
  const companyId = user?.companyId;

  const { orderDetail, orderDetailLoading } = useSelector(state => state.commerceOrder);
  const { loading: returnSaving } = useSelector(state => state.commerceReturns);

  const [returnItems, setReturnItems] = useState([]);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (companyId && orderIdParam) {
      dispatch(fetchOrderDetails({ companyId, id: orderIdParam }));
    }
  }, [dispatch, companyId, orderIdParam]);

  useEffect(() => {
    if (orderDetail && orderDetail.id.toString() === orderIdParam) {
      // Initialize returnItems from order items
      const items = orderDetail.items.map(item => ({
        productId: item.productId,
        variantId: item.variantId,
        productName: item.productName,
        sku: item.sku,
        variantName: item.variantName,
        orderedQty: item.quantity,
        rate: item.rate,
        quantityReturned: 0,
        condition: 'Intact'
      }));
      setReturnItems(items);
    }
  }, [orderDetail, orderIdParam]);

  const handleQtyChange = (idx, value) => {
    const val = parseInt(value, 10) || 0;
    const updated = [...returnItems];
    if (val < 0) return;
    if (val > updated[idx].orderedQty) {
      toast.error(`Cannot return more than ordered quantity (${updated[idx].orderedQty})`);
      return;
    }
    updated[idx].quantityReturned = val;
    setReturnItems(updated);
  };

  const handleConditionChange = (idx, value) => {
    const updated = [...returnItems];
    updated[idx].condition = value;
    setReturnItems(updated);
  };

  const handleSubmit = async () => {
    const validItems = returnItems.filter(i => i.quantityReturned > 0);
    if (validItems.length === 0) {
      toast.error('Please specify at least one item to return.');
      return;
    }
    if (!reason.trim()) {
      toast.error('Please specify a reason for the return.');
      return;
    }

    const totalQty = validItems.reduce((sum, i) => sum + i.quantityReturned, 0);

    const payload = {
      orderId: orderDetail.id,
      reason,
      totalQty,
      items: validItems.map(i => ({
        productId: i.productId,
        variantId: i.variantId,
        quantityReturned: i.quantityReturned,
        condition: i.condition
      }))
    };

    try {
      const res = await dispatch(createReturn({ companyId, data: payload })).unwrap();
      toast.success('Return requested successfully!');
      navigate(`/ca/commerce/returns/${res.id}`);
    } catch (err) {
      toast.error(err || 'Failed to create return request');
    }
  };

  if (orderDetailLoading) {
    return <Box sx={{ p: 3 }}><Typography>Loading order details...</Typography></Box>;
  }

  if (!orderDetail) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">Order not found or no order ID specified.</Typography>
        <Button onClick={() => navigate('/ca/commerce/orders')} sx={{ mt: 2 }}>Back to Orders</Button>
      </Box>
    );
  }

  const isDealer = orderDetail.orderType === 'Dealer Order';
  const partnerName = isDealer ? orderDetail.dealerName : orderDetail.customerName;

  return (
    <Box sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, gap: 2 }}>
        <IconButton onClick={() => navigate(-1)}><ArrowBack /></IconButton>
        <Typography variant="h4" sx={{ fontWeight: 800 }}>Create Return Request</Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
            <Box sx={{ p: 2, px: 3, background: 'rgba(0,0,0,0.02)', borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary' }}>Order Information</Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box>
                  <Typography variant="caption" color="textSecondary">Order Number</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>{orderDetail.orderNumber}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="textSecondary">Party</Typography>
                  <Typography variant="body1">{partnerName}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="textSecondary">Order Status</Typography>
                  <Typography variant="body1">{orderDetail.orderStatus}</Typography>
                </Box>
                <TextField
                  fullWidth
                  label="Reason for Return"
                  multiline
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  sx={{ mt: 2 }}
                />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            <Box sx={{ p: 2, px: 3, background: 'linear-gradient(135deg, #f5f7fa 0%, #e8ecf1 100%)', borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: 'text.secondary' }}>Return Items</Typography>
            </Box>
            <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, py: 2 }}>Product</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, py: 2 }}>Ordered Qty</TableCell>
                    <TableCell align="center" sx={{ width: 120, fontWeight: 700, py: 2 }}>Return Qty</TableCell>
                    <TableCell sx={{ width: 150, fontWeight: 700, py: 2 }}>Condition</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {returnItems.map((item, idx) => (
                    <TableRow key={`${item.productId}-${item.variantId}`}>
                      <TableCell sx={{ py: 2 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>{item.productName}</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {item.sku} {item.variantName ? ` | ${item.variantName}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell align="center" sx={{ py: 2 }}>{item.orderedQty}</TableCell>
                      <TableCell align="center" sx={{ py: 2 }}>
                        <TextField
                          type="number"
                          size="small"
                          inputProps={{ min: 0, max: item.orderedQty }}
                          value={item.quantityReturned}
                          onChange={(e) => handleQtyChange(idx, e.target.value)}
                        />
                      </TableCell>
                      <TableCell sx={{ py: 2 }}>
                        <TextField
                          select
                          size="small"
                          fullWidth
                          value={item.condition}
                          onChange={(e) => handleConditionChange(idx, e.target.value)}
                        >
                          <MenuItem value="Intact">Intact</MenuItem>
                          <MenuItem value="Damaged">Damaged</MenuItem>
                          <MenuItem value="Defective">Defective</MenuItem>
                          <MenuItem value="Opened">Opened</MenuItem>
                        </TextField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ p: 3, display: 'flex', justifyContent: 'flex-end', gap: 2, borderTop: '1px solid', borderColor: 'divider', background: 'rgba(0,0,0,0.02)' }}>
              <Button onClick={() => navigate(-1)} color="inherit" variant="outlined" sx={{ borderRadius: 2 }}>Cancel</Button>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                disabled={returnSaving}
                startIcon={returnSaving ? <CircularProgress size={20} color="inherit" /> : <Save />}
                sx={{ px: 4, borderRadius: 2 }}
              >
                {returnSaving ? 'Saving...' : 'Submit Return'}
              </Button>
            </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

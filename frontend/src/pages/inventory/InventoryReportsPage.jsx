import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, alpha, CircularProgress } from '@mui/material';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { inventoryService } from '../../services/inventoryServices';
import { Assessment, WarningAmber, SwapHoriz, AccountBalanceWallet, MapsHomeWork, ConfirmationNumber, Layers } from '@mui/icons-material';

const ReportTable = ({ title, icon, rows, columns, accent = '#3949ab', loading = false }) => (
  <Paper sx={{ height: '100%', borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)', border: '1px solid', borderColor: 'divider', display: 'flex', flexDirection: 'column' }}>
    <Box sx={{ px: 2.5, py: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.5, bgcolor: alpha(accent, 0.04) }}>
      {icon && <Box sx={{ display: 'flex', color: accent }}>{icon}</Box>}
      <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1a1a2e' }}>{title}</Typography>
    </Box>
    <TableContainer sx={{ flex: 1, maxHeight: 400 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            {columns.map(col => (
              <TableCell key={col.key} align={col.align || 'left'} sx={{ bgcolor: alpha('#f8f9fc', 0.95), color: '#1a1a2e', fontWeight: 700, fontSize: '0.75rem', py: 1.5 }}>
                {col.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {loading ? (
            <TableRow><TableCell colSpan={columns.length} align="center" sx={{ py: 6 }}><CircularProgress size={30} /></TableCell></TableRow>
          ) : rows.length === 0 ? (
            <TableRow><TableCell colSpan={columns.length} align="center" sx={{ py: 6, color: 'text.secondary' }}>No data found.</TableCell></TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow key={row.id || row.productId || row.serialNumber || row.batchNumber || index} hover sx={{ '&:last-child td': { border: 0 } }}>
                {columns.map(col => (
                  <TableCell key={col.key} align={col.align || 'left'} sx={{ py: 1.2 }}>
                    <Typography variant="body2" sx={{ fontWeight: col.strong ? 700 : 500, color: col.strong ? '#1a1a2e' : 'inherit' }}>
                      {col.render ? col.render(row) : row[col.key]}
                    </Typography>
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </TableContainer>
  </Paper>
);

export default function InventoryReportsPage() {
  const { user } = useSelector(state => state.caAuth);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState({
    summary: [], lowStock: [], valuation: [], movement: [], warehouseStock: [], serials: [], batches: []
  });

  useEffect(() => {
    if (!user?.companyId) return;
    setLoading(true);
    Promise.all([
      inventoryService.getStockSummaryReport(user.companyId),
      inventoryService.getLowStockReport(user.companyId),
      inventoryService.getInventoryValuationReport(user.companyId),
      inventoryService.getStockMovementReport(user.companyId),
      inventoryService.getWarehouseStockReport(user.companyId),
      inventoryService.getSerialNumberReport(user.companyId),
      inventoryService.getBatchReport(user.companyId),
    ])
      .then(([summary, lowStock, valuation, movement, warehouseStock, serials, batches]) => {
        setReports({
          summary: summary.data.data || [],
          lowStock: lowStock.data.data || [],
          valuation: valuation.data.data || [],
          movement: movement.data.data || [],
          warehouseStock: warehouseStock.data.data || [],
          serials: serials.data.data || [],
          batches: batches.data.data || [],
        });
      })
      .catch(err => {
        console.error(err);
        toast.error("Failed to load inventory reports");
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: '#f8f9fc', minHeight: '100vh', pb: 8 }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, color: '#1a1a2e', letterSpacing: -0.5 }}>Inventory Reports</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>Comprehensive analytics and stock data across all facilities.</Typography>
      </Box>

      <Grid container spacing={4}>
        <Grid item xs={12}>
          <ReportTable
            title="Comprehensive Stock Summary"
            icon={<Assessment />} accent="#3949ab" loading={loading} rows={reports.summary}
            columns={[
              { key: 'sku', label: 'SKU', strong: true },
              { key: 'productName', label: 'Product' },
              { key: 'currentQty', label: 'Current Qty', align: 'right', strong: true },
              { key: 'reservedQty', label: 'Reserved', align: 'right' },
              { key: 'availableQty', label: 'Available', align: 'right', strong: true },
              { key: 'stockValue', label: 'Value (₹)', align: 'right', render: r => r.stockValue?.toLocaleString('en-IN') }
            ]}
          />
        </Grid>
        
        <Grid item xs={12} md={6}>
          <ReportTable
            title="Low Stock Warnings"
            icon={<WarningAmber />} accent="#e65100" loading={loading} rows={reports.lowStock}
            columns={[
              { key: 'sku', label: 'SKU' },
              { key: 'productName', label: 'Product', strong: true },
              { key: 'availableQty', label: 'Available', align: 'right', render: r => <span style={{color:'#d32f2f', fontWeight:800}}>{r.availableQty}</span> },
              { key: 'lowStockThreshold', label: 'Threshold', align: 'right' }
            ]}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <ReportTable
            title="Recent Stock Movement"
            icon={<SwapHoriz />} accent="#0288d1" loading={loading} rows={reports.movement}
            columns={[
              { key: 'movementDate', label: 'Date', render: r => r.movementDate ? new Date(r.movementDate).toLocaleDateString() : '' },
              { key: 'transactionType', label: 'Transaction Type', strong: true },
              { key: 'inQty', label: 'Inward', align: 'right', render: r => <span style={{color:'#2e7d32', fontWeight:700}}>{r.inQty > 0 ? `+${r.inQty}` : '-'}</span> },
              { key: 'outQty', label: 'Outward', align: 'right', render: r => <span style={{color:'#c62828', fontWeight:700}}>{r.outQty > 0 ? `-${r.outQty}` : '-'}</span> }
            ]}
          />
        </Grid>

        <Grid item xs={12}>
          <ReportTable
            title="Inventory Valuation"
            icon={<AccountBalanceWallet />} accent="#2e7d32" loading={loading} rows={reports.valuation}
            columns={[
              { key: 'warehouseName', label: 'Warehouse Facility', strong: true },
              { key: 'sku', label: 'SKU' },
              { key: 'productName', label: 'Product' },
              { key: 'currentQty', label: 'Total Qty', align: 'right' },
              { key: 'rate', label: 'Avg Rate (₹)', align: 'right' },
              { key: 'stockValue', label: 'Total Value (₹)', align: 'right', strong: true, render: r => r.stockValue?.toLocaleString('en-IN') }
            ]}
          />
        </Grid>

        <Grid item xs={12}>
          <ReportTable
            title="Warehouse Stock Status"
            icon={<MapsHomeWork />} accent="#673ab7" loading={loading} rows={reports.warehouseStock}
            columns={[
              { key: 'warehouseName', label: 'Facility', strong: true },
              { key: 'sku', label: 'SKU' },
              { key: 'productName', label: 'Product' },
              { key: 'currentQty', label: 'Current Qty', align: 'right' },
              { key: 'reservedQty', label: 'Reserved Qty', align: 'right' },
              { key: 'availableQty', label: 'Net Available', align: 'right', strong: true },
              { key: 'defectiveQty', label: 'Defective/Damaged', align: 'right', render: r => r.defectiveQty > 0 ? <span style={{color:'#d32f2f'}}>{r.defectiveQty}</span> : '-' }
            ]}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <ReportTable
            title="Serial Numbers Traceability"
            icon={<ConfirmationNumber />} accent="#455a64" loading={loading} rows={reports.serials}
            columns={[
              { key: 'serialNumber', label: 'Serial Number', strong: true },
              { key: 'productName', label: 'Product' },
              { key: 'warehouseName', label: 'Warehouse' },
              { key: 'status', label: 'Status' }
            ]}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <ReportTable
            title="Batch Management"
            icon={<Layers />} accent="#00838f" loading={loading} rows={reports.batches}
            columns={[
              { key: 'batchNumber', label: 'Batch ID', strong: true },
              { key: 'productName', label: 'Product' },
              { key: 'warehouseName', label: 'Warehouse' },
              { key: 'availableQty', label: 'Available Qty', align: 'right' },
              { key: 'expDate', label: 'Expiry Date', render: r => r.expDate ? new Date(r.expDate).toLocaleDateString() : '-' }
            ]}
          />
        </Grid>
      </Grid>
    </Box>
  );
}

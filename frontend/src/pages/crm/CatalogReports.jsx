import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Card, Typography, Tabs, Tab, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Chip, CircularProgress
} from '@mui/material';
import { catalogService } from '../../services/catalogServices';

const getStatusColor = (s) => s === 'Active' ? 'success' : s === 'Draft' ? 'warning' : 'default';

export default function CatalogReports() {
  const { user } = useSelector(s => s.caAuth);
  const [tab, setTab] = useState(0);
  const [data, setData] = useState({ products: [], hierarchy: [] });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!user?.companyId) return;
    setLoading(true);
    try {
      const [prodRes] = await Promise.all([
        catalogService.getAllProducts(user.companyId, { page: 1, pageSize: 1000 })
      ]);
      setData({ products: prodRes.data.data?.items || [] });
    } catch (err) {
      console.error(err);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [user]);

  // Grouped by status
  const byStatus = Object.entries(
    data.products.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([status, count]) => ({ status, count }));

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>Catalog Reports</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>Analytics and insights for your product catalog.</Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '1px solid', borderColor: 'divider', mb: 3 }}>
        <Tab label="Product Report" />
        <Tab label="Status Report" />
      </Tabs>

      {loading ? <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box> : (
        <>
          {tab === 0 && (
            <Card sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Product Report</Typography>
                <Typography variant="body2" color="textSecondary">All products with hierarchy and status.</Typography>
              </Box>
              <TableContainer>
                <Table>
                  <TableHead sx={{ bgcolor: 'background.default' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Hierarchy Path</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Created</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.products.length === 0 ? (
                      <TableRow><TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                        <Typography color="textSecondary">No products found.</Typography>
                      </TableCell></TableRow>
                    ) : data.products.map((p, i) => (
                      <TableRow key={p.id} hover>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell><Typography variant="body2" sx={{ fontFamily: 'monospace', bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: 1, fontSize: '0.8rem' }}>{p.sku}</Typography></TableCell>
                        <TableCell><Typography variant="body2" sx={{ fontWeight: 700 }}>{p.productName}</Typography></TableCell>
                        <TableCell><Typography variant="caption" color="textSecondary">{p.hierarchyPath || '—'}</Typography></TableCell>
                        <TableCell><Chip label={p.status} size="small" color={getStatusColor(p.status)} /></TableCell>
                        <TableCell><Typography variant="caption">{new Date(p.createdAt).toLocaleDateString()}</Typography></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          )}

          {tab === 1 && (
            <Card sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
              <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Product Status Report</Typography>
              </Box>
              <TableContainer>
                <Table>
                  <TableHead sx={{ bgcolor: 'background.default' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Count</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Percentage</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {byStatus.length === 0 ? (
                      <TableRow><TableCell colSpan={3} align="center" sx={{ py: 5 }}>
                        <Typography color="textSecondary">No data available.</Typography>
                      </TableCell></TableRow>
                    ) : byStatus.map(row => (
                      <TableRow key={row.status} hover>
                        <TableCell><Chip label={row.status} size="small" color={getStatusColor(row.status)} /></TableCell>
                        <TableCell><Typography variant="h6" sx={{ fontWeight: 700 }}>{row.count}</Typography></TableCell>
                        <TableCell><Typography variant="body2" color="textSecondary">{((row.count / data.products.length) * 100).toFixed(1)}%</Typography></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Card>
          )}
        </>
      )}
    </Box>
  );
}

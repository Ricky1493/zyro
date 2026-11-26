import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Button, IconButton, Chip, TextField, InputAdornment, TablePagination,
  CircularProgress, Tooltip, MenuItem, Select, FormControl, InputLabel,
  Avatar, Dialog, DialogTitle, DialogContent, DialogActions, Grid, Alert,
  Switch, FormControlLabel, LinearProgress, useTheme, alpha, Divider
} from '@mui/material';
import {
  Add, Search, Edit, Visibility, FileUpload, Download, ContentCopy,
  CheckCircle, Cancel, Inventory2, CloudUpload, Description, Receipt,
  Warning, Info, TaskAlt
} from '@mui/icons-material';
import * as XLSX from 'xlsx';
import { fetchProducts, fetchHierarchyLevels } from '../../redux/slices/catalogSlice';
import { catalogService } from '../../services/catalogServices';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:7100/api';
let BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');
if (!BASE_URL || !BASE_URL.startsWith('http')) {
  BASE_URL = 'http://localhost:5000';
}
const getImg = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  return BASE_URL + (url.startsWith('/') ? '' : '/') + url;
};

export default function ProductListPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.caAuth);
  const { products, productsTotalCount, productsLoading } = useSelector(s => s.catalog);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Bulk Import Modal State
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [detectedHeaders, setDetectedHeaders] = useState([]);
  const [previewRows, setPreviewRows] = useState([]);
  const [totalParsedRows, setTotalParsedRows] = useState(0);
  const [upsertMode, setUpsertMode] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const load = () => {
    if (user?.companyId) {
      dispatch(fetchProducts({ companyId: user.companyId, params: { search: searchTerm, status: statusFilter, page: currentPage, pageSize } }));
    }
  };

  useEffect(() => {
    load();
  }, [user, searchTerm, statusFilter, currentPage, pageSize]);

  const handleStatusToggle = async (id, currentStatus) => {
    const newStatus = currentStatus === 'Active' ? 'Inactive' : 'Active';
    try {
      await catalogService.updateProductStatus(user.companyId, id, newStatus);
      toast.success(`Product ${newStatus === 'Active' ? 'activated' : 'deactivated'}`);
      load();
    } catch { toast.error('Failed to update status'); }
  };

  const handleClone = async (id) => {
    try {
      await catalogService.cloneProduct(user.companyId, id);
      load();
      toast.success('Product cloned successfully!');
    } catch { toast.error('Failed to clone product'); }
  };

  const handleDownloadTemplate = async () => {
    try {
      const res = await catalogService.getImportTemplate(user.companyId);
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Zyro_Product_Import_Template.csv';
      a.click();
    } catch (err) {
      // Fallback CSV template
      const csv = 'SKU,Product Name,Selling Price,MRP,HSN Code,GST Rate (%),Tax Type (Exclusive/Inclusive),Status,Category,Description\n' +
        '"GAB-SA-003","Gabriel Heavy-Duty Shock Absorber (Front)",3500.00,4200.00,"87088000",18,"Exclusive","Active","Shock Absorber","Heavy-duty twin-tube shock absorber"\n' +
        '"BOS-BP-102","Bosch Performance Brake Pads Set",1850.00,2200.00,"87083000",18,"Exclusive","Active","Brake Assembly","Premium ceramic low-dust front brake pads"';
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Zyro_Product_Import_Template.csv';
      a.click();
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFile(file);
    setImportResult(null);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      if (data && data.length > 0) {
        const headers = data[0].map(h => String(h || '').trim());
        setDetectedHeaders(headers);
        const rows = data.slice(1).filter(r => r && r.length > 0 && r.some(c => c !== undefined && c !== null && String(c).trim() !== ''));
        setTotalParsedRows(rows.length);
        setPreviewRows(rows.slice(0, 5));
      }
    } catch (err) {
      console.error('Failed to parse sheet preview', err);
      toast.error('Could not preview file. Please verify file format.');
    }
  };

  const handleExecuteImport = async () => {
    if (!importFile) {
      toast.error('Please select an Excel or CSV file to import');
      return;
    }
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append('file', importFile);
      const res = await catalogService.importProducts(user.companyId, fd, upsertMode);
      const data = res.data || res;
      setImportResult(data);
      toast.success(res.message || 'Bulk import processed successfully!');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleCloseImportModal = () => {
    setImportModalOpen(false);
    setImportFile(null);
    setPreviewRows([]);
    setDetectedHeaders([]);
    setTotalParsedRows(0);
    setImportResult(null);
  };

  const handleExport = async () => {
    try {
      const res = await catalogService.exportProducts(user.companyId, { search: searchTerm, status: statusFilter });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `Products_Export_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
    } catch { toast.error('Export failed'); }
  };

  const getStatusColor = (s) => s === 'Active' ? 'success' : s === 'Draft' ? 'warning' : 'default';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Products Catalog</Typography>
          <Typography variant="body2" color="textSecondary">Manage products, pricing, GST compliance rates, and inventory.</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            color="info"
            startIcon={<Download />}
            onClick={handleDownloadTemplate}
            sx={{ borderRadius: 1 }}
          >
            Sample Template
          </Button>
          <Button
            variant="outlined"
            startIcon={<FileUpload />}
            onClick={() => setImportModalOpen(true)}
            sx={{ borderRadius: 1 }}
          >
            Bulk Import
          </Button>
          <Button
            variant="outlined"
            color="success"
            startIcon={<Download />}
            onClick={handleExport}
            sx={{ borderRadius: 1 }}
          >
            Export CSV
          </Button>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => navigate('/ca/catalog/products/new')}
            sx={{ borderRadius: 1, fontWeight: 700 }}
          >
            Add Product
          </Button>
        </Box>
      </Box>

      <Card sx={{ p: 2, mb: 3, borderRadius: 1, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small" placeholder="Search by product name, SKU, or HSN..."
          value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
          sx={{ minWidth: 280 }}
        />
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Status</InputLabel>
          <Select value={statusFilter} label="Status" onChange={e => { setStatusFilter(e.target.value); setCurrentPage(1); }}>
            <MenuItem value="">All Statuses</MenuItem>
            {['Active', 'Inactive', 'Draft'].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
          </Select>
        </FormControl>
      </Card>

      <Card sx={{ borderRadius: 1, overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.06)' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Price & GST Rate</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Hierarchy</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Created</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {productsLoading ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 5 }}><CircularProgress /></TableCell></TableRow>
              ) : products.length === 0 ? (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                  <Inventory2 sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography color="textSecondary">No products found</Typography>
                  <Button variant="contained" startIcon={<Add />} sx={{ mt: 2 }} onClick={() => navigate('/ca/catalog/products/new')}>Add First Product</Button>
                </TableCell></TableRow>
              ) : (
                products.map(p => (
                  <TableRow key={p.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        {p.primaryImageUrl ? (
                          <Box component="img" src={getImg(p.primaryImageUrl)} alt={p.productName} sx={{ width: 44, height: 44, borderRadius: 1, objectFit: 'cover' }} />
                        ) : (
                          <Avatar sx={{ width: 44, height: 44, bgcolor: alpha(theme.palette.primary.main, 0.1), color: 'primary.main', borderRadius: 1, fontSize: '1rem', fontWeight: 700 }}>
                            {p.productName?.[0] || 'P'}
                          </Avatar>
                        )}
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.productName}</Typography>
                          {p.hsnSacCode && (
                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                              HSN: <strong>{p.hsnSacCode}</strong>
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', bgcolor: 'action.hover', px: 1, py: 0.5, borderRadius: 1, fontSize: '0.8rem', fontWeight: 600 }}>
                        {p.sku}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                        ₹{Number(p.sellingPrice || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.2 }}>
                        <Chip
                          label={`GST ${p.gstRate ?? 18}%`}
                          size="small"
                          color={Number(p.gstRate) === 0 ? 'default' : 'primary'}
                          variant="outlined"
                          sx={{ fontSize: '0.65rem', height: 18, fontWeight: 700 }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {p.isTaxInclusive ? '(Incl)' : '(Excl)'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell><Typography variant="caption" color="textSecondary">{p.hierarchyPath || '—'}</Typography></TableCell>
                    <TableCell><Chip label={p.status} size="small" color={getStatusColor(p.status)} /></TableCell>
                    <TableCell><Typography variant="caption" color="textSecondary">{new Date(p.createdAt).toLocaleDateString()}</Typography></TableCell>
                    <TableCell align="right">
                      <Tooltip title={p.status === 'Active' ? 'Deactivate' : 'Activate'}>
                        <IconButton size="small" onClick={() => handleStatusToggle(p.id, p.status)}
                          sx={{ color: p.status === 'Active' ? 'success.main' : 'default' }}>
                          {p.status === 'Active' ? <CheckCircle fontSize="small" /> : <Cancel fontSize="small" />}
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Clone Product">
                        <IconButton size="small" onClick={() => handleClone(p.id)} sx={{ color: 'warning.main' }}>
                          <ContentCopy fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="View Product">
                        <IconButton size="small" onClick={() => navigate(`/ca/catalog/products/${p.id}`)} sx={{ color: 'info.main' }}>
                          <Visibility fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Edit Product">
                        <IconButton size="small" onClick={() => navigate(`/ca/catalog/products/${p.id}/edit`)}>
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={productsTotalCount || 0}
          page={currentPage - 1}
          onPageChange={(_, newPage) => setCurrentPage(newPage + 1)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => {
            setPageSize(parseInt(e.target.value, 10));
            setCurrentPage(1);
          }}
          rowsPerPageOptions={[10, 20, 50, 100]}
        />
      </Card>

      {/* ── Enterprise Bulk Product Import Modal ── */}
      <Dialog
        open={importModalOpen}
        onClose={handleCloseImportModal}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 800, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <CloudUpload color="primary" />
          Bulk Products Import Engine
        </DialogTitle>
        <DialogContent dividers>
          {/* Step 1: Template Download Banner */}
          <Alert
            severity="info"
            icon={<Description fontSize="inherit" />}
            sx={{ mb: 3 }}
            action={
              <Button color="inherit" size="small" variant="outlined" onClick={handleDownloadTemplate} sx={{ fontWeight: 700 }}>
                Download Template
              </Button>
            }
          >
            Please use the standard template format. Columns supported: <strong>SKU, Product Name, Selling Price, MRP, HSN Code, GST Rate (%), Tax Type, Status, Category</strong>.
          </Alert>

          {/* Step 2: Drag & Drop Upload Zone */}
          <Box
            component="label"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              p: 4,
              border: '2px dashed',
              borderColor: importFile ? 'success.main' : 'primary.main',
              bgcolor: importFile ? alpha(theme.palette.success.main, 0.04) : alpha(theme.palette.primary.main, 0.02),
              borderRadius: 1,
              cursor: 'pointer',
              transition: 'all 0.2s',
              textAlign: 'center',
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.06) }
            }}
          >
            <input
              type="file"
              hidden
              accept=".xlsx,.xls,.csv"
              onChange={handleFileSelect}
            />
            {importFile ? (
              <>
                <TaskAlt sx={{ fontSize: 48, color: 'success.main', mb: 1 }} />
                <Typography variant="h6" fontWeight={700} color="success.main">
                  {importFile.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {(importFile.size / 1024).toFixed(1)} KB • {totalParsedRows} data rows detected
                </Typography>
                <Button size="small" variant="text" sx={{ mt: 1, textTransform: 'none' }}>
                  Click to choose different file
                </Button>
              </>
            ) : (
              <>
                <CloudUpload sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
                <Typography variant="h6" fontWeight={700}>
                  Click or drag file to this area to upload
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                  Supports Excel (.xlsx, .xls) and CSV (.csv) up to 20MB
                </Typography>
              </>
            )}
          </Box>

          {/* Upsert Configuration */}
          <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <FormControlLabel
              control={
                <Switch
                  checked={upsertMode}
                  onChange={e => setUpsertMode(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={700}>Update existing products (Upsert Mode)</Typography>
                  <Typography variant="caption" color="text.secondary">If a product with the same SKU already exists, update its pricing, tax, and details.</Typography>
                </Box>
              }
            />
          </Box>

          {/* Step 3: Client-Side Pre-Validation Sheet Preview */}
          {previewRows.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Info fontSize="small" color="primary" />
                Sheet Preview (First {previewRows.length} of {totalParsedRows} rows)
              </Typography>
              <TableContainer sx={{ maxHeight: 200, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      {detectedHeaders.slice(0, 7).map((h, i) => (
                        <TableCell key={i} sx={{ fontWeight: 700, bgcolor: 'background.default', whiteSpace: 'nowrap' }}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {previewRows.map((row, rIdx) => (
                      <TableRow key={rIdx}>
                        {detectedHeaders.slice(0, 7).map((_, cIdx) => (
                          <TableCell key={cIdx} sx={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                            {String(row[cIdx] ?? '')}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}

          {/* Step 4: Loading Progress Bar */}
          {importing && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>
                Processing bulk product import...
              </Typography>
              <LinearProgress />
            </Box>
          )}

          {/* Step 5: Structured Execution Results */}
          {importResult && (
            <Box sx={{ mt: 3 }}>
              <Alert
                severity={importResult.failedCount > 0 && importResult.importedCount === 0 && importResult.updatedCount === 0 ? 'error' : 'success'}
                sx={{ mb: 2 }}
              >
                <Typography variant="subtitle2" fontWeight={800}>
                  Import Completed: {importResult.totalRows || totalParsedRows} Total Rows Processed
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, mt: 1, flexWrap: 'wrap' }}>
                  <Chip label={`Created: ${importResult.importedCount || 0}`} size="small" color="success" sx={{ fontWeight: 700 }} />
                  <Chip label={`Updated: ${importResult.updatedCount || 0}`} size="small" color="info" sx={{ fontWeight: 700 }} />
                  {importResult.failedCount > 0 && (
                    <Chip label={`Failed: ${importResult.failedCount}`} size="small" color="error" sx={{ fontWeight: 700 }} />
                  )}
                </Box>
              </Alert>

              {importResult.errors?.length > 0 && (
                <Box sx={{ p: 2, bgcolor: alpha(theme.palette.error.main, 0.05), borderRadius: 1, maxHeight: 140, overflowY: 'auto' }}>
                  <Typography variant="caption" fontWeight={800} color="error.main" display="block" sx={{ mb: 0.5 }}>
                    Validation Notices ({importResult.errors.length}):
                  </Typography>
                  {importResult.errors.map((err, idx) => (
                    <Typography key={idx} variant="caption" color="error" display="block">
                      • {err}
                    </Typography>
                  ))}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={handleCloseImportModal} color="inherit" disabled={importing}>
            {importResult ? 'Close' : 'Cancel'}
          </Button>
          {!importResult && (
            <Button
              variant="contained"
              onClick={handleExecuteImport}
              disabled={!importFile || importing}
              startIcon={importing ? <CircularProgress size={16} color="inherit" /> : <CloudUpload />}
              sx={{ fontWeight: 700, px: 3 }}
            >
              {importing ? 'Importing...' : 'Start Bulk Import'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}

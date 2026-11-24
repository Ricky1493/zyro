import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Grid, Typography, Button, TextField, MenuItem, Select,
  FormControl, InputLabel, IconButton, Chip, Divider, CircularProgress,
  Tabs, Tab, Alert, Switch, FormControlLabel, Autocomplete, useTheme, alpha
} from '@mui/material';
import { ArrowBack, Add, Delete, Save, CloudUpload, Receipt } from '@mui/icons-material';
import { fetchHierarchyLevels, fetchAllHierarchyNodes, fetchProductDetails, clearProductDetail } from '../../redux/slices/catalogSlice';
import { catalogService } from '../../services/catalogServices';
import { commerceConfigService } from '../../services/apiServices';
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

const STATUSES = ['Active', 'Inactive', 'Draft'];

export default function ProductFormPage() {
  const theme = useTheme();
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { hierarchyLevels, nodesByLevel, productDetail, productDetailLoading } = useSelector(s => s.catalog);
  const isEdit = !!id;

  const [tab, setTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [product, setProduct] = useState({
    sku: '',
    productName: '',
    description: '',
    smallDescription: '',
    mrp: '',
    sellingPrice: '',
    status: 'Active',
    metaTitle: '',
    metaDescription: '',
    slug: '',
    hsnSacCode: '',
    gstRate: 18,
    isTaxInclusive: false,
    isTaxExempt: false,
    trackInventory: false,
    lowStockAlerts: false,
    lowStockThreshold: 0,
    allowNegativeStock: false,
    multiWarehouse: false,
    stockReservation: false,
    batchTracking: false,
    serialTracking: false
  });
  const [selectedNodes, setSelectedNodes] = useState({}); // { [levelId]: nodeId }
  const [images, setImages] = useState([{ imageUrl: '', altText: '', isPrimary: true }]);
  const [documents, setDocuments] = useState([]);
  const [variants, setVariants] = useState([]);
  const [uploadingImg, setUploadingImg] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const [showInventoryTab, setShowInventoryTab] = useState(false);

  useEffect(() => {
    if (user?.companyId) {
      dispatch(fetchHierarchyLevels(user.companyId));
      dispatch(fetchAllHierarchyNodes(user.companyId));
      if (isEdit) {
        dispatch(fetchProductDetails({ companyId: user.companyId, id }));
      }
      commerceConfigService.get(user.companyId).then(res => {
        if (res.data?.data?.invManagement) {
          setShowInventoryTab(true);
        }
      }).catch(console.error);
    }
    return () => dispatch(clearProductDetail());
  }, [user, id]);


  // Populate form from productDetail when editing
  useEffect(() => {
    if (isEdit && productDetail?.product) {
      const p = productDetail.product;
      setProduct({
        sku: p.sku || '',
        productName: p.productName || '',
        description: p.description || '',
        smallDescription: p.smallDescription || '',
        mrp: p.mrp || '',
        sellingPrice: p.sellingPrice || '',
        status: p.status || 'Active',
        metaTitle: p.metaTitle || '',
        metaDescription: p.metaDescription || '',
        slug: p.slug || '',
        hsnSacCode: p.hsnSacCode || p.hsnCode || '',
        gstRate: p.gstRate !== undefined && p.gstRate !== null ? Number(p.gstRate) : (p.taxRate !== undefined && p.taxRate !== null ? Number(p.taxRate) : 18),
        isTaxInclusive: !!p.isTaxInclusive,
        isTaxExempt: Number(p.gstRate || p.taxRate) === 0,
        trackInventory: p.trackInventory || false,
        lowStockAlerts: p.lowStockAlerts || false,
        lowStockThreshold: p.lowStockThreshold || 0,
        allowNegativeStock: p.allowNegativeStock || false,
        multiWarehouse: p.multiWarehouse || false,
        stockReservation: p.stockReservation || false,
        batchTracking: p.batchTracking || false,
        serialTracking: p.serialTracking || false
      });
      // Populate hierarchy selections
      const nodes = {};
      productDetail.hierarchyMappings.forEach(m => { nodes[m.levelId] = m.nodeId; });
      setSelectedNodes(nodes);
      setImages(productDetail.images.length > 0 ? productDetail.images : [{ imageUrl: '', altText: '', isPrimary: true }]);
      setDocuments(productDetail.documents || []);
      setVariants(productDetail.variants || []);
    }
  }, [productDetail]);

  const handleNodeSelect = (levelId, nodeId) => {
    const activeLevels = hierarchyLevels.filter(l => l.isEnabled);
    const levelIndex = activeLevels.findIndex(l => l.id === levelId);
    const newSelected = { ...selectedNodes, [levelId]: nodeId };
    activeLevels.slice(levelIndex + 1).forEach(l => { delete newSelected[l.id]; });
    setSelectedNodes(newSelected);
  };

  const getFilteredNodes = (level, levelIndex) => {
    const allNodes = nodesByLevel[level.id] || [];
    if (levelIndex === 0) return allNodes;
    
    const activeLevels = hierarchyLevels.filter(l => l.isEnabled);
    let parentNodeId = null;
    for (let i = levelIndex - 1; i >= 0; i--) {
      const prevLevel = activeLevels[i];
      if (selectedNodes[prevLevel.id]) {
        parentNodeId = selectedNodes[prevLevel.id];
        break;
      }
    }
    
    if (!parentNodeId) return [];
    return allNodes.filter(n => n.parentId === parentNodeId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!product.productName.trim() || !product.sku.trim()) { setError('Product name and SKU are required'); return; }
    setSaving(true);
    setError('');
    try {
      const hierarchyNodeIds = Object.values(selectedNodes).filter(Boolean).map(Number);
      const request = {
        product: {
          ...product,
          mrp: parseFloat(product.mrp) || null,
          sellingPrice: parseFloat(product.sellingPrice) || null,
          gstRate: parseFloat(product.gstRate) || 0,
          isTaxInclusive: !!product.isTaxInclusive,
          hsnSacCode: product.hsnSacCode?.trim() || '',
          id: isEdit ? parseInt(id) : 0,
          companyId: user.companyId
        },
        hierarchyNodeIds,
        images: images.filter(i => i.imageUrl && i.imageUrl.trim()),
        documents: documents.filter(d => d.documentUrl && d.documentUrl.trim()),
        variants: variants.filter(v => v.attributeName && v.attributeName.trim() && v.attributeValue && v.attributeValue.trim())
      };
      await catalogService.saveProduct(user.companyId, request, isEdit ? id : null);
      navigate('/ca/catalog/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    } finally { setSaving(false); }
  };

  const handleImageUpload = async (index, file) => {
    if (!file) return;
    setUploadingImg(index);
    try {
      const res = await catalogService.uploadMedia(user.companyId, file);
      setImages(p => p.map((x, j) => j === index ? { ...x, imageUrl: res.data } : x));
    } catch (err) {
      toast.error('Failed to upload image');
    } finally {
      setUploadingImg(null);
    }
  };

  const handleDocumentUpload = async (index, file) => {
    if (!file) return;
    setUploadingDoc(index);
    try {
      const res = await catalogService.uploadMedia(user.companyId, file);
      setDocuments(p => p.map((x, j) => j === index ? { ...x, documentUrl: res.data } : x));
    } catch (err) {
      toast.error('Failed to upload document');
    } finally {
      setUploadingDoc(null);
    }
  };

  if (productDetailLoading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;

  const enabledLevels = hierarchyLevels.filter(l => l.isEnabled);

  const currentPrice = Number(product.sellingPrice || 0);
  const currentRate = Number(product.gstRate || 0);
  let taxableBase = currentPrice;
  let taxAmount = 0;
  let finalCustomerPrice = currentPrice;

  if (product.isTaxExempt) {
    taxableBase = currentPrice;
    taxAmount = 0;
    finalCustomerPrice = currentPrice;
  } else if (product.isTaxInclusive) {
    taxableBase = currentRate > 0 ? (currentPrice / (1 + (currentRate / 100))) : currentPrice;
    taxAmount = currentPrice - taxableBase;
    finalCustomerPrice = currentPrice;
  } else {
    taxableBase = currentPrice;
    taxAmount = currentPrice * (currentRate / 100);
    finalCustomerPrice = currentPrice + taxAmount;
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/catalog/products')}>Back</Button>
        <Typography variant="h5" sx={{ fontWeight: 800, flex: 1 }}>{isEdit ? 'Edit Product' : 'Add New Product'}</Typography>
        <Button type="submit" variant="contained" startIcon={saving ? <CircularProgress size={18} /> : <Save />} disabled={saving} sx={{ borderRadius: 2 }}>
          {saving ? 'Saving...' : 'Save Product'}
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tab label="Basic Info" />
        <Tab label={`Hierarchy (${Object.values(selectedNodes).filter(Boolean).length}/${enabledLevels.length})`} />
        <Tab label={`Images (${images.filter(i => i.imageUrl).length})`} />
        <Tab label={`Documents (${documents.filter(d => d.documentUrl).length})`} />
        <Tab label={`Variants (${variants.length})`} />
        {showInventoryTab && <Tab label="Inventory" />}
        <Tab label="SEO" />
      </Tabs>

      {/* Basic Info */}
      {tab === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Product Information</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField label="Product Name *" fullWidth size="small" value={product.productName}
                    onChange={e => setProduct(p => ({ ...p, productName: e.target.value }))} required />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="SKU *" fullWidth size="small" value={product.sku}
                    onChange={e => setProduct(p => ({ ...p, sku: e.target.value }))} required />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="MRP" fullWidth size="small" type="number" value={product.mrp}
                    onChange={e => setProduct(p => ({ ...p, mrp: e.target.value }))} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField label="Selling Price" fullWidth size="small" type="number" value={product.sellingPrice}
                    onChange={e => setProduct(p => ({ ...p, sellingPrice: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <TextField label="Small Description" fullWidth size="small" multiline rows={2}
                    value={product.smallDescription} onChange={e => setProduct(p => ({ ...p, smallDescription: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <TextField label="Description" fullWidth size="small" multiline rows={4}
                    value={product.description} onChange={e => setProduct(p => ({ ...p, description: e.target.value }))} />
                </Grid>
              </Grid>
            </Card>

            {/* Tax & Regulatory Compliance Card */}
            <Card sx={{ p: 3, borderRadius: 3, mt: 3, border: '1px solid', borderColor: alpha(theme.palette.primary.main, 0.2), bgcolor: alpha(theme.palette.primary.main, 0.01) }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Receipt color="primary" />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>Tax & Regulatory Compliance</Typography>
                </Box>
                <FormControlLabel
                  control={
                    <Switch
                      checked={product.isTaxExempt}
                      onChange={e => setProduct(p => ({ ...p, isTaxExempt: e.target.checked, gstRate: e.target.checked ? 0 : 18 }))}
                      color="warning"
                    />
                  }
                  label={<Typography variant="body2" fontWeight={700}>Tax Exempt Item</Typography>}
                />
              </Box>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="HSN / SAC Code"
                    fullWidth
                    size="small"
                    placeholder="e.g. 87082900 (Automotive Parts)"
                    value={product.hsnSacCode}
                    onChange={e => setProduct(p => ({ ...p, hsnSacCode: e.target.value }))}
                    helperText="Harmonized System Nomenclature code for invoicing & GST compliance"
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Tax Calculation Mode</InputLabel>
                    <Select
                      value={product.isTaxInclusive ? 'Inclusive' : 'Exclusive'}
                      label="Tax Calculation Mode"
                      onChange={e => setProduct(p => ({ ...p, isTaxInclusive: e.target.value === 'Inclusive' }))}
                    >
                      <MenuItem value="Exclusive">Exclusive (Tax added on top of Selling Price)</MenuItem>
                      <MenuItem value="Inclusive">Inclusive (Selling Price already includes Tax)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                    Applicable GST Slab Rate (%):
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    {[
                      { rate: 0, label: '0% (Exempt/Nil)' },
                      { rate: 5, label: '5% (Essential)' },
                      { rate: 12, label: '12% (Concessional)' },
                      { rate: 18, label: '18% (Standard Rate)' },
                      { rate: 28, label: '28% (Luxury/Auto)' }
                    ].map(s => (
                      <Chip
                        key={s.rate}
                        label={s.label}
                        color={Number(product.gstRate) === s.rate && !product.isTaxExempt ? 'primary' : (product.isTaxExempt && s.rate === 0 ? 'warning' : 'default')}
                        variant={(Number(product.gstRate) === s.rate && !product.isTaxExempt) || (product.isTaxExempt && s.rate === 0) ? 'filled' : 'outlined'}
                        onClick={() => setProduct(p => ({ ...p, gstRate: s.rate, isTaxExempt: s.rate === 0 }))}
                        sx={{ fontWeight: 700, cursor: 'pointer' }}
                      />
                    ))}
                    <TextField
                      size="small"
                      type="number"
                      label="Custom %"
                      value={product.gstRate}
                      disabled={product.isTaxExempt}
                      onChange={e => setProduct(p => ({ ...p, gstRate: parseFloat(e.target.value) || 0 }))}
                      sx={{ width: 120, ml: { xs: 0, sm: 1 } }}
                    />
                  </Box>
                </Grid>

                {/* Live Visual Tax Breakdown Preview */}
                <Grid item xs={12}>
                  <Box sx={{ p: 2, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.04), border: '1px dashed', borderColor: 'primary.main' }}>
                    <Typography variant="caption" color="textSecondary" fontWeight={800} textTransform="uppercase" display="block" sx={{ mb: 1.5 }}>
                      Live Tax Breakdown (Calculated from Selling Price ₹{Number(product.sellingPrice || 0).toLocaleString('en-IN')})
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">Base Taxable Value</Typography>
                        <Typography variant="body1" fontWeight={800}>
                          ₹{taxableBase.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">GST Amount ({product.gstRate}%)</Typography>
                        <Typography variant="body1" fontWeight={800} color="primary.main">
                          ₹{taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">Intra-State Split</Typography>
                        <Typography variant="body2" fontWeight={600} color="text.secondary">
                          CGST ({(product.gstRate / 2).toFixed(1)}%): ₹{(taxAmount / 2).toFixed(2)}<br/>
                          SGST ({(product.gstRate / 2).toFixed(1)}%): ₹{(taxAmount / 2).toFixed(2)}
                        </Typography>
                      </Grid>
                      <Grid item xs={6} sm={3}>
                        <Typography variant="caption" color="textSecondary">Total Final Price</Typography>
                        <Typography variant="body1" fontWeight={900} color="success.main" sx={{ fontSize: '1.1rem' }}>
                          ₹{finalCustomerPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>
              </Grid>
            </Card>
          </Grid>
          <Grid item xs={12} md={4}>
            <Card sx={{ p: 3, borderRadius: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Status</Typography>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select value={product.status} label="Status" onChange={e => setProduct(p => ({ ...p, status: e.target.value }))}>
                  {STATUSES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Hierarchy */}
      {tab === 1 && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>Hierarchy Mapping</Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
            Select the category path for this product. Cascading based on your hierarchy configuration.
          </Typography>
          {enabledLevels.length === 0 ? (
            <Alert severity="info">No hierarchy levels configured. Go to Hierarchy Config first.</Alert>
          ) : (
            <Grid container spacing={2}>
              {enabledLevels.map((level, idx) => {
                let hasClosestParent = idx === 0;
                if (!hasClosestParent) {
                  for (let i = idx - 1; i >= 0; i--) {
                    if (selectedNodes[enabledLevels[i].id]) {
                      hasClosestParent = true;
                      break;
                    }
                  }
                }
                
                return (
                  <Grid item xs={12} sm={6} md={4} key={level.id}>
                    <FormControl fullWidth size="small" sx={{ minWidth: 200 }}>
                      <InputLabel>{level.levelName}{level.isRequired ? ' *' : ''}</InputLabel>
                      <Select
                        value={selectedNodes[level.id] || ''}
                        label={`${level.levelName}${level.isRequired ? ' *' : ''}`}
                        onChange={e => handleNodeSelect(level.id, e.target.value)}
                        disabled={!hasClosestParent}
                      >
                        <MenuItem value="">— Select {level.levelName} —</MenuItem>
                        {getFilteredNodes(level, idx).map(n => <MenuItem key={n.id} value={n.id}>{n.nodeName}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                );
              })}
            </Grid>
          )}
          {Object.keys(selectedNodes).length > 0 && (
            <Box sx={{ mt: 3, p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
              <Typography variant="caption" color="textSecondary">Selected path: </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {enabledLevels.filter(l => selectedNodes[l.id]).map(l => (nodesByLevel[l.id] || []).find(n => n.id === selectedNodes[l.id])?.nodeName || '').join(' → ')}
              </Typography>
            </Box>
          )}
        </Card>
      )}

      {/* Images */}
      {tab === 2 && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Product Images</Typography>
            <Button startIcon={<Add />} onClick={() => setImages(p => [...p, { imageUrl: '', altText: '', isPrimary: false }])}>Add Image</Button>
          </Box>

          {images.map((img, i) => {
            const imgUrl = img.imageUrl || img.ImageUrl || img.image_url || '';
            const altTxt = img.altText || img.AltText || img.alt_text || 'Preview';
            return (
            <Box key={i} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'flex-start' }}>
              <Box sx={{ width: 64, height: 64, flexShrink: 0, borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'action.hover' }}>
                {imgUrl ? (
                  <img src={getImg(imgUrl)} alt={altTxt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Typography variant="caption" color="textSecondary" align="center">No<br/>Image</Typography>
                )}
              </Box>
              <Button
                component="label"
                variant="outlined"
                sx={{ flexShrink: 0, minWidth: 0, px: 2, py: 1 }}
                disabled={uploadingImg === i}
              >
                {uploadingImg === i ? <CircularProgress size={20} /> : <CloudUpload />}
                <input type="file" hidden accept="image/*" onChange={e => handleImageUpload(i, e.target.files[0])} />
              </Button>
              <TextField label="Image URL / Path" size="small" fullWidth value={imgUrl}
                onChange={e => setImages(p => p.map((x, j) => j === i ? { ...x, imageUrl: e.target.value } : x))}
                placeholder="/uploads/products/image.jpg" />
              <TextField label="Alt Text" size="small" sx={{ width: 180 }} value={altTxt}
                onChange={e => setImages(p => p.map((x, j) => j === i ? { ...x, altText: e.target.value } : x))} />
              <FormControlLabel control={<Switch checked={img.isPrimary || img.IsPrimary || false} onChange={() => setImages(p => p.map((x, j) => ({ ...x, isPrimary: j === i })))} />} label="Primary" />
              <IconButton onClick={() => setImages(p => p.filter((_, j) => j !== i))} color="error"><Delete /></IconButton>
            </Box>
            );
          })}
        </Card>
      )}

      {/* Documents */}
      {tab === 3 && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Documents & Videos</Typography>
            <Button startIcon={<Add />} onClick={() => setDocuments(p => [...p, { documentUrl: '', documentName: '', documentType: 'PDF' }])}>Add Document</Button>
          </Box>
          {documents.map((doc, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
              <TextField label="Document Name" size="small" sx={{ width: 200 }} value={doc.documentName}
                onChange={e => setDocuments(p => p.map((x, j) => j === i ? { ...x, documentName: e.target.value } : x))} />
              <Button
                component="label"
                variant="outlined"
                sx={{ flexShrink: 0, minWidth: 0, px: 2, py: 1 }}
                disabled={uploadingDoc === i}
              >
                {uploadingDoc === i ? <CircularProgress size={20} /> : <CloudUpload />}
                <input type="file" hidden onChange={e => handleDocumentUpload(i, e.target.files[0])} />
              </Button>
              <TextField label="URL / Path" size="small" fullWidth value={doc.documentUrl}
                onChange={e => setDocuments(p => p.map((x, j) => j === i ? { ...x, documentUrl: e.target.value } : x))} />
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Type</InputLabel>
                <Select value={doc.documentType} label="Type" onChange={e => setDocuments(p => p.map((x, j) => j === i ? { ...x, documentType: e.target.value } : x))}>
                  {['PDF', 'Video', 'Manual', 'Brochure', 'Other'].map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </Select>
              </FormControl>
              <IconButton onClick={() => setDocuments(p => p.filter((_, j) => j !== i))} color="error"><Delete /></IconButton>
            </Box>
          ))}
        </Card>
      )}

      {/* Variants */}
      {tab === 4 && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>Product Variants</Typography>
              <Typography variant="body2" color="textSecondary">Add variants with their own SKU, price, and stock.</Typography>
            </Box>
            <Button startIcon={<Add />} onClick={() => setVariants(p => [...p, { variantSku: '', attributeName: '', attributeValue: '', price: '', stockQuantity: 0, isActive: true }])}>
              Add Variant
            </Button>
          </Box>
          {variants.length === 0 ? (
            <Alert severity="info">No variants added. This product will be sold as a single item.</Alert>
          ) : (
            variants.map((v, i) => (
              <Box key={i} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center', p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                <TextField label="Attribute" size="small" sx={{ width: 130 }} value={v.attributeName} placeholder="Color"
                  onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, attributeName: e.target.value } : x))} />
                <TextField label="Value" size="small" sx={{ width: 130 }} value={v.attributeValue} placeholder="Red"
                  onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, attributeValue: e.target.value } : x))} />
                <TextField label="Variant SKU" size="small" sx={{ width: 160 }} value={v.variantSku}
                  onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, variantSku: e.target.value } : x))} />
                <TextField label="Price" size="small" type="number" sx={{ width: 110 }} value={v.price}
                  onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, price: e.target.value } : x))} />
                <TextField label="Stock" size="small" type="number" sx={{ width: 90 }} value={v.stockQuantity}
                  onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, stockQuantity: parseInt(e.target.value) || 0 } : x))} />
                <FormControlLabel control={<Switch checked={v.isActive} onChange={e => setVariants(p => p.map((x, j) => j === i ? { ...x, isActive: e.target.checked } : x))} />} label="Active" />
                <IconButton onClick={() => setVariants(p => p.filter((_, j) => j !== i))} color="error"><Delete /></IconButton>
              </Box>
            ))
          )}
        </Card>
      )}

      {/* Inventory */}
      {tab === 5 && showInventoryTab && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>Inventory Settings</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.trackInventory} onChange={e => setProduct(p => ({ ...p, trackInventory: e.target.checked }))} />} label="Track Inventory" />
              <Typography variant="caption" color="textSecondary" display="block">Track stock levels per product</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.lowStockAlerts} onChange={e => setProduct(p => ({ ...p, lowStockAlerts: e.target.checked }))} />} label="Low Stock Alerts" />
              <Typography variant="caption" color="textSecondary" display="block">Notify when stock falls below threshold</Typography>
              {product.lowStockAlerts && (
                <TextField label="Low Stock Threshold" size="small" type="number" sx={{ mt: 1, width: 200 }} value={product.lowStockThreshold}
                  onChange={e => setProduct(p => ({ ...p, lowStockThreshold: parseInt(e.target.value) || 0 }))} />
              )}
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.allowNegativeStock} onChange={e => setProduct(p => ({ ...p, allowNegativeStock: e.target.checked }))} />} label="Negative Stock Allowed" />
              <Typography variant="caption" color="textSecondary" display="block">Allow orders even when stock is below zero</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.multiWarehouse} onChange={e => setProduct(p => ({ ...p, multiWarehouse: e.target.checked }))} />} label="Multi Warehouse" />
              <Typography variant="caption" color="textSecondary" display="block">Support multiple warehouses and stock locations</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.stockReservation} onChange={e => setProduct(p => ({ ...p, stockReservation: e.target.checked }))} />} label="Stock Reservation" />
              <Typography variant="caption" color="textSecondary" display="block">Reserve stock during order processing</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.batchTracking} onChange={e => setProduct(p => ({ ...p, batchTracking: e.target.checked }))} />} label="Batch / Lot Tracking" />
              <Typography variant="caption" color="textSecondary" display="block">Track inventory by batch number</Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={product.serialTracking} onChange={e => setProduct(p => ({ ...p, serialTracking: e.target.checked }))} />} label="Serial Number Tracking" />
              <Typography variant="caption" color="textSecondary" display="block">Track inventory by serial number</Typography>
            </Grid>
          </Grid>
        </Card>
      )}

      {/* SEO */}
      {tab === (showInventoryTab ? 6 : 5) && (
        <Card sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>SEO Settings</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField label="Meta Title" fullWidth size="small" value={product.metaTitle}
                onChange={e => setProduct(p => ({ ...p, metaTitle: e.target.value }))} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Meta Description" fullWidth size="small" multiline rows={3} value={product.metaDescription}
                onChange={e => setProduct(p => ({ ...p, metaDescription: e.target.value }))} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Slug (URL)" fullWidth size="small" value={product.slug}
                onChange={e => setProduct(p => ({ ...p, slug: e.target.value }))}
                helperText="Leave empty to auto-generate from product name" />
            </Grid>
          </Grid>
        </Card>
      )}
    </Box>
  );
}

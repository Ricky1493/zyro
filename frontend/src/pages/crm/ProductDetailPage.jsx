import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, Grid, Typography, Button, Chip, Divider, CircularProgress,
  Avatar, Table, TableBody, TableCell, TableHead, TableRow, IconButton, Tooltip
} from '@mui/material';
import { ArrowBack, Edit, ContentCopy, CheckCircle, Cancel, Description, Image } from '@mui/icons-material';
import { fetchProductDetails, clearProductDetail } from '../../redux/slices/catalogSlice';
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

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.caAuth);
  const { productDetail, productDetailLoading } = useSelector(s => s.catalog);
  const [primaryImg, setPrimaryImg] = useState(0);

  useEffect(() => {
    if (user?.companyId) dispatch(fetchProductDetails({ companyId: user.companyId, id }));
    return () => dispatch(clearProductDetail());
  }, [user, id]);

  const handleClone = async () => {
    try {
      const res = await catalogService.cloneProduct(user.companyId, id);
      navigate(`/ca/catalog/products/${res.data.data}/edit`);
    } catch { toast.error('Failed to clone product'); }
  };

  const handleStatusToggle = async () => {
    const curr = productDetail?.product?.status;
    const newStatus = curr === 'Active' ? 'Inactive' : 'Active';
    try {
      await catalogService.updateProductStatus(user.companyId, id, newStatus);
      dispatch(fetchProductDetails({ companyId: user.companyId, id }));
    } catch { toast.error('Failed to update status'); }
  };

  if (productDetailLoading) return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;
  if (!productDetail?.product) return <Box sx={{ p: 5 }}><Typography>Product not found.</Typography></Box>;

  const { product, hierarchyMappings, images, documents, variants } = productDetail;
  const getStatusColor = (s) => s === 'Active' ? 'success' : s === 'Draft' ? 'warning' : 'default';

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/ca/catalog/products')}>Back</Button>
        <Typography variant="h5" sx={{ fontWeight: 800, flex: 1 }}>{product.productName}</Typography>
        <Button variant="outlined" startIcon={<ContentCopy />} onClick={handleClone}>Clone</Button>
        <Button variant="outlined" color={product.status === 'Active' ? 'error' : 'success'} startIcon={product.status === 'Active' ? <Cancel /> : <CheckCircle />} onClick={handleStatusToggle}>
          {product.status === 'Active' ? 'Deactivate' : 'Activate'}
        </Button>
        <Button variant="contained" startIcon={<Edit />} onClick={() => navigate(`/ca/catalog/products/${id}/edit`)}>Edit</Button>
      </Box>

      <Grid container spacing={3}>
        {/* Left: Images */}
        <Grid item xs={12} md={5}>
          {images.length > 0 ? (
            <Card sx={{ p: 2, borderRadius: 3 }}>
              <Box component="img" src={getImg(images[primaryImg]?.imageUrl || images[primaryImg]?.ImageUrl || images[primaryImg]?.image_url)} alt={product.productName}
                sx={{ width: '100%', height: 320, objectFit: 'contain', borderRadius: 2, bgcolor: 'action.hover' }} />
              {images.length > 1 && (
                <Box sx={{ display: 'flex', gap: 1, mt: 2, overflowX: 'auto' }}>
                  {images.map((img, i) => (
                    <Box key={i} component="img" src={getImg(img.imageUrl || img.ImageUrl || img.image_url)} alt={img.altText || `img-${i}`}
                      onClick={() => setPrimaryImg(i)}
                      sx={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 1, cursor: 'pointer',
                        border: i === primaryImg ? '2px solid' : '2px solid transparent', borderColor: i === primaryImg ? 'primary.main' : 'transparent' }} />
                  ))}
                </Box>
              )}
            </Card>
          ) : (
            <Card sx={{ p: 4, borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 280, bgcolor: 'action.hover' }}>
              <Box sx={{ textAlign: 'center' }}>
                <Image sx={{ fontSize: 48, color: 'text.disabled' }} />
                <Typography color="textSecondary">No images</Typography>
              </Box>
            </Card>
          )}
        </Grid>

        {/* Right: Details */}
        <Grid item xs={12} md={7}>
          <Card sx={{ p: 3, borderRadius: 3, mb: 3 }}>
            <Box sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'center' }}>
              <Chip label={product.status} color={getStatusColor(product.status)} />
              <Typography variant="body2" sx={{ fontFamily: 'monospace', bgcolor: 'action.hover', px: 1.5, py: 0.5, borderRadius: 1 }}>SKU: {product.sku}</Typography>
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>{product.productName}</Typography>
            {product.smallDescription && <Typography variant="body2" color="textSecondary" sx={{ mb: 2, fontStyle: 'italic' }}>{product.smallDescription}</Typography>}
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              {product.mrp && <Typography variant="body1" sx={{ textDecoration: 'line-through', color: 'text.disabled' }}>MRP: ₹{product.mrp}</Typography>}
              {product.sellingPrice && <Typography variant="body1" sx={{ fontWeight: 700, color: 'success.main' }}>Selling Price: ₹{product.sellingPrice}</Typography>}
            </Box>
            {product.description && <Typography variant="body1" color="textSecondary" sx={{ mb: 3, lineHeight: 1.7 }}>{product.description}</Typography>}

            {hierarchyMappings.length > 0 && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>Hierarchy Path</Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {[...hierarchyMappings].sort((a, b) => a.levelSortOrder - b.levelSortOrder).map(m => (
                    <Box key={m.id} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>{m.levelName}: </Typography>
                      <Chip label={m.nodeName} size="small" variant="outlined" color="primary" />
                    </Box>
                  ))}
                </Box>
              </>
            )}

            {(product.metaTitle || product.slug) && (
              <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>SEO</Typography>
                {product.slug && <Typography variant="body2"><strong>Slug:</strong> /{product.slug}</Typography>}
                {product.metaTitle && <Typography variant="body2"><strong>Meta Title:</strong> {product.metaTitle}</Typography>}
              </>
            )}
          </Card>

          {/* Inventory Settings */}
          {product.trackInventory && (
            <Card sx={{ p: 3, borderRadius: 3, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Inventory & Tracking</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                <Chip label="Track Inventory" color="primary" size="small" />
                {product.lowStockAlerts && <Chip label={`Low Stock Alert: ${product.lowStockThreshold}`} color="warning" size="small" />}
                {product.allowNegativeStock && <Chip label="Negative Stock Allowed" color="error" size="small" />}
                {product.multiWarehouse && <Chip label="Multi Warehouse" color="info" size="small" />}
                {product.stockReservation && <Chip label="Stock Reservation" color="secondary" size="small" />}
                {product.batchTracking && <Chip label="Batch Tracking" variant="outlined" size="small" />}
                {product.serialTracking && <Chip label="Serial Tracking" variant="outlined" size="small" />}
              </Box>
            </Card>
          )}

          {/* Documents */}
          {documents.length > 0 && (
            <Card sx={{ p: 3, borderRadius: 3, mb: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>Documents & Videos</Typography>
              {documents.map((doc, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  <Description sx={{ color: 'primary.main' }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{doc.documentName}</Typography>
                    <Typography variant="caption" color="textSecondary">{doc.documentType}</Typography>
                  </Box>
                  <Chip label={doc.documentType} size="small" />
                </Box>
              ))}
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Variants */}
      {variants.length > 0 && (
        <Card sx={{ mt: 3, borderRadius: 3 }}>
          <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Product Variants</Typography>
          </Box>
          <Table>
            <TableHead sx={{ bgcolor: 'background.default' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Attribute</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Value</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Variant SKU</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Price</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Stock</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {variants.map(v => (
                <TableRow key={v.id} hover>
                  <TableCell><Typography variant="body2" sx={{ fontWeight: 700 }}>{v.attributeName}</Typography></TableCell>
                  <TableCell><Chip label={v.attributeValue} size="small" /></TableCell>
                  <TableCell><Typography variant="caption" sx={{ fontFamily: 'monospace' }}>{v.variantSku || '—'}</Typography></TableCell>
                  <TableCell>{v.price != null ? `₹${v.price}` : '—'}</TableCell>
                  <TableCell><Chip label={v.stockQuantity ?? 0} size="small" color={v.stockQuantity > 0 ? 'success' : 'error'} /></TableCell>
                  <TableCell><Chip label={v.isActive ? 'Active' : 'Inactive'} size="small" color={v.isActive ? 'success' : 'default'} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </Box>
  );
}

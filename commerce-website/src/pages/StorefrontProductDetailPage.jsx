import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Paper, Button, Rating,
  Chip, Divider, Stack, Table, TableBody, TableCell, TableRow,
  Select, MenuItem, CircularProgress, Breadcrumbs, Link
} from '@mui/material';
import {
  ShoppingCart, Send, FlashOn, LocalShipping, Security,
  Verified, Assignment, CheckCircle, LocationOnOutlined,
  ImageNotSupported
} from '@mui/icons-material';
import { publicCommerceService } from '../services/apiServices';
import { getFullAssetUrl } from '../services/api';
import { useCart } from '../contexts/CartContext';
import StoreProductCard from '../components/StoreProductCard';
import QuickEnquiryModal from '../components/QuickEnquiryModal';
import toast from 'react-hot-toast';

export default function StorefrontProductDetailPage({ onOpenEnquiry }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState('');
  const [mainImgError, setMainImgError] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [deliveryPin] = useState(() => localStorage.getItem('deliveryPincode') || '110001');

  useEffect(() => {
    if (slug) {
      loadProductData();
      window.scrollTo(0, 0);
    }
  }, [slug]);

  const loadProductData = async () => {
    setLoading(true);
    setMainImgError(false);
    try {
      const res = await publicCommerceService.getProductDetail(1, slug);
      if (res.data?.success && res.data.data) {
        const raw = res.data.data;
        const prod = raw.product
          ? {
              ...raw.product,
              images: raw.images || [],
              hierarchyMappings: raw.hierarchyMappings || []
            }
          : raw;

        setProduct(prod);

        // If navigated via numeric ID, sync address bar to canonical product slug
        if (prod.slug && !isNaN(Number(slug)) && slug !== prod.slug) {
          try {
            window.history.replaceState(null, '', `/product/${prod.slug}`);
          } catch {}
        }

        // Pick primary image or first image from gallery or fallback
        const imgList = prod.images || [];
        const primaryImgObj = imgList.find(i => i.isPrimary) || imgList[0];
        const rawImgUrl = primaryImgObj?.imageUrl || prod.primaryImageUrl || prod.image || '';
        if (rawImgUrl) {
          const resolved = rawImgUrl.startsWith('http') ? rawImgUrl : getFullAssetUrl(rawImgUrl);
          setSelectedImage(resolved);
        } else {
          setSelectedImage('');
        }

        // Load related products
        if (prod.id) {
          const relRes = await publicCommerceService.getRelatedProducts(1, prod.id, 4);
          if (relRes.data?.success) {
            setRelatedProducts(relRes.data.items || relRes.data.data?.items || relRes.data.data || []);
          }
        }
      } else {
        setProduct(null);
      }
    } catch (err) {
      console.error('Failed to load product detail', err);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    const itemToAdd = {
      ...product,
      primaryImageUrl: selectedImage || product.primaryImageUrl || (product.images?.[0]?.imageUrl)
    };
    addToCart(itemToAdd, quantity);
    toast.success(`Added ${quantity} item(s) to your cart!`, {
      icon: '🛒',
      style: { borderRadius: '10px', background: '#1e293b', color: '#fff' }
    });
  };

  const handleBuyNow = () => {
    if (!product) return;
    const itemToAdd = {
      ...product,
      primaryImageUrl: selectedImage || product.primaryImageUrl || (product.images?.[0]?.imageUrl)
    };
    addToCart(itemToAdd, quantity);
    navigate('/checkout');
  };

  if (loading) {
    return (
      <Box sx={{ py: 16, textAlign: 'center', bgcolor: '#eaeded', minHeight: '100vh' }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Loading Gabriel product details…</Typography>
      </Box>
    );
  }

  if (!product) {
    return (
      <Box sx={{ py: 12, textAlign: 'center', bgcolor: '#eaeded', minHeight: '100vh' }}>
        <Paper elevation={0} sx={{ maxWidth: 500, mx: 'auto', p: 4, borderRadius: 2 }}>
          <Typography variant="h6" fontWeight={800} color="#0f172a" gutterBottom>
            Product Not Found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            The product you are looking for is either discontinued or unavailable.
          </Typography>
          <Button variant="contained" onClick={() => navigate('/shop')} sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700 }}>
            Browse All Products
          </Button>
        </Paper>
      </Box>
    );
  }

  const sellingPrice = Number(product.sellingPrice || 0);
  const mrp = Number(product.mrp || sellingPrice || 0);
  const discountPercent = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;
  const savings = Math.max(0, mrp - sellingPrice);
  const ratingValue = Number(product.rating || (3.5 + ((product.id * 7) % 15) / 10).toFixed(1));
  const reviewCount = Number(product.reviewCount || ((product.id * 17) % 250 + 24));

  const rawImageList = product.images && product.images.length > 0
    ? product.images.map(img => (typeof img === 'string' ? img : img.imageUrl)).filter(Boolean)
    : (selectedImage ? [selectedImage] : []);

  const imageList = rawImageList.map(url => (url.startsWith('http') ? url : getFullAssetUrl(url)));

  return (
    <Box sx={{ bgcolor: '#ffffff', minHeight: '100vh', py: 3 }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
        
        {/* Breadcrumbs */}
        <Breadcrumbs sx={{ fontSize: '0.85rem', mb: 3 }}>
          <Link onClick={() => navigate('/')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Gabriel Store
          </Link>
          <Link onClick={() => navigate('/shop')} sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Automotive Spares
          </Link>
          {product.hierarchyMappings?.map((hm, idx) => (
            <Link
              key={idx}
              onClick={() => navigate(`/shop?node=${hm.nodeId}`)}
              sx={{ color: '#007185', cursor: 'pointer', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              {hm.nodeName}
            </Link>
          ))}
          <Typography color="text.primary" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
            {product.productName}
          </Typography>
        </Breadcrumbs>

        {/* ── 3-Column PDP Layout (CSS Grid) ── */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '4.2fr 4.8fr 3fr' },
          gap: { xs: 3, md: 4 },
          alignItems: 'start'
        }}>
          
          {/* Column 1: Multi-Image Gallery */}
          <Box sx={{ position: { md: 'sticky' }, top: 20 }}>
            <Box
              sx={{
                width: '100%',
                height: { xs: 320, sm: 380, md: 420 },
                p: 2,
                bgcolor: '#f8fafc',
                borderRadius: 2,
                border: '1px solid #e2e8f0',
                mb: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden'
              }}
            >
              {selectedImage && !mainImgError ? (
                <Box
                  component="img"
                  src={selectedImage}
                  alt={product.productName}
                  onError={() => setMainImgError(true)}
                  sx={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    transition: 'transform 0.2s ease',
                    '&:hover': { transform: 'scale(1.03)' }
                  }}
                />
              ) : (
                <Box sx={{ textAlign: 'center', color: '#94a3b8' }}>
                  <ImageNotSupported sx={{ fontSize: 56, color: '#cbd5e1', mb: 1 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700, color: '#64748b' }}>
                    No Image Available
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                    {product.sku || 'Gabriel Genuine OEM Part'}
                  </Typography>
                </Box>
              )}
            </Box>

            {/* Thumbnails */}
            {imageList.length > 1 && (
              <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1 }}>
                {imageList.map((imgUrl, i) => (
                  <Box
                    key={i}
                    onClick={() => {
                      setSelectedImage(imgUrl);
                      setMainImgError(false);
                    }}
                    sx={{
                      width: 68,
                      height: 68,
                      flexShrink: 0,
                      p: 0.5,
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      border: selectedImage === imgUrl ? '2px solid #0284c7' : '1px solid #cbd5e1',
                      bgcolor: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      transition: 'all 0.15s ease',
                      '&:hover': { borderColor: '#0284c7' }
                    }}
                  >
                    <Box
                      component="img"
                      src={imgUrl}
                      alt={`Thumb ${i + 1}`}
                      sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </Box>
                ))}
              </Box>
            )}
          </Box>

          {/* Column 2: Center Product Details */}
          <Box sx={{ pr: { lg: 2 } }}>
            <Typography variant="caption" sx={{ color: '#007185', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Brand: Gabriel India OEM
            </Typography>
            <Typography variant="h5" fontWeight={800} color="#0f172a" sx={{ lineHeight: 1.3, mt: 0.5, mb: 1.5 }}>
              {product.productName}
            </Typography>

            {/* Rating & Part Number */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              <Rating value={ratingValue} precision={0.5} size="small" readOnly sx={{ color: '#ffa41c' }} />
              <Typography variant="body2" sx={{ color: '#007185', fontWeight: 600 }}>
                {reviewCount} ratings
              </Typography>
              <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
              <Typography variant="caption" color="text.secondary">
                Part #: <strong style={{ color: '#0f172a' }}>{product.sku || 'GAB-OEM-01'}</strong>
              </Typography>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Price Box */}
            <Box sx={{ mb: 2 }}>
              {discountPercent > 0 && (
                <Chip label={`-${discountPercent}% Deal`} size="small" sx={{ bgcolor: '#cc0c39', color: '#fff', fontWeight: 800, mb: 1, borderRadius: 0.5 }} />
              )}
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                <Typography variant="h4" fontWeight={900} color="#0f172a">
                  ₹{sellingPrice.toLocaleString('en-IN')}
                </Typography>
                {mrp > sellingPrice && (
                  <Typography variant="body2" sx={{ color: '#64748b', textDecoration: 'line-through' }}>
                    M.R.P.: ₹{mrp.toLocaleString('en-IN')}
                  </Typography>
                )}
              </Box>
              {savings > 0 && (
                <Typography variant="caption" fontWeight={700} color="#16a34a" sx={{ display: 'block', mt: 0.5 }}>
                  You Save: ₹{savings.toLocaleString('en-IN')} ({discountPercent}%)
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                Inclusive of all taxes · 18% GST invoice provided
              </Typography>
            </Box>

            {/* Promotional Offer Box */}
            <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2, mb: 3 }}>
              <Typography variant="subtitle2" fontWeight={800} color="#0284c7" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <FlashOn fontSize="small" /> Special Offers & Discounts
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                • <strong>Razorpay Instant Discount</strong>: 5% extra discount up to ₹100 via UPI on checkout.
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                • <strong>Bulk Tier Pricing</strong>: Inquire for volume order discounts of 10+ units.
              </Typography>
            </Paper>

            {/* About this item */}
            <Typography variant="subtitle1" fontWeight={800} color="#0f172a" sx={{ mb: 1.5 }}>
              About this item
            </Typography>
            <Typography variant="body2" color="#334155" sx={{ lineHeight: 1.7, mb: 3 }}>
              {product.description || product.smallDescription || 'Engineered by Gabriel India, the pioneer of ride control products in India. Manufactured with high-strength alloy materials, fatigue-resistant springs, and advanced hydraulic damping for unmatched stability, durability, and driver comfort.'}
            </Typography>

            {/* Technical Specs Table */}
            <Table size="small" sx={{ mb: 3, border: '1px solid #e2e8f0', borderRadius: 1 }}>
              <TableBody>
                <TableRow><TableCell sx={{ fontWeight: 700, width: 140, bgcolor: '#f8fafc' }}>Manufacturer</TableCell><TableCell>Gabriel India Limited</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc' }}>OEM Part No.</TableCell><TableCell>{product.sku || 'GAB-OEM-01'}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc' }}>Unit Type</TableCell><TableCell>{product.baseUnit || 'PCS'}</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc' }}>Warranty</TableCell><TableCell>1 Year Manufacturer Warranty against defects</TableCell></TableRow>
                <TableRow><TableCell sx={{ fontWeight: 700, bgcolor: '#f8fafc' }}>Genuine Assurance</TableCell><TableCell>100% Gabriel OEM Sealed Box</TableCell></TableRow>
              </TableBody>
            </Table>
          </Box>

          {/* Column 3: Sticky Buy Box */}
          <Box>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                bgcolor: '#ffffff',
                border: '1px solid #d5d9d9',
                borderRadius: 2,
                position: { lg: 'sticky' },
                top: 20
              }}
            >
              <Typography variant="h5" fontWeight={900} color="#0f172a" sx={{ mb: 1 }}>
                ₹{sellingPrice.toLocaleString('en-IN')}
              </Typography>

              <Typography variant="body2" sx={{ color: '#16a34a', display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 700, mb: 1 }}>
                <CheckCircle sx={{ fontSize: 18 }} /> In Stock
              </Typography>

              {/* Deliver to pin */}
              <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <LocationOnOutlined sx={{ fontSize: 16, color: '#64748b' }} />
                <Typography variant="caption" color="text.secondary">
                  Deliver to <strong>India {deliveryPin}</strong>
                </Typography>
              </Box>

              {/* Quantity selector */}
              <Box sx={{ mb: 2.5 }}>
                <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', mb: 0.5 }}>
                  Quantity:
                </Typography>
                <Select
                  size="small"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  sx={{ width: 90, height: 36, borderRadius: 1 }}
                >
                  {[1, 2, 3, 4, 5, 10].map(q => (
                    <MenuItem key={q} value={q}>{q}</MenuItem>
                  ))}
                </Select>
              </Box>

              {/* 1. Add to Cart */}
              <Button
                fullWidth
                variant="contained"
                startIcon={<ShoppingCart />}
                onClick={handleAddToCart}
                sx={{
                  bgcolor: '#ffd814',
                  color: '#0f172a',
                  fontWeight: 700,
                  py: 1.1,
                  borderRadius: 5,
                  boxShadow: 'none',
                  border: '1px solid #fcd200',
                  textTransform: 'none',
                  mb: 1.5,
                  '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
                }}
              >
                Add to Cart
              </Button>

              {/* 2. Buy Now */}
              <Button
                fullWidth
                variant="contained"
                startIcon={<FlashOn />}
                onClick={handleBuyNow}
                sx={{
                  bgcolor: '#ffa41c',
                  color: '#0f172a',
                  fontWeight: 700,
                  py: 1.1,
                  borderRadius: 5,
                  boxShadow: 'none',
                  border: '1px solid #ff8f00',
                  textTransform: 'none',
                  mb: 2,
                  '&:hover': { bgcolor: '#fa8900', boxShadow: 'none' }
                }}
              >
                Buy Now
              </Button>

              <Divider sx={{ my: 1.5 }}>
                <Typography variant="caption" color="text.secondary">OR B2B WHOLESALE</Typography>
              </Divider>

              {/* 3. Send Enquiry / Bulk Quote */}
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Send />}
                onClick={() => setEnquiryModalOpen(true)}
                sx={{
                  borderColor: '#0284c7',
                  color: '#0284c7',
                  fontWeight: 700,
                  py: 0.9,
                  borderRadius: 5,
                  textTransform: 'none',
                  mb: 2.5,
                  '&:hover': { bgcolor: '#f0f9ff', borderColor: '#0369a1' }
                }}
              >
                Request Bulk Quote / Enquiry
              </Button>

              {/* Trust Metadata */}
              <Stack spacing={0.8} sx={{ pt: 1, borderTop: '1px solid #e2e8f0' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Ships from</Typography>
                  <Typography variant="caption" fontWeight={600}>Gabriel Warehouse</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Sold by</Typography>
                  <Typography variant="caption" fontWeight={600}>Gabriel India Automotive</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Payment</Typography>
                  <Typography variant="caption" fontWeight={600} color="#0284c7">Razorpay Secure</Typography>
                </Box>
              </Stack>
            </Paper>
          </Box>

        </Box>

        {/* ── Related Products ── */}
        {relatedProducts.length > 0 && (
          <Box sx={{ mt: 8 }}>
            <Typography variant="h5" fontWeight={800} color="#0f172a" sx={{ mb: 3 }}>
              Customers Who Viewed This Also Bought
            </Typography>
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(1, minmax(0, 1fr))',
                sm: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(3, minmax(0, 1fr))',
                lg: 'repeat(4, minmax(0, 1fr))'
              },
              gap: 2.5
            }}>
              {relatedProducts.map((rel) => (
                <StoreProductCard key={rel.id} product={rel} onOpenEnquiry={() => setEnquiryModalOpen(true)} />
              ))}
            </Box>
          </Box>
        )}

      </Container>

      {/* Quick Enquiry Modal */}
      <QuickEnquiryModal
        open={enquiryModalOpen}
        onClose={() => setEnquiryModalOpen(false)}
        product={product}
        companyId={1}
      />
    </Box>
  );
}

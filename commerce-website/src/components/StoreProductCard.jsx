import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Card, CardContent, Typography, Box, Button,
  Rating, Chip, IconButton
} from '@mui/material';
import {
  ShoppingCart, Send, LocalShipping, Verified, ImageNotSupported,
  Favorite, FavoriteBorder, Business
} from '@mui/icons-material';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';
import { getFullAssetUrl } from '../services/api';
import toast from 'react-hot-toast';

export default function StoreProductCard({ product, onOpenEnquiry, badgeLabel }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { customer } = useCustomerAuth();
  const { config, branding } = useSelector((state) => state.company || {});

  const [imgError, setImgError] = useState(false);

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';

  const rawImage = product.primaryImageUrl || product.image;
  const hasValidImage = Boolean(rawImage && rawImage.trim() && !imgError);
  const resolvedImgUrl = hasValidImage ? (rawImage.startsWith('http') ? rawImage : getFullAssetUrl(rawImage)) : null;

  const sellingPrice = Number(product.sellingPrice || product.price || 0);
  const mrp = Number(product.mrp || sellingPrice || 0);
  const discountPercent = mrp > sellingPrice ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  // Dealer specific pricing
  const isDealer = customer?.userType === 'Dealer';
  const dealerPrice = Number(product.dealerPrice || product.dealer_price || 0);
  const hasDealerPrice = isDealer && config?.dlrDealerPricing && dealerPrice > 0;
  
  const ratingValue = Number(product.rating || (3.5 + ((product.id * 7) % 15) / 10).toFixed(1));
  const reviewCount = Number(product.reviewCount || ((product.id * 17) % 250 + 24));

  const handleAddToCart = (e) => {
    e.stopPropagation();
    const finalProd = hasDealerPrice ? { ...product, price: dealerPrice, sellingPrice: dealerPrice } : product;
    addToCart(finalProd, 1);
    toast.success(`Added ${product.productName.slice(0, 24)}… to Cart!`, {
      icon: '🛒',
      style: { borderRadius: '10px', background: '#1e293b', color: '#fff' }
    });
  };

  const handleEnquiryClick = (e) => {
    e.stopPropagation();
    if (onOpenEnquiry) onOpenEnquiry(product);
  };

  const productUrl = `/product/${product.slug || product.id}`;

  return (
    <Card
      elevation={0}
      onClick={() => navigate(productUrl)}
      sx={{
        height: '100%',
        width: '100%',
        maxWidth: 320,
        mx: 'auto',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 2,
        cursor: 'pointer',
        transition: 'all 0.2s ease-in-out',
        position: 'relative',
        '&:hover': {
          borderColor: '#cbd5e1',
          boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
          transform: 'translateY(-2px)'
        }
      }}
    >
      {/* Wishlist Heart Toggle (Configurable) */}
      {config?.custWishlist !== false && (
        <IconButton
          size="small"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product);
          }}
          sx={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 2,
            bgcolor: 'rgba(255,255,255,0.92)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            '&:hover': { bgcolor: '#ffffff', transform: 'scale(1.1)' }
          }}
        >
          {isInWishlist(product.id || product.productId) ? (
            <Favorite sx={{ fontSize: 19, color: '#ef4444' }} />
          ) : (
            <FavoriteBorder sx={{ fontSize: 19, color: '#94a3b8' }} />
          )}
        </IconButton>
      )}

      {/* Best Seller / Deal / Custom Badge */}
      {badgeLabel ? (
        <Box sx={{ position: 'absolute', top: 10, left: 10, zIndex: 1 }}>
          <Chip
            label={badgeLabel}
            size="small"
            sx={{
              bgcolor: '#10b981',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.72rem',
              height: 22,
              borderRadius: 0.5
            }}
          />
        </Box>
      ) : discountPercent >= 20 ? (
        <Box sx={{ position: 'absolute', top: 10, left: 10, zIndex: 1 }}>
          <Chip
            label={`${discountPercent}% OFF`}
            size="small"
            sx={{
              bgcolor: '#cc0c39',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.72rem',
              height: 22,
              borderRadius: 0.5
            }}
          />
        </Box>
      ) : (
        <Box sx={{ position: 'absolute', top: 10, left: 10, zIndex: 1 }}>
          <Chip
            icon={<Verified sx={{ fontSize: 13, color: '#0284c7 !important' }} />}
            label="OEM Genuine"
            size="small"
            sx={{
              bgcolor: '#f0f9ff',
              color: '#0284c7',
              fontWeight: 700,
              fontSize: '0.7rem',
              height: 22,
              border: '1px solid #bae6fd'
            }}
          />
        </Box>
      )}

      {/* Product Image */}
      <Box sx={{ p: 2, pb: 1, textAlign: 'center', bgcolor: '#fbfcfd', height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {resolvedImgUrl ? (
          <Box
            component="img"
            src={resolvedImgUrl}
            alt={product.productName}
            loading="lazy"
            onError={() => setImgError(true)}
            sx={{
              maxWidth: '100%',
              maxHeight: 175,
              width: 'auto',
              height: 'auto',
              objectFit: 'contain',
              transition: 'transform 0.3s ease',
              '&:hover': { transform: 'scale(1.04)' }
            }}
          />
        ) : (
          <Box
            sx={{
              width: '100%',
              height: 175,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: '#f8fafc',
              borderRadius: 1.5,
              border: '1px dashed #cbd5e1',
              color: '#94a3b8',
              p: 1.5,
              textAlign: 'center'
            }}
          >
            <ImageNotSupported sx={{ fontSize: 44, color: '#94a3b8', mb: 0.8, opacity: 0.8 }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.78rem', letterSpacing: 0.2 }}>
              No Image Available
            </Typography>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.68rem', mt: 0.2 }}>
              {product.sku || 'Gabriel Genuine Part'}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Card Content */}
      <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Title */}
        <Typography
          variant="subtitle2"
          sx={{
            fontWeight: 600,
            color: '#0f172a',
            lineHeight: 1.35,
            mb: 0.8,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            minHeight: 40,
            '&:hover': { color: '#007185' }
          }}
        >
          {product.productName}
        </Typography>

        {/* Rating */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1 }}>
          <Rating value={ratingValue} precision={0.5} size="small" readOnly sx={{ fontSize: '0.95rem', color: '#ffa41c' }} />
          <Typography variant="caption" sx={{ color: '#007185', fontWeight: 600 }}>
            {reviewCount}
          </Typography>
        </Box>

        {/* Price & Savings (with Dealer-Specific Pricing support) */}
        {hasDealerPrice ? (
          <Box sx={{ mb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
              <Typography variant="h6" fontWeight={800} sx={{ color: '#0f172a', lineHeight: 1 }}>
                ₹{dealerPrice.toLocaleString('en-IN')}
              </Typography>
              <Typography variant="caption" sx={{ color: '#64748b', textDecoration: 'line-through' }}>
                MRP: ₹{mrp.toLocaleString('en-IN')}
              </Typography>
            </Box>
            <Chip
              icon={<Business sx={{ fontSize: 13, color: '#16a34a !important' }} />}
              label="Dealer Wholesale Rate"
              size="small"
              sx={{ bgcolor: '#f0fdf4', color: '#16a34a', fontWeight: 700, fontSize: '0.68rem', height: 20, mt: 0.5 }}
            />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
            <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ lineHeight: 1 }}>
              ₹{sellingPrice.toLocaleString('en-IN')}
            </Typography>
            {mrp > sellingPrice && (
              <Typography variant="caption" sx={{ color: '#64748b', textDecoration: 'line-through' }}>
                M.R.P.: ₹{mrp.toLocaleString('en-IN')}
              </Typography>
            )}
          </Box>
        )}

        {/* Delivery Tag */}
        <Typography variant="caption" sx={{ color: '#16a34a', display: 'flex', alignItems: 'center', gap: 0.5, fontWeight: 600, mb: 2 }}>
          <LocalShipping sx={{ fontSize: 14 }} /> FREE Delivery by <strong>Tomorrow</strong>
        </Typography>

        {/* Dual Actions: Add to Cart + Send Enquiry */}
        <Box sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Button
            fullWidth
            variant="contained"
            startIcon={<ShoppingCart sx={{ fontSize: 17 }} />}
            onClick={handleAddToCart}
            sx={{
              bgcolor: primaryColor,
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.82rem',
              py: 0.9,
              borderRadius: 2,
              boxShadow: 'none',
              textTransform: 'none',
              '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)', boxShadow: 'none' }
            }}
          >
            Add to Cart
          </Button>

          <Button
            fullWidth
            variant="outlined"
            startIcon={<Send sx={{ fontSize: 16 }} />}
            onClick={handleEnquiryClick}
            sx={{
              borderColor: '#0284c7',
              color: '#0284c7',
              fontWeight: 700,
              fontSize: '0.8rem',
              py: 0.6,
              borderRadius: 5,
              textTransform: 'none',
              '&:hover': { bgcolor: '#f0f9ff', borderColor: '#0369a1' }
            }}
          >
            Send Enquiry / Quote
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}

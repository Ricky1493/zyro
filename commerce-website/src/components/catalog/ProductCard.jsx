import React from 'react';
import { Card, CardContent, Typography, Button, Box, Chip, alpha } from '@mui/material';
import { Eye, MessageCircle, ShoppingBag, CheckCircle } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { getFullAssetUrl } from '../../services/api';
import { addItem, openDrawer } from '../../redux/enquiryCartSlice';

const ProductCard = ({ product, config }) => {
  const { id, productName, sku, slug, mrp, sellingPrice, smallDescription, primaryImageUrl } = product;
  const dispatch = useDispatch();
  const cartItems = useSelector(s => s.enquiryCart.items);
  const inCart = cartItems.some(i => i.id === id);

  const hasDiscount = mrp && sellingPrice && mrp > sellingPrice;
  const discountPct = hasDiscount ? Math.round(((mrp - sellingPrice) / mrp) * 100) : 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(addItem({ id, productName, sku, slug, price: sellingPrice || mrp }));
    dispatch(openDrawer());
  };

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid',
        borderColor: inCart ? alpha('#6366f1', 0.4) : alpha('#e5e7eb', 0.8),
        borderRadius: 3,
        overflow: 'hidden',
        transition: 'all 0.25s ease',
        boxShadow: inCart ? `0 0 0 2px ${alpha('#6366f1', 0.15)}` : '0 2px 8px rgba(0,0,0,0.04)',
        '&:hover': {
          transform: 'translateY(-5px)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.10)',
          borderColor: alpha('#6366f1', 0.25),
        },
      }}
    >
      {/* Image */}
      <Box sx={{ position: 'relative', height: 200, bgcolor: '#f8f9fa', flexShrink: 0, overflow: 'hidden' }}>
        <RouterLink to={`/products/${slug}`} style={{ display: 'block', height: '100%' }}>
          <Box
            component="img"
            src={primaryImageUrl ? getFullAssetUrl(primaryImageUrl) : 'https://placehold.co/400x300?text=No+Image'}
            alt={productName}
            sx={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              p: 2,
              transition: 'transform 0.3s ease',
              '&:hover': { transform: 'scale(1.05)' },
            }}
          />
        </RouterLink>

        {/* Discount badge */}
        {hasDiscount && (
          <Chip
            label={`${discountPct}% OFF`}
            size="small"
            sx={{
              position: 'absolute',
              top: 10,
              left: 10,
              bgcolor: '#ef4444',
              color: 'white',
              fontWeight: 800,
              fontSize: '0.65rem',
              height: 22,
              borderRadius: 1.5,
              zIndex: 1,
            }}
          />
        )}

        {/* In cart badge */}
        {inCart && (
          <Box sx={{
            position: 'absolute',
            top: 10,
            right: 10,
            bgcolor: alpha('#6366f1', 0.1),
            border: '1px solid',
            borderColor: alpha('#6366f1', 0.3),
            borderRadius: 1.5,
            px: 1,
            py: 0.25,
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
          }}>
            <CheckCircle size={12} color="#6366f1" />
            <Typography variant="caption" fontWeight={700} color="#6366f1">Added</Typography>
          </Box>
        )}
      </Box>

      {/* Content */}
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', p: 2, pb: 1 }}>
        <Typography variant="caption" color="text.disabled" sx={{ mb: 0.5, display: 'block', fontWeight: 500 }}>
          SKU: {sku}
        </Typography>

        <RouterLink to={`/products/${slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
          <Typography
            variant="subtitle2"
            component="h2"
            sx={{
              fontWeight: 700,
              mb: 1,
              minHeight: 40,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              color: '#111827',
              lineHeight: 1.4,
              '&:hover': { color: '#6366f1' },
              transition: 'color 0.15s',
            }}
          >
            {productName}
          </Typography>
        </RouterLink>

        {smallDescription && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              mb: 1.5,
              lineHeight: 1.5,
            }}
          >
            {smallDescription}
          </Typography>
        )}

        {/* Price Section — always at bottom of content */}
        {(config?.catShowPrice) && (sellingPrice || mrp) && (
          <Box sx={{ mt: 'auto', pt: 1 }}>
            <Box display="flex" alignItems="baseline" gap={1} flexWrap="wrap">
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#111827', lineHeight: 1 }}>
                ₹{(sellingPrice || mrp)?.toLocaleString('en-IN')}
              </Typography>
              {hasDiscount && (
                <Typography variant="body2" sx={{ color: 'text.disabled', textDecoration: 'line-through', fontWeight: 400 }}>
                  ₹{mrp?.toLocaleString('en-IN')}
                </Typography>
              )}
            </Box>
            {hasDiscount && (
              <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700 }}>
                Save ₹{(mrp - sellingPrice)?.toLocaleString('en-IN')}
              </Typography>
            )}
          </Box>
        )}
      </CardContent>

      {/* Action Buttons */}
      <Box sx={{ p: 2, pt: 1, display: 'flex', gap: 1 }}>
        <Button
          component={RouterLink}
          to={`/products/${slug}`}
          variant="outlined"
          size="small"
          startIcon={<Eye size={14} />}
          sx={{
            flex: 1,
            borderRadius: 2,
            fontWeight: 600,
            borderColor: alpha('#6366f1', 0.3),
            color: '#6366f1',
            '&:hover': { borderColor: '#6366f1', bgcolor: alpha('#6366f1', 0.04) },
            fontSize: '0.75rem',
          }}
        >
          Details
        </Button>

        {config?.websiteOrderingMode !== 2 && (
          <Button
            variant={inCart ? 'contained' : 'outlined'}
            size="small"
            startIcon={inCart ? <CheckCircle size={14} /> : <ShoppingBag size={14} />}
            onClick={handleAddToCart}
            sx={{
              flex: 1,
              borderRadius: 2,
              fontWeight: 700,
              fontSize: '0.75rem',
              ...(inCart
                ? {
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                    color: 'white',
                    '&:hover': { background: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)' },
                  }
                : {
                    borderColor: alpha('#10b981', 0.4),
                    color: '#10b981',
                    '&:hover': { borderColor: '#10b981', bgcolor: alpha('#10b981', 0.05) },
                  }),
            }}
          >
            {inCart ? 'Added' : 'Enquire'}
          </Button>
        )}
      </Box>
    </Card>
  );
};

export default ProductCard;

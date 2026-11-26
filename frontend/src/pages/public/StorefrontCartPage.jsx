import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Paper, Button, Divider,
  IconButton, LinearProgress, Stack, Chip
} from '@mui/material';
import {
  Delete, Add, Remove, CheckCircle, ShoppingCartOutlined,
  Security, Verified, ImageNotSupported, ArrowForward,
  LocalShipping, Lock
} from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { getFullAssetUrl } from '../../services/api';

function CartItemImage({ src, alt, size = 110 }) {
  const [error, setError] = useState(false);
  const isInvalid = !src || src.includes('placeholder') || error;
  const resolved = !isInvalid ? (src.startsWith('http') ? src : getFullAssetUrl(src)) : '';

  if (isInvalid || !resolved) {
    return (
      <Box
        sx={{
          width: size,
          height: size,
          minWidth: size,
          bgcolor: '#f8fafc',
          borderRadius: 1,
          border: '1px dashed #cbd5e1',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 1,
          textAlign: 'center',
          color: '#94a3b8'
        }}
      >
        <ImageNotSupported sx={{ fontSize: 32, color: '#94a3b8', mb: 0.5 }} />
        <Typography variant="caption" sx={{ fontSize: '0.62rem', color: '#94a3b8', fontWeight: 600 }}>
          No Image
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={resolved}
      alt={alt}
      onError={() => setError(true)}
      sx={{
        width: size,
        height: size,
        minWidth: size,
        objectFit: 'contain',
        bgcolor: '#f8fafc',
        p: 1,
        borderRadius: 1,
        border: '1px solid #e2e8f0',
        transition: 'transform 0.15s ease',
        '&:hover': { transform: 'scale(1.03)' }
      }}
    />
  );
}

export default function StorefrontCartPage() {
  const navigate = useNavigate();
  const { cartItems, cartCount, cartSubtotal, cartSavings, updateQuantity, removeFromCart, clearCart } = useCart();

  const freeDeliveryThreshold = 999;
  const isFreeDelivery = cartSubtotal >= freeDeliveryThreshold;
  const freeDeliveryProgress = Math.min(100, Math.round((cartSubtotal / freeDeliveryThreshold) * 100));

  if (cartItems.length === 0) {
    return (
      <Box sx={{ bgcolor: '#eaeded', minHeight: '80vh', py: 8 }}>
        <Container maxWidth="md">
          <Paper elevation={0} sx={{ p: 6, textAlign: 'center', borderRadius: 1, bgcolor: '#ffffff', border: '1px solid #e2e8f0' }}>
            <ShoppingCartOutlined sx={{ fontSize: 72, color: '#94a3b8', mb: 2 }} />
            <Typography variant="h5" fontWeight={800} color="#0f172a" gutterBottom>
              Your Gabriel Cart is empty
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: 3 }}>
              Explore our wide range of 100% genuine Gabriel OEM shock absorbers, suspension struts, front forks, and ceramic disc brake pads.
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate('/shop')}
              sx={{
                bgcolor: '#ffd814',
                color: '#0f172a',
                fontWeight: 700,
                px: 4,
                py: 1.2,
                borderRadius: 5,
                boxShadow: 'none',
                border: '1px solid #fcd200',
                textTransform: 'none',
                '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
              }}
            >
              Start Shopping Genuine Spares
            </Button>
          </Paper>
        </Container>
      </Box>
    );
  }

  return (
    <Box sx={{ bgcolor: '#eaeded', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="xl" sx={{ px: { xs: 2, md: 3 } }}>
        
        {/* Main 2-Column Responsive Layout */}
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 360px' },
          gap: 3,
          alignItems: 'start'
        }}>
          
          {/* ── Left Cart Items List ── */}
          <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3.5 }, bgcolor: '#ffffff', borderRadius: 1, border: '1px solid #e2e8f0' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1px solid #e2e8f0', pb: 2, mb: 2 }}>
              <Box>
                <Typography variant="h5" fontWeight={800} color="#0f172a">
                  Shopping Cart
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Price and availability of items are subject to change.
                </Typography>
              </Box>
              <Typography
                variant="body2"
                sx={{ color: '#007185', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', '&:hover': { textDecoration: 'underline' } }}
                onClick={clearCart}
              >
                Deselect all items / Clear Cart
              </Typography>
            </Box>

            {/* Items List */}
            <Stack spacing={2.5} divider={<Divider />}>
              {cartItems.map((item) => {
                const itemTotal = item.sellingPrice * item.quantity;
                const hasDiscount = item.mrp && item.mrp > item.sellingPrice;
                return (
                  <Box key={item.id} sx={{ display: 'flex', gap: { xs: 2, sm: 3 }, py: 1.5, alignItems: 'flex-start' }}>
                    {/* Item Image with Fallback */}
                    <Box
                      onClick={() => navigate(`/product/${item.slug || item.id}`)}
                      sx={{ cursor: 'pointer', flexShrink: 0 }}
                    >
                      <CartItemImage
                        src={item.image}
                        alt={item.productName}
                        size={110}
                      />
                    </Box>

                    {/* Item Details */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
                        <Typography
                          variant="subtitle1"
                          fontWeight={700}
                          color="#0f172a"
                          sx={{
                            cursor: 'pointer',
                            lineHeight: 1.35,
                            fontSize: '1rem',
                            '&:hover': { color: '#007185' }
                          }}
                          onClick={() => navigate(`/product/${item.slug || item.id}`)}
                        >
                          {item.productName}
                        </Typography>
                        <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                          <Typography variant="h6" fontWeight={800} color="#0f172a" sx={{ lineHeight: 1 }}>
                            ₹{itemTotal.toLocaleString('en-IN')}
                          </Typography>
                          {hasDiscount && (
                            <Typography variant="caption" sx={{ color: '#64748b', textDecoration: 'line-through', display: 'block', mt: 0.3 }}>
                              M.R.P.: ₹{(item.mrp * item.quantity).toLocaleString('en-IN')}
                            </Typography>
                          )}
                        </Box>
                      </Box>

                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, mb: 0.5 }}>
                        Part / SKU: <strong>{item.sku || 'GAB-OEM-01'}</strong> · Unit Price: ₹{item.sellingPrice.toLocaleString('en-IN')}
                      </Typography>

                      <Typography variant="caption" sx={{ color: '#16a34a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5, mb: 2 }}>
                        <Verified sx={{ fontSize: 13, color: '#16a34a' }} /> In Stock · 100% Genuine Gabriel OEM Spares
                      </Typography>

                      {/* Quantity Selector & Action Links */}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', border: '1px solid #cbd5e1', borderRadius: 1, bgcolor: '#f8fafc' }}>
                          <IconButton size="small" onClick={() => updateQuantity(item.id, item.quantity - 1)} sx={{ p: 0.6 }}>
                            <Remove fontSize="small" />
                          </IconButton>
                          <Typography sx={{ px: 1.8, fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {item.quantity}
                          </Typography>
                          <IconButton size="small" onClick={() => updateQuantity(item.id, item.quantity + 1)} sx={{ p: 0.6 }}>
                            <Add fontSize="small" />
                          </IconButton>
                        </Box>

                        <Divider orientation="vertical" flexItem sx={{ height: 20, my: 'auto' }} />

                        <Button
                          size="small"
                          onClick={() => removeFromCart(item.id)}
                          startIcon={<Delete fontSize="small" />}
                          sx={{ textTransform: 'none', color: '#007185', fontSize: '0.82rem', fontWeight: 600, p: 0, '&:hover': { textDecoration: 'underline', bgcolor: 'transparent' } }}
                        >
                          Delete
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Stack>

            <Divider sx={{ my: 3 }} />

            {/* Subtotal bottom */}
            <Box sx={{ textAlign: 'right' }}>
              <Typography variant="h6" fontWeight={600} color="#0f172a">
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'}): <strong style={{ fontWeight: 900, color: '#0f172a' }}>₹{cartSubtotal.toLocaleString('en-IN')}</strong>
              </Typography>
            </Box>
          </Paper>

          {/* ── Right Checkout Summary Card ── */}
          <Paper elevation={0} sx={{ p: 3, bgcolor: '#ffffff', borderRadius: 1, border: '1px solid #e2e8f0', position: { lg: 'sticky' }, top: 20 }}>
            
            {/* Free Delivery Bar */}
            <Box sx={{ mb: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 1 }}>
                <CheckCircle sx={{ color: isFreeDelivery ? '#16a34a' : '#f59e0b', fontSize: 20 }} />
                <Typography variant="body2" sx={{ fontWeight: 700, color: isFreeDelivery ? '#16a34a' : '#0f172a' }}>
                  {isFreeDelivery 
                    ? 'Your order qualifies for FREE Delivery!' 
                    : `Add ₹${(freeDeliveryThreshold - cartSubtotal).toLocaleString('en-IN')} for FREE Delivery`}
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={freeDeliveryProgress}
                sx={{
                  height: 8,
                  borderRadius: 4,
                  bgcolor: '#e2e8f0',
                  '& .MuiLinearProgress-bar': { bgcolor: isFreeDelivery ? '#16a34a' : '#0284c7' }
                }}
              />
            </Box>

            {/* Subtotal Header */}
            <Typography variant="body1" fontWeight={600} color="#0f172a" sx={{ mb: 0.5 }}>
              Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'}):
            </Typography>
            <Typography variant="h4" fontWeight={900} color="#0f172a" sx={{ mb: 1 }}>
              ₹{cartSubtotal.toLocaleString('en-IN')}
            </Typography>

            {cartSavings > 0 && (
              <Chip
                label={`You save ₹${cartSavings.toLocaleString('en-IN')} on this order`}
                size="small"
                sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.75rem', mb: 2.5 }}
              />
            )}

            {/* Proceed to Buy Button */}
            <Button
              fullWidth
              variant="contained"
              onClick={() => navigate('/checkout')}
              sx={{
                bgcolor: '#ffd814',
                color: '#0f172a',
                fontWeight: 800,
                fontSize: '0.95rem',
                py: 1.3,
                borderRadius: 5,
                boxShadow: 'none',
                border: '1px solid #fcd200',
                textTransform: 'none',
                mb: 1.5,
                '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
              }}
            >
              Proceed to Buy
            </Button>

            {/* Continue Shopping */}
            <Button
              fullWidth
              variant="outlined"
              onClick={() => navigate('/shop')}
              sx={{
                borderColor: '#cbd5e1',
                color: '#334155',
                fontWeight: 700,
                py: 1,
                borderRadius: 5,
                textTransform: 'none',
                fontSize: '0.85rem',
                mb: 3,
                '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' }
              }}
            >
              Continue Shopping
            </Button>

            {/* Trust Badges */}
            <Stack spacing={1.5} sx={{ pt: 2, borderTop: '1px solid #f1f5f9' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Lock sx={{ fontSize: 18, color: '#0284c7' }} />
                <Typography variant="caption" color="text.secondary">
                  <strong>256-bit SSL Secure Checkout</strong> with Razorpay
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Verified sx={{ fontSize: 18, color: '#16a34a' }} />
                <Typography variant="caption" color="text.secondary">
                  <strong>100% Genuine Gabriel OEM Warranty</strong>
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalShipping sx={{ fontSize: 18, color: '#0284c7' }} />
                <Typography variant="caption" color="text.secondary">
                  <strong>Fast Delivery</strong> via Shiprocket Express
                </Typography>
              </Box>
            </Stack>

          </Paper>

        </Box>
      </Container>
    </Box>
  );
}

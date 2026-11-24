import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Container, Typography, Grid, Card, CardContent,
  Button, IconButton, Divider, Chip
} from '@mui/material';
import {
  Favorite, Delete, ShoppingCart, ArrowForward,
  ImageNotSupported, ArrowBack
} from '@mui/icons-material';
import { useWishlist } from '../contexts/WishlistContext';
import { useCart } from '../contexts/CartContext';
import { getFullAssetUrl } from '../services/api';

export default function WishlistPage() {
  const navigate = useNavigate();
  const { wishlistItems, removeFromWishlist, clearWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { branding } = useSelector(s => s.company || {});

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';

  const handleMoveToCart = (item) => {
    addToCart(item, 1);
    removeFromWishlist(item.id || item.productId);
  };

  return (
    <Box sx={{ bgcolor: '#f8fafc', minHeight: '80vh', py: { xs: 3, md: 5 } }}>
      <Container maxWidth="lg">
        {/* Header Breadcrumbs / Title */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Box>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate(-1)}
              sx={{ color: '#64748b', textTransform: 'none', mb: 1, pl: 0, fontWeight: 600 }}
            >
              Back
            </Button>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Favorite sx={{ color: '#ef4444', fontSize: 32 }} /> My Wishlist ({wishlistItems.length})
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Saved genuine automotive spares and parts for future orders.
            </Typography>
          </Box>

          {wishlistItems.length > 0 && (
            <Button
              variant="outlined"
              color="error"
              size="small"
              onClick={clearWishlist}
              startIcon={<Delete />}
              sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 600 }}
            >
              Clear All
            </Button>
          )}
        </Box>

        <Divider sx={{ mb: 4 }} />

        {/* Empty State */}
        {wishlistItems.length === 0 ? (
          <Card sx={{ p: { xs: 4, md: 8 }, textAlign: 'center', borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
            <Box sx={{ width: 80, height: 80, borderRadius: '50%', bgcolor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
              <Favorite sx={{ fontSize: 40, color: '#ef4444' }} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
              Your Wishlist is Empty
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 460, mx: 'auto', mb: 3 }}>
              Explore our genuine OEM suspension systems, shock absorbers, and disc pads, and tap the heart icon to save products here.
            </Typography>
            <Button
              variant="contained"
              endIcon={<ArrowForward />}
              onClick={() => navigate('/shop')}
              sx={{
                bgcolor: primaryColor,
                color: '#ffffff',
                fontWeight: 700,
                borderRadius: 2,
                px: 3.5,
                py: 1.2,
                textTransform: 'none',
                '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)' }
              }}
            >
              Browse Products
            </Button>
          </Card>
        ) : (
          /* Wishlist Items Grid */
          <Grid container spacing={3}>
            {wishlistItems.map((item) => {
              const prodId = item.id || item.productId;
              const imgUrl = item.image ? (item.image.startsWith('http') ? item.image : getFullAssetUrl(item.image)) : null;

              return (
                <Grid item xs={12} sm={6} md={4} lg={3} key={prodId}>
                  <Card
                    elevation={0}
                    sx={{
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      borderRadius: 2.5,
                      border: '1px solid #e2e8f0',
                      transition: 'all 0.2s',
                      position: 'relative',
                      '&:hover': {
                        borderColor: '#cbd5e1',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
                        transform: 'translateY(-2px)'
                      }
                    }}
                  >
                    {/* Remove Action */}
                    <IconButton
                      size="small"
                      onClick={() => removeFromWishlist(prodId)}
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        bgcolor: 'rgba(255,255,255,0.9)',
                        color: '#64748b',
                        '&:hover': { bgcolor: '#fee2e2', color: '#ef4444' }
                      }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>

                    {/* Image */}
                    <Box
                      onClick={() => navigate(`/product/${item.slug || prodId}`)}
                      sx={{
                        height: 180,
                        p: 2,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: '#fbfcfd'
                      }}
                    >
                      {imgUrl ? (
                        <Box
                          component="img"
                          src={imgUrl}
                          alt={item.productName}
                          sx={{ maxHeight: 150, maxWidth: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <Box sx={{ textAlign: 'center', color: '#94a3b8' }}>
                          <ImageNotSupported sx={{ fontSize: 40, opacity: 0.6 }} />
                          <Typography variant="caption" display="block">No Image</Typography>
                        </Box>
                      )}
                    </Box>

                    {/* Content */}
                    <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      <Typography
                        variant="subtitle2"
                        onClick={() => navigate(`/product/${item.slug || prodId}`)}
                        sx={{
                          fontWeight: 700,
                          color: '#0f172a',
                          cursor: 'pointer',
                          mb: 0.5,
                          lineHeight: 1.3,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          minHeight: 36,
                          '&:hover': { color: primaryColor }
                        }}
                      >
                        {item.productName}
                      </Typography>

                      {item.sku && (
                        <Typography variant="caption" sx={{ color: '#64748b', mb: 1, display: 'block' }}>
                          SKU: {item.sku}
                        </Typography>
                      )}

                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 2, mt: 'auto' }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f172a' }}>
                          ₹{Number(item.price || 0).toLocaleString('en-IN')}
                        </Typography>
                        {item.mrp > item.price && (
                          <Typography variant="caption" sx={{ color: '#94a3b8', textDecoration: 'line-through' }}>
                            ₹{Number(item.mrp).toLocaleString('en-IN')}
                          </Typography>
                        )}
                      </Box>

                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<ShoppingCart sx={{ fontSize: 16 }} />}
                        onClick={() => handleMoveToCart(item)}
                        sx={{
                          bgcolor: primaryColor,
                          color: '#ffffff',
                          fontWeight: 700,
                          borderRadius: 2,
                          textTransform: 'none',
                          py: 0.8,
                          fontSize: '0.82rem',
                          '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)' }
                        }}
                      >
                        Move to Cart
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        )}
      </Container>
    </Box>
  );
}

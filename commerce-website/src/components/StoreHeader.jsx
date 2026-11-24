import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Box, Typography, InputBase, IconButton, Select, MenuItem,
  Badge, Menu, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Divider, Tooltip, Chip, Avatar, alpha
} from '@mui/material';
import {
  Search, ShoppingCart, LocationOnOutlined, LocationOn, ArrowDropDown,
  Person, ReceiptLong, Logout, Lock, FavoriteBorder, Storefront,
  AccountBalanceWallet, Business, LocalShipping
} from '@mui/icons-material';
import { useCart } from '../contexts/CartContext';
import { useCustomerAuth } from '../contexts/CustomerAuthContext';
import { useWishlist } from '../contexts/WishlistContext';
import { getFullAssetUrl } from '../services/api';
import { publicCommerceService } from '../services/apiServices';
import { getBrandTheme } from '../utils/brandTheme';
import StoreSearchAutocomplete from './StoreSearchAutocomplete';
import TrackOrderModal from './TrackOrderModal';

export default function StoreHeader({ branding: propBranding, categories = [] }) {
  const navigate = useNavigate();
  const { cartCount, cartSubtotal } = useCart();
  const { customer, isAuthenticated, logout, openAuthModal } = useCustomerAuth();
  const { wishlistCount } = useWishlist();

  const { config, branding: reduxBranding } = useSelector((state) => state.company || {});
  const branding = propBranding || reduxBranding || {};

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const themeColor = branding?.themeColor || '#1976d2';
  const brand = getBrandTheme(primaryColor, secondaryColor);

  const [searchCategory, setSearchCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [accountAnchor, setAccountAnchor] = useState(null);
  const [dealerCredit, setDealerCredit] = useState(null);
  const [trackModalOpen, setTrackModalOpen] = useState(false);

  useEffect(() => {
    if (isAuthenticated && customer?.userType === 'Dealer') {
      publicCommerceService.getDealerCredit()
        .then(res => {
          if (res.data?.success && res.data.data) {
            setDealerCredit(res.data.data);
          }
        })
        .catch(() => {});
    } else {
      setDealerCredit(null);
    }
  }, [isAuthenticated, customer]);

  // Delivery Pin Modal state
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [deliveryPin, setDeliveryPin] = useState(() => localStorage.getItem('deliveryPincode') || '110001');
  const [tempPin, setTempPin] = useState(deliveryPin);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.append('q', searchQuery.trim());
    if (searchCategory !== 'all') params.append('node', searchCategory);
    navigate(`/shop?${params.toString()}`);
  };

  const handleSavePin = () => {
    if (tempPin.trim()) {
      setDeliveryPin(tempPin.trim());
      localStorage.setItem('deliveryPincode', tempPin.trim());
    }
    setPinModalOpen(false);
  };

  return (
    <Box 
      sx={{ 
        bgcolor: brand.headerBg,
        borderTop: `3px solid ${primaryColor}`,
        borderBottom: `1px solid ${brand.headerBorder}`,
        boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
        color: '#ffffff', 
        px: { xs: 1.5, md: 3 }, 
        py: 1 
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2 } }}>
        
        {/* ── 1. Brand Logo ── */}
        <Box 
          onClick={() => navigate('/')} 
          sx={{ 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center',
            p: 0.5,
            border: '1px solid transparent',
            borderRadius: 1,
            '&:hover': { border: '1px solid rgba(255,255,255,0.3)' }
          }}
        >
          {branding?.logoUrl ? (
            <Box
              component="img"
              src={getFullAssetUrl(branding.logoUrl)}
              alt={branding?.websiteName || 'Store Logo'}
              sx={{
                maxHeight: 46,
                maxWidth: { xs: 130, sm: 160, md: 190 },
                objectFit: 'contain',
                display: 'block'
              }}
            />
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
                <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.5, color: '#ffffff', lineHeight: 1 }}>
                  {(branding?.websiteName || 'GABRIEL').toUpperCase()}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: primaryColor, fontSize: '0.75rem' }}>
                  .in
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ fontSize: '0.62rem', color: '#94a3b8', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                OEM Genuine Parts
              </Typography>
            </Box>
          )}
        </Box>

        {/* ── 2. Deliver To Location Pin ── */}
        <Box
          onClick={() => setPinModalOpen(true)}
          sx={{
            display: { xs: 'none', lg: 'flex' },
            alignItems: 'center',
            gap: 0.5,
            cursor: 'pointer',
            p: 0.8,
            border: '1px solid transparent',
            borderRadius: 1,
            '&:hover': { border: '1px solid rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.08)' }
          }}
        >
          <LocationOnOutlined sx={{ fontSize: 20, color: '#ffffff', mt: 0.5 }} />
          <Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
              Deliver to
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2, color: '#ffffff' }}>
              India {deliveryPin}
            </Typography>
          </Box>
        </Box>

        {/* ── 3. Central Search Engine with Real-Time Autocomplete ── */}
        <Box 
          sx={{ 
            flex: 1, 
            display: 'flex', 
            borderRadius: 1.5, 
            bgcolor: '#ffffff',
            border: '2px solid transparent',
            transition: 'border-color 0.2s',
            '&:focus-within': { borderColor: primaryColor },
            position: 'relative',
            zIndex: 1200
          }}
        >
          <Select
            value={searchCategory}
            onChange={(e) => setSearchCategory(e.target.value)}
            size="small"
            variant="standard"
            disableUnderline
            sx={{
              bgcolor: '#f1f5f9',
              color: '#334155',
              fontSize: '0.82rem',
              fontWeight: 600,
              px: 1.5,
              borderRight: '1px solid #e2e8f0',
              borderTopLeftRadius: 5,
              borderBottomLeftRadius: 5,
              display: { xs: 'none', sm: 'flex' },
              '& .MuiSelect-select': { py: 1.1, pr: 3 }
            }}
          >
            <MenuItem value="all">All Categories</MenuItem>
            <MenuItem value="5">Shock Absorbers</MenuItem>
            <MenuItem value="4">Disc Pads</MenuItem>
            <MenuItem value="9">Front Fork</MenuItem>
            <MenuItem value="2">2-Wheeler</MenuItem>
            <MenuItem value="8">3-Wheeler</MenuItem>
          </Select>

          <StoreSearchAutocomplete
            searchCategory={searchCategory}
            primaryColor={primaryColor}
            companyId={branding?.companyId || 1}
            onSearchSubmit={(q) => {
              const params = new URLSearchParams();
              if (q) params.append('q', q);
              if (searchCategory !== 'all') params.append('node', searchCategory);
              navigate(`/shop?${params.toString()}`);
            }}
          />
        </Box>

        {/* ── 4. Account & Lists ── */}
        <Box
          onClick={(e) => setAccountAnchor(e.currentTarget)}
          sx={{
            cursor: 'pointer',
            p: 0.8,
            border: '1px solid transparent',
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            transition: 'all 0.15s ease',
            '&:hover': { border: '1px solid rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.1)' }
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
              {isAuthenticated ? `Hello, ${(customer?.customerName || customer?.name || 'User').split(' ')[0]}` : (config?.custCustomerLogin === false ? 'Catalog Browsing' : 'Hello, sign in')}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2, display: 'flex', alignItems: 'center', color: '#ffffff' }}>
              Account & Lists <ArrowDropDown sx={{ fontSize: 16 }} />
            </Typography>
          </Box>
        </Box>

        {/* Redesigned Account & Lists Popover with Pointer Caret */}
        <Menu
          anchorEl={accountAnchor}
          open={Boolean(accountAnchor)}
          onClose={() => setAccountAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          PaperProps={{
            sx: {
              mt: 1.5,
              width: 290,
              p: 0,
              borderRadius: 3,
              overflow: 'visible',
              boxShadow: '0 20px 45px -8px rgba(15, 23, 42, 0.22), 0 4px 16px rgba(15, 23, 42, 0.06)',
              border: '1px solid rgba(226, 232, 240, 0.9)',
              '&::before': {
                content: '""',
                display: 'block',
                position: 'absolute',
                top: -7,
                right: 32,
                width: 14,
                height: 14,
                bgcolor: '#ffffff',
                transform: 'rotate(45deg)',
                borderTop: '1px solid rgba(226, 232, 240, 0.9)',
                borderLeft: '1px solid rgba(226, 232, 240, 0.9)',
                zIndex: 1
              }
            }
          }}
        >
          {!isAuthenticated ? (
            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #f1f5f9', textAlign: 'center', borderTopLeftRadius: 12, borderTopRightRadius: 12 }}>
              {config?.custCustomerLogin !== false ? (
                <>
                  <Button
                    fullWidth
                    variant="contained"
                    onClick={() => { setAccountAnchor(null); openAuthModal(0); }}
                    sx={{
                      bgcolor: primaryColor,
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      py: 0.9,
                      borderRadius: 2,
                      mb: 1.2,
                      boxShadow: `0 4px 12px ${alpha(primaryColor, 0.3)}`,
                      '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.92)' }
                    }}
                  >
                    Sign In
                  </Button>
                  {config?.custCustomerRegistration !== false && (
                    <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.8rem', display: 'block' }}>
                      New customer?{' '}
                      <span 
                        onClick={() => { setAccountAnchor(null); openAuthModal(1); }}
                        style={{ color: primaryColor, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        Start here.
                      </span>
                    </Typography>
                  )}
                </>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  Customer login is disabled for this store.
                </Typography>
              )}
            </Box>
          ) : (
            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderBottom: '1px solid #f1f5f9', borderTopLeftRadius: 12, borderTopRightRadius: 12 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1 }}>
                <Avatar sx={{ bgcolor: primaryColor, color: '#ffffff', width: 38, height: 38, fontWeight: 700, fontSize: '0.95rem' }}>
                  {(customer?.customerName || customer?.name || 'U').charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="subtitle2" fontWeight={800} color="#0f172a" noWrap>
                    {customer?.customerName || customer?.name || 'Customer'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: '0.72rem' }}>
                    {customer?.email || customer?.mobile}
                  </Typography>
                </Box>
                {customer?.userType === 'Dealer' && (
                  <Chip label="Dealer" size="small" sx={{ bgcolor: primaryColor, color: '#fff', height: 20, fontSize: '0.65rem', fontWeight: 700 }} />
                )}
              </Box>

              {customer?.userType === 'Dealer' && config?.dlrOutstandingBalance !== false && dealerCredit && (
                <Box sx={{ mt: 1, p: 1.2, bgcolor: '#ffffff', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.6 }}>
                    <AccountBalanceWallet sx={{ fontSize: 14, color: primaryColor }} /> Dealer Credit Summary
                  </Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', mb: 0.3 }}>
                    <Typography variant="caption" color="text.secondary">Credit Limit:</Typography>
                    <Typography variant="caption" fontWeight={700}>₹{Number(dealerCredit.CreditLimit || dealerCredit.creditLimit || 0).toLocaleString('en-IN')}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', mb: 0.3 }}>
                    <Typography variant="caption" color="text.secondary">Outstanding:</Typography>
                    <Typography variant="caption" fontWeight={700} color="error.main">₹{Number(dealerCredit.OutstandingAmount || dealerCredit.outstandingAmount || 0).toLocaleString('en-IN')}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                    <Typography variant="caption" color="text.secondary">Available:</Typography>
                    <Typography variant="caption" fontWeight={700} color="success.main">₹{Number(dealerCredit.AvailableCredit || dealerCredit.availableCredit || 0).toLocaleString('en-IN')}</Typography>
                  </Box>
                </Box>
              )}
            </Box>
          )}

          <Box sx={{ p: 1 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5, px: 1.5, py: 0.5, display: 'block', fontSize: '0.68rem' }}>
              Your Account
            </Typography>
            
            {config?.custOrderHistory !== false && (
              <MenuItem onClick={() => { setAccountAnchor(null); navigate('/my-orders'); }} sx={{ borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
                <ReceiptLong sx={{ fontSize: 18, mr: 1.5, color: '#64748b' }} /> Your Orders
              </MenuItem>
            )}

            {config?.custMultipleAddresses !== false && (
              <MenuItem onClick={() => { setAccountAnchor(null); navigate('/my-addresses'); }} sx={{ borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
                <LocationOn sx={{ fontSize: 18, mr: 1.5, color: '#64748b' }} /> Your Addresses
              </MenuItem>
            )}

            <Typography variant="caption" sx={{ fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5, px: 1.5, pt: 1, pb: 0.5, display: 'block', fontSize: '0.68rem' }}>
              Shopping & Tracking
            </Typography>

            {config?.custWishlist !== false && (
              <MenuItem onClick={() => { setAccountAnchor(null); navigate('/wishlist'); }} sx={{ borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
                <FavoriteBorder sx={{ fontSize: 18, mr: 1.5, color: secondaryColor }} /> Wishlist ({wishlistCount})
              </MenuItem>
            )}

            <MenuItem onClick={() => { setAccountAnchor(null); setTrackModalOpen(true); }} sx={{ borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
              <LocalShipping sx={{ fontSize: 18, mr: 1.5, color: primaryColor }} /> Track Your Order
            </MenuItem>

            <MenuItem onClick={() => { setAccountAnchor(null); navigate('/shop'); }} sx={{ borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
              <Search sx={{ fontSize: 18, mr: 1.5, color: '#64748b' }} /> Browse Catalog
            </MenuItem>

            {isAuthenticated && (
              <>
                <Divider sx={{ my: 0.8 }} />
                <MenuItem onClick={() => { setAccountAnchor(null); logout(); }} sx={{ color: '#ef4444', borderRadius: 1.5, py: 0.8, fontSize: '0.85rem' }}>
                  <Logout sx={{ fontSize: 18, mr: 1.5 }} /> Sign Out
                </MenuItem>
              </>
            )}
          </Box>
        </Menu>

        {/* ── 5. Returns & Orders Button (Configurable) ── */}
        {config?.custOrderHistory !== false && (
          <Box
            onClick={() => navigate('/my-orders')}
            sx={{
              cursor: 'pointer',
              p: 0.8,
              border: '1px solid transparent',
              borderRadius: 1,
              display: { xs: 'none', sm: 'block' },
              '&:hover': { border: '1px solid rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.08)' }
            }}
          >
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
              Returns
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2, color: '#ffffff' }}>
              & Orders
            </Typography>
          </Box>
        )}

        {/* ── 6. Wishlist Button (Configurable) ── */}
        {config?.custWishlist !== false && (
          <Box
            onClick={() => navigate('/wishlist')}
            sx={{
              cursor: 'pointer',
              p: 0.8,
              border: '1px solid transparent',
              borderRadius: 1,
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              '&:hover': { border: '1px solid rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.08)' }
            }}
          >
            <Badge
              badgeContent={wishlistCount}
              sx={{
                '& .MuiBadge-badge': {
                  bgcolor: secondaryColor,
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.72rem',
                  minWidth: 16,
                  height: 16
                }
              }}
            >
              <FavoriteBorder sx={{ fontSize: 24, color: '#ffffff' }} />
            </Badge>
          </Box>
        )}

        {/* ── 7. Cart Icon with Badge ── */}
        <Box
          onClick={() => navigate('/cart')}
          sx={{
            display: 'flex',
            alignItems: 'center',
            cursor: 'pointer',
            p: 0.8,
            border: '1px solid transparent',
            borderRadius: 1,
            gap: 0.5,
            '&:hover': { border: '1px solid rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.08)' }
          }}
        >
          <Badge
            badgeContent={cartCount}
            sx={{
              '& .MuiBadge-badge': {
                bgcolor: secondaryColor,
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '0.78rem',
                minWidth: 18,
                height: 18,
                top: 4,
                right: 4
              }
            }}
          >
            <ShoppingCart sx={{ fontSize: 30, color: '#ffffff' }} />
          </Badge>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', display: 'block', fontSize: '0.68rem', lineHeight: 1 }}>
              Cart
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.85rem', lineHeight: 1.2 }}>
              ₹{cartSubtotal.toLocaleString('en-IN')}
            </Typography>
          </Box>
        </Box>

      </Box>

      {/* ── Pincode Modal ── */}
      <Dialog open={pinModalOpen} onClose={() => setPinModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          Choose your delivery location
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Enter a delivery pincode to see product availability and shipping timelines across India.
          </Typography>
          <TextField
            fullWidth
            label="Enter 6-digit Pincode"
            value={tempPin}
            onChange={(e) => setTempPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="e.g. 110001, 122015, 400001"
            size="small"
            autoFocus
          />
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
          <Button onClick={() => setPinModalOpen(false)} variant="outlined">
            Cancel
          </Button>
          <Button onClick={handleSavePin} variant="contained" sx={{ bgcolor: '#ffd814', color: '#111', fontWeight: 700, '&:hover': { bgcolor: '#f7ca00' } }}>
            Apply
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Track Order Modal ── */}
      <TrackOrderModal open={trackModalOpen} onClose={() => setTrackModalOpen(false)} />
    </Box>
  );
}

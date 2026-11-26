import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, InputBase, IconButton, Select, MenuItem,
  Badge, Menu, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Divider, Tooltip
} from '@mui/material';
import {
  Search, ShoppingCart, LocationOnOutlined, ArrowDropDown,
  Person, ReceiptLong, Logout, Lock
} from '@mui/icons-material';
import { useCart } from '../../contexts/CartContext';
import { useCustomerAuth } from '../../contexts/CustomerAuthContext';
import { getBrandTheme } from '../../utils/brandTheme';

export default function StoreHeader({ branding, categories = [] }) {
  const navigate = useNavigate();
  const { cartCount, cartSubtotal } = useCart();
  const { customer, isAuthenticated, logout, openAuthModal } = useCustomerAuth();

  const primaryColor = branding?.primaryColor || '#1976d2';
  const secondaryColor = branding?.secondaryColor || '#dc004e';
  const brand = getBrandTheme(primaryColor, secondaryColor);

  const [searchCategory, setSearchCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [accountAnchor, setAccountAnchor] = useState(null);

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
      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2.5 } }}>
        
        {/* ── 1. Brand Logo ── */}
        <Box 
          onClick={() => navigate('/')} 
          sx={{ 
            cursor: 'pointer', 
            display: 'flex', 
            flexDirection: 'column',
            p: 0.5,
            border: '1px solid transparent',
            borderRadius: 1,
            '&:hover': { border: '1px solid #ffffff' }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5 }}>
            <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: -0.5, color: '#ffffff', lineHeight: 1 }}>
              GABRIEL
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#febd69', fontSize: '0.7rem' }}>
              .in
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ fontSize: '0.62rem', color: '#94a3b8', letterSpacing: 0.5, textTransform: 'uppercase' }}>
            OEM Genuine Parts
          </Typography>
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
            '&:hover': { border: '1px solid #ffffff' }
          }}
        >
          <LocationOnOutlined sx={{ fontSize: 20, color: '#ffffff', mt: 0.5 }} />
          <Box>
            <Typography variant="caption" sx={{ color: '#ccc', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
              Deliver to
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2 }}>
              India {deliveryPin}
            </Typography>
          </Box>
        </Box>

        {/* ── 3. Central Search Engine ── */}
        <Box 
          component="form" 
          onSubmit={handleSearchSubmit} 
          sx={{ 
            flex: 1, 
            display: 'flex', 
            borderRadius: 1.2, 
            overflow: 'hidden',
            bgcolor: '#ffffff',
            border: '2px solid transparent',
            '&:focus-within': { border: '2px solid #f90' }
          }}
        >
          <Select
            value={searchCategory}
            onChange={(e) => setSearchCategory(e.target.value)}
            size="small"
            variant="standard"
            disableUnderline
            sx={{
              bgcolor: '#e6e6e6',
              color: '#333',
              fontSize: '0.8rem',
              fontWeight: 600,
              px: 1.5,
              borderRight: '1px solid #ddd',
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

          <InputBase
            placeholder="Search Gabriel shock absorbers, disc brake pads, suspension forks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{
              flex: 1,
              px: 2,
              color: '#111',
              fontSize: '0.95rem'
            }}
          />

          <IconButton 
            type="submit" 
            sx={{ 
              bgcolor: primaryColor, 
              borderRadius: 0, 
              px: 2,
              color: '#ffffff',
              '&:hover': { bgcolor: primaryColor, filter: 'brightness(0.9)' } 
            }}
          >
            <Search />
          </IconButton>
        </Box>

        {/* ── 4. Account & Lists ── */}
        <Box
          onClick={(e) => setAccountAnchor(e.currentTarget)}
          sx={{
            cursor: 'pointer',
            p: 0.8,
            border: '1px solid transparent',
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            '&:hover': { border: '1px solid #ffffff' }
          }}
        >
          <Box>
            <Typography variant="caption" sx={{ color: '#ccc', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
              {isAuthenticated ? `Hello, ${customer?.customerName?.split(' ')[0] || 'User'}` : 'Hello, sign in'}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2, display: 'flex', alignItems: 'center' }}>
              Account & Lists <ArrowDropDown sx={{ fontSize: 16 }} />
            </Typography>
          </Box>
        </Box>

        <Menu
          anchorEl={accountAnchor}
          open={Boolean(accountAnchor)}
          onClose={() => setAccountAnchor(null)}
          PaperProps={{
            sx: {
              mt: 1,
              width: 250,
              p: 1.5,
              borderRadius: 1,
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
            }
          }}
        >
          {!isAuthenticated ? (
            <Box sx={{ textAlign: 'center', pb: 1.5 }}>
              <Button
                fullWidth
                variant="contained"
                onClick={() => { setAccountAnchor(null); openAuthModal(0); }}
                sx={{
                  bgcolor: '#ffd814',
                  color: '#0f172a',
                  fontWeight: 700,
                  borderRadius: 1.5,
                  mb: 1,
                  boxShadow: 'none',
                  '&:hover': { bgcolor: '#f7ca00', boxShadow: 'none' }
                }}
              >
                Sign In
              </Button>
              <Typography variant="caption" color="text.secondary">
                New customer?{' '}
                <span 
                  onClick={() => { setAccountAnchor(null); openAuthModal(1); }}
                  style={{ color: '#007185', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                >
                  Start here.
                </span>
              </Typography>
              <Divider sx={{ my: 1.5 }} />
            </Box>
          ) : (
            <Box sx={{ pb: 1 }}>
              <Typography variant="subtitle2" fontWeight={800} color="#0f172a">
                {customer?.customerName || 'Customer'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {customer?.email || customer?.mobile}
              </Typography>
              <Divider sx={{ my: 1 }} />
            </Box>
          )}

          <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: 0.5, px: 1 }}>
            Your Account
          </Typography>
          
          <MenuItem onClick={() => { setAccountAnchor(null); navigate('/my-orders'); }} sx={{ borderRadius: 1 }}>
            <ReceiptLong sx={{ fontSize: 18, mr: 1.5, color: '#64748b' }} /> Your Orders
          </MenuItem>
          <MenuItem onClick={() => { setAccountAnchor(null); navigate('/shop'); }} sx={{ borderRadius: 1 }}>
            <Search sx={{ fontSize: 18, mr: 1.5, color: '#64748b' }} /> Browse Catalog
          </MenuItem>

          {isAuthenticated && (
            <>
              <Divider sx={{ my: 1 }} />
              <MenuItem onClick={() => { setAccountAnchor(null); logout(); }} sx={{ color: '#ef4444', borderRadius: 1 }}>
                <Logout sx={{ fontSize: 18, mr: 1.5 }} /> Sign Out
              </MenuItem>
            </>
          )}
        </Menu>

        {/* ── 5. Returns & Orders Button ── */}
        <Box
          onClick={() => navigate('/my-orders')}
          sx={{
            cursor: 'pointer',
            p: 0.8,
            border: '1px solid transparent',
            borderRadius: 1,
            display: { xs: 'none', sm: 'block' },
            '&:hover': { border: '1px solid #ffffff' }
          }}
        >
          <Typography variant="caption" sx={{ color: '#ccc', display: 'block', fontSize: '0.7rem', lineHeight: 1 }}>
            Returns
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem', lineHeight: 1.2 }}>
            & Orders
          </Typography>
        </Box>

        {/* ── 6. Cart Icon with Badge ── */}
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
            '&:hover': { border: '1px solid #ffffff' }
          }}
        >
          <Badge
            badgeContent={cartCount}
            sx={{
              '& .MuiBadge-badge': {
                bgcolor: '#f08804',
                color: '#111',
                fontWeight: 900,
                fontSize: '0.78rem',
                minWidth: 18,
                height: 18,
                top: 4,
                right: 4
              }
            }}
          >
            <ShoppingCart sx={{ fontSize: 32, color: '#ffffff' }} />
          </Badge>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <Typography variant="caption" sx={{ color: '#ccc', display: 'block', fontSize: '0.68rem', lineHeight: 1 }}>
              Cart
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#febd69', fontSize: '0.85rem', lineHeight: 1.2 }}>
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
    </Box>
  );
}

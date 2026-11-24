import React from 'react';
import {
  Box, Badge, IconButton, Drawer, Typography, List, ListItem,
  ListItemText, ListItemSecondaryAction, IconButton as MuiIconButton,
  Button, Divider, Tooltip, alpha
} from '@mui/material';
import { ShoppingBag, X, Trash2, ArrowRight, Package } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { removeItem, openDrawer, closeDrawer, openModal } from '../../redux/enquiryCartSlice';

export default function EnquiryCart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, drawerOpen } = useSelector(s => s.enquiryCart);
  const { isAuthenticated } = useSelector((state) => state.auth);
  
  // Extract configuration from Redux
  const config = useSelector((state) => state.company?.config) || {};
  const showEnquiry = config.websiteOrderingMode === 1 || config.websiteOrderingMode === 3;
  const showCustomerLogin = config.custCustomerLogin;
  const showDealerLogin = config.dlrDealerLogin;

  return (
    <>
      {/* Floating Cart Button */}
      <Tooltip title={items.length > 0 ? `${items.length} item(s) in Enquiry Cart` : 'Enquiry Cart'} placement="left">
        <Box
          onClick={() => dispatch(openDrawer())}
          sx={{
            position: 'fixed',
            bottom: 32,
            right: 32,
            zIndex: 1400,
            cursor: 'pointer',
            transition: 'transform 0.2s ease',
            '&:hover': { transform: 'scale(1.1)' },
          }}
        >
          <Badge
            badgeContent={items.length}
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                fontSize: '0.75rem',
                fontWeight: 800,
                minWidth: 22,
                height: 22,
                borderRadius: 11,
              }
            }}
          >
            <Box
              sx={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(99, 102, 241, 0.4)',
                color: 'white',
              }}
            >
              <ShoppingBag size={26} />
            </Box>
          </Badge>
        </Box>
      </Tooltip>

      {/* Enquiry Cart Drawer */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => dispatch(closeDrawer())}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 420 },
            display: 'flex',
            flexDirection: 'column',
          }
        }}
      >
        {/* Header */}
        <Box sx={{
          p: 3,
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <ShoppingBag size={22} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1 }}>Enquiry Cart</Typography>
              <Typography variant="caption" sx={{ opacity: 0.7 }}>{items.length} product(s) added</Typography>
            </Box>
          </Box>
          <IconButton size="small" onClick={() => dispatch(closeDrawer())} sx={{ color: 'white' }}>
            <X size={20} />
          </IconButton>
        </Box>

        {/* Product List */}
        <Box sx={{ flex: 1, overflowY: 'auto', bgcolor: '#f8fafc' }}>
          {items.length === 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', py: 10, gap: 2 }}>
              <Package size={56} strokeWidth={1} color="#94a3b8" />
              <Typography color="text.secondary" fontWeight={600}>Your enquiry cart is empty</Typography>
              <Typography variant="body2" color="text.disabled" textAlign="center" px={4}>
                Browse products and click "Add to Enquiry" to get started.
              </Typography>
            </Box>
          ) : (
            <List disablePadding>
              {items.map((item, idx) => (
                <React.Fragment key={item.id}>
                  <ListItem
                    sx={{
                      px: 3,
                      py: 2,
                      bgcolor: 'white',
                      '&:hover': { bgcolor: alpha('#6366f1', 0.03) },
                      transition: 'background 0.2s',
                    }}
                    secondaryAction={
                      <Tooltip title="Remove">
                        <MuiIconButton
                          edge="end"
                          size="small"
                          onClick={() => dispatch(removeItem(item.id))}
                          sx={{ color: '#ef4444', '&:hover': { bgcolor: alpha('#ef4444', 0.08) } }}
                        >
                          <Trash2 size={16} />
                        </MuiIconButton>
                      </Tooltip>
                    }
                  >
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mr: 2,
                        flexShrink: 0,
                        color: 'white',
                        fontWeight: 800,
                        fontSize: 14,
                      }}
                    >
                      {idx + 1}
                    </Box>
                    <ListItemText
                      primary={
                        <Typography variant="body2" fontWeight={700} color="#111827" sx={{
                          display: '-webkit-box', WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical', overflow: 'hidden'
                        }}>
                          {item.productName}
                        </Typography>
                      }
                      secondary={
                        <Typography variant="caption" color="text.secondary">SKU: {item.sku}</Typography>
                      }
                    />
                  </ListItem>
                  {idx < items.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>

        {/* Footer Actions */}
        <Box sx={{
          p: 3,
          borderTop: '1px solid',
          borderColor: 'divider',
          bgcolor: 'white',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}>
          {items.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {showEnquiry && (
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => dispatch(openModal())}
                  sx={{
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                    color: 'white',
                    fontWeight: 700,
                    borderRadius: 2,
                  }}
                >
                  Submit Enquiry
                </Button>
              )}
              
              {isAuthenticated ? (
                (showCustomerLogin || showDealerLogin) && (
                  <Button
                    fullWidth
                    variant="contained"
                    color="success"
                    onClick={() => {
                      dispatch(closeDrawer());
                      navigate('/checkout');
                    }}
                    sx={{ fontWeight: 700, borderRadius: 2 }}
                  >
                    Proceed to Checkout
                  </Button>
                )
              ) : (
                <>
                  {showCustomerLogin && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="secondary"
                      onClick={() => {
                        dispatch(closeDrawer());
                        navigate('/login', { state: { fromCart: true } });
                      }}
                      sx={{ fontWeight: 700, borderRadius: 2 }}
                    >
                      Customer Login to Checkout
                    </Button>
                  )}
                  {showDealerLogin && (
                    <Button
                      fullWidth
                      variant="contained"
                      color="warning"
                      onClick={() => {
                        dispatch(closeDrawer());
                        navigate('/login', { state: { fromCart: true } });
                      }}
                      sx={{ fontWeight: 700, borderRadius: 2 }}
                    >
                      Dealer Login to Checkout
                    </Button>
                  )}
                </>
              )}

              {!showEnquiry && !showCustomerLogin && !showDealerLogin && (
                <Typography variant="body2" color="error" textAlign="center">
                  Checkout is currently disabled.
                </Typography>
              )}
            </Box>
          ) : (
            <Button
              fullWidth
              variant="contained"
              disabled
              sx={{ py: 1.5, borderRadius: 2 }}
            >
              Cart is Empty
            </Button>
          )}
          
          <Button fullWidth variant="outlined" size="small" onClick={() => dispatch(closeDrawer())} sx={{ borderRadius: 2 }}>
            Continue Browsing
          </Button>
        </Box>
      </Drawer>
    </>
  );
}

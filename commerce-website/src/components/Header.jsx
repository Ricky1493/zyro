import React, { useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  AppBar, Toolbar, Typography, Button, Container, Box, IconButton,
  useTheme, useMediaQuery, InputBase, Paper, Drawer, List, ListItem,
  ListItemButton, ListItemText, Collapse, Badge, alpha, Popper, Grow, ClickAwayListener, MenuList, MenuItem as MuiMenuItem
} from '@mui/material';
import { Menu as MenuIcon, Search, X, ChevronDown, ChevronRight } from 'lucide-react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { getFullAssetUrl } from '../services/api';
import MegaMenu from './MegaMenu';
import { openDrawer } from '../redux/enquiryCartSlice';
import { logout } from '../redux/authSlice';
import { ShoppingBag } from 'lucide-react';

// ─── Desktop Dropdown for a single parent nav item ───────────────────────────
const NavDropdown = ({ item, children }) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const timerRef = useRef(null);

  const handleOpen = () => { clearTimeout(timerRef.current); setOpen(true); };
  const handleClose = () => { timerRef.current = setTimeout(() => setOpen(false), 150); };

  return (
    <Box onMouseEnter={handleOpen} onMouseLeave={handleClose} sx={{ position: 'relative' }}>
      <Button
        ref={anchorRef}
        component={RouterLink}
        to={item.url}
        color="inherit"
        endIcon={<ChevronDown size={14} />}
        sx={{
          fontWeight: open ? 700 : 500,
          color: open ? 'primary.main' : 'text.primary',
          bgcolor: open ? alpha('#6366f1', 0.07) : 'transparent',
          borderRadius: 2,
          transition: 'all 0.15s',
        }}
      >
        {item.label}
      </Button>

      <Popper
        open={open}
        anchorEl={anchorRef.current}
        placement="bottom-start"
        transition
        disablePortal
        style={{ zIndex: 1300 }}
      >
        {({ TransitionProps }) => (
          <Grow {...TransitionProps} timeout={160}>
            <Paper
              elevation={4}
              sx={{
                mt: 0.5, minWidth: 180, borderRadius: 2,
                border: '1px solid', borderColor: 'divider',
                overflow: 'hidden',
              }}
            >
              <ClickAwayListener onClickAway={handleClose}>
                <MenuList dense>
                  {children.map((child) => (
                    <MuiMenuItem
                      key={child.id}
                      component={RouterLink}
                      to={child.url}
                      target={child.newTab ? '_blank' : undefined}
                      onClick={() => setOpen(false)}
                      sx={{ fontSize: '0.875rem', py: 1.2, '&:hover': { color: 'primary.main' } }}
                    >
                      {child.label}
                    </MuiMenuItem>
                  ))}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </Box>
  );
};

// ─── Main Header ─────────────────────────────────────────────────────────────
const Header = () => {
  const { branding, isCommerceEnabled, isStaticWebsiteEnabled, menus } = useSelector((state) => state.company);
  const { items: cartItems } = useSelector(s => s.enquiryCart);
  const { isAuthenticated, user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileProductsOpen, setMobileProductsOpen] = useState(false);
  const [mobileExpandedItems, setMobileExpandedItems] = useState({});
  const megaMenuTimer = useRef(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const handleProductsMouseEnter = () => { clearTimeout(megaMenuTimer.current); setMegaMenuOpen(true); };
  const handleProductsMouseLeave = () => { megaMenuTimer.current = setTimeout(() => setMegaMenuOpen(false), 200); };

  // Build tree from flat menus list
  const headerMenus = (menus || []).filter(m => (m.type || '').trim().toLowerCase() === 'header');
  const rootHeaderItems = headerMenus.filter(m => !m.parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
  const getChildren = (parentId) => headerMenus.filter(m => m.parentId === parentId).sort((a, b) => (a.order || 0) - (b.order || 0));

  // Ensure Home is always first if not in menus
  const hasHome = rootHeaderItems.some(m => m.url === '/');

  const toggleMobileItem = (id) => setMobileExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'white', zIndex: 1200 }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', minHeight: { xs: 64, sm: 72 } }}>

            {/* Logo */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {isMobile && (
                <IconButton edge="start" color="inherit" onClick={() => setMobileDrawerOpen(true)}>
                  <MenuIcon />
                </IconButton>
              )}
              <RouterLink to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', color: 'inherit' }}>
                {branding?.brandingLogo ? (
                  <Box component="img" src={getFullAssetUrl(branding.brandingLogo)} alt={branding.websiteName} sx={{ height: 40 }} />
                ) : (
                  <Typography variant="h6" sx={{ fontWeight: 800, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    {branding?.websiteName || branding?.companyName || 'Zyro Store'}
                  </Typography>
                )}
              </RouterLink>
            </Box>

            {/* ── Desktop Nav ── */}
            {!isMobile && (
              <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', position: 'relative' }}>

                {/* Home (always shown if not in menus) */}
                {!hasHome && (
                  <Button component={RouterLink} to="/" color="inherit" sx={{ fontWeight: 500, borderRadius: 2 }}>
                    Home
                  </Button>
                )}

                {/* Products with Mega Menu */}
                {isCommerceEnabled && (
                  <Box onMouseEnter={handleProductsMouseEnter} onMouseLeave={handleProductsMouseLeave} sx={{ position: 'relative' }}>
                    <Button
                      component={RouterLink}
                      to="/products"
                      color="inherit"
                      endIcon={<ChevronDown size={16} />}
                      sx={{
                        fontWeight: megaMenuOpen ? 700 : 500,
                        color: megaMenuOpen ? 'primary.main' : 'text.primary',
                        bgcolor: megaMenuOpen ? alpha('#6366f1', 0.06) : 'transparent',
                        borderRadius: 2, transition: 'all 0.15s',
                      }}
                    >
                      Products
                    </Button>
                  </Box>
                )}

                {/* Dynamic nav items from backend */}
                {rootHeaderItems.map((item) => {
                  const children = getChildren(item.id);
                  if (children.length > 0) {
                    return <NavDropdown key={item.id} item={item} children={children} />;
                  }
                  return (
                    <Button
                      key={item.id}
                      component={RouterLink}
                      to={item.url}
                      target={item.newTab ? '_blank' : undefined}
                      color="inherit"
                      sx={{ fontWeight: 500, borderRadius: 2 }}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </Box>
            )}

            {/* Right Icons */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1 } }}>
              {isCommerceEnabled && (
                <>
                  <IconButton color="inherit" onClick={() => setSearchOpen(!searchOpen)}>
                    {searchOpen ? <X size={20} /> : <Search size={20} />}
                  </IconButton>

                  {isAuthenticated ? (
                    <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
                      <Button component={RouterLink} to="/profile" color="inherit">
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{user?.name}</Typography>
                      </Button>
                      <Button color="error" size="small" onClick={() => { dispatch(logout()); navigate('/'); }}>
                        Logout
                      </Button>
                    </Box>
                  ) : (
                    <Button component={RouterLink} to="/login" color="inherit" sx={{ display: { xs: 'none', sm: 'flex' }, fontWeight: 600 }}>
                      Login
                    </Button>
                  )}

                  <IconButton color="inherit" onClick={() => dispatch(openDrawer())} sx={{ position: 'relative' }}>
                    <Badge badgeContent={cartItems.length} color="error" sx={{ '& .MuiBadge-badge': { fontWeight: 800, fontSize: '0.65rem' } }}>
                      <ShoppingBag size={20} />
                    </Badge>
                  </IconButton>
                </>
              )}
            </Box>
          </Toolbar>
        </Container>

        {/* Search Bar */}
        {searchOpen && (
          <Box sx={{ bgcolor: alpha('#f8fafc', 0.98), borderTop: '1px solid', borderColor: 'divider', py: 2 }}>
            <Container maxWidth="md">
              <form onSubmit={handleSearch}>
                <Paper sx={{ p: '4px 8px', display: 'flex', alignItems: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', border: '2px solid', borderColor: alpha('#6366f1', 0.3), borderRadius: 3 }}>
                  <IconButton sx={{ p: 1, color: '#6366f1' }}><Search size={20} /></IconButton>
                  <InputBase sx={{ ml: 1, flex: 1, fontSize: '1rem' }} placeholder="Search products, parts, SKU..." autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  <Button type="submit" variant="contained" sx={{ borderRadius: 2, m: 0.5, background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', fontWeight: 700, px: 3 }}>Search</Button>
                </Paper>
              </form>
            </Container>
          </Box>
        )}

        {/* Mega Menu Flyout */}
        {!isMobile && megaMenuOpen && (
          <Box onMouseEnter={handleProductsMouseEnter} onMouseLeave={handleProductsMouseLeave} sx={{ position: 'relative' }}>
            <MegaMenu onClose={() => setMegaMenuOpen(false)} />
          </Box>
        )}
      </AppBar>

      {/* ── Mobile Drawer ── */}
      <Drawer anchor="left" open={mobileDrawerOpen} onClose={() => setMobileDrawerOpen(false)} PaperProps={{ sx: { width: 300 } }}>
        <Box sx={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', color: 'white', p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6" fontWeight={800}>{branding?.websiteName || 'Menu'}</Typography>
          <IconButton size="small" onClick={() => setMobileDrawerOpen(false)} sx={{ color: 'white' }}><X size={20} /></IconButton>
        </Box>

        <List>
          {/* Home */}
          {!hasHome && (
            <ListItem disablePadding>
              <ListItemButton component={RouterLink} to="/" onClick={() => setMobileDrawerOpen(false)}>
                <ListItemText primary="Home" primaryTypographyProps={{ fontWeight: 600 }} />
              </ListItemButton>
            </ListItem>
          )}

          {/* Products */}
          {isCommerceEnabled && (
            <>
              <ListItem disablePadding>
                <ListItemButton onClick={() => setMobileProductsOpen(!mobileProductsOpen)}>
                  <ListItemText primary="Products" primaryTypographyProps={{ fontWeight: 600 }} />
                  {mobileProductsOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </ListItemButton>
              </ListItem>
              <Collapse in={mobileProductsOpen}>
                <ListItemButton component={RouterLink} to="/products" onClick={() => setMobileDrawerOpen(false)} sx={{ pl: 4 }}>
                  <ListItemText primary="All Products" primaryTypographyProps={{ color: 'text.secondary' }} />
                </ListItemButton>
                <ListItemButton component={RouterLink} to="/products?featured=true" onClick={() => setMobileDrawerOpen(false)} sx={{ pl: 4 }}>
                  <ListItemText primary="Featured Products" primaryTypographyProps={{ color: 'text.secondary' }} />
                </ListItemButton>
              </Collapse>
            </>
          )}

          {/* Dynamic menus with nested support */}
          {rootHeaderItems.map((item) => {
            const children = getChildren(item.id);
            if (children.length > 0) {
              return (
                <React.Fragment key={item.id}>
                  <ListItem disablePadding>
                    <ListItemButton onClick={() => toggleMobileItem(item.id)}>
                      <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
                      {mobileExpandedItems[item.id] ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </ListItemButton>
                  </ListItem>
                  <Collapse in={!!mobileExpandedItems[item.id]}>
                    {/* Parent link itself */}
                    <ListItemButton component={RouterLink} to={item.url} onClick={() => setMobileDrawerOpen(false)} sx={{ pl: 4 }}>
                      <ListItemText primary={item.label} primaryTypographyProps={{ color: 'text.secondary', fontStyle: 'italic' }} />
                    </ListItemButton>
                    {children.map(child => (
                      <ListItemButton key={child.id} component={RouterLink} to={child.url} target={child.newTab ? '_blank' : undefined} onClick={() => setMobileDrawerOpen(false)} sx={{ pl: 4 }}>
                        <ListItemText primary={child.label} primaryTypographyProps={{ color: 'text.secondary' }} />
                      </ListItemButton>
                    ))}
                  </Collapse>
                </React.Fragment>
              );
            }
            return (
              <ListItem disablePadding key={item.id}>
                <ListItemButton component={RouterLink} to={item.url} target={item.newTab ? '_blank' : undefined} onClick={() => setMobileDrawerOpen(false)}>
                  <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: 600 }} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Drawer>
    </>
  );
};

export default Header;

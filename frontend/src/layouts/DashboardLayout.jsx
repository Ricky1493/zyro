import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Drawer, AppBar, Toolbar, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Typography, IconButton, Avatar,
  Tooltip, Collapse, Divider, useTheme, alpha, Badge, Menu,
  MenuItem, Breadcrumbs, Link as MuiLink, useMediaQuery, Button
} from '@mui/material';
import {
  Dashboard, Business, CreditCard, AccountTree,
  Settings, Assessment, Logout, Menu as MenuIcon,
  ExpandLess, ExpandMore, DarkMode, LightMode,
  Notifications, ChevronLeft, ChevronRight,
  Tune, Person, KeyboardArrowDown, Circle, Email,
} from '@mui/icons-material';
import { logoutAsync } from '../redux/slices/authSlice';
import { useAppTheme } from '../contexts/ThemeContext';

const DRAWER_EXPANDED = 260;
const DRAWER_COLLAPSED = 68;

const navItems = [
  { label: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
  { label: 'Companies', icon: <Business />, path: '/companies' },
  {
    label: 'Configurations',
    icon: <Settings />,
    children: [
      { label: 'Company Settings', icon: <Tune />, path: '/settings' },
      { label: 'Product Hierarchy', icon: <AccountTree />, path: '/hierarchy' },
    ],
  },
  { label: 'Subscriptions', icon: <CreditCard />, path: '/subscriptions' },
  { label: 'Reports', icon: <Assessment />, path: '/reports' },
];

// Build breadcrumb map
const ROUTE_LABELS = {
  '/dashboard': 'Dashboard',
  '/companies': 'Companies',
  '/companies/new': 'Add Company',
  '/settings': 'Company Settings',
  '/hierarchy': 'Product Hierarchy',
  '/subscriptions': 'Subscriptions',
  '/reports': 'Reports',
};

function useBreadcrumbs(pathname) {
  const parts = [{ label: 'Home', path: '/dashboard' }];
  if (pathname === '/dashboard') return parts;
  // Find matching route
  const label = ROUTE_LABELS[pathname];
  if (label) parts.push({ label, path: pathname });
  else if (pathname.includes('/companies/') && pathname.includes('/edit')) {
    parts.push({ label: 'Companies', path: '/companies' });
    parts.push({ label: 'Edit Company', path: pathname });
  } else if (pathname.includes('/companies/')) {
    parts.push({ label: 'Companies', path: '/companies' });
    parts.push({ label: 'Company Detail', path: pathname });
  }
  return parts;
}

export default function DashboardLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { mode, toggleTheme } = useAppTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.auth);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('zyro_sidebar_collapsed') === 'true';
  });
  const [configOpen, setConfigOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);

  const isLight = theme.palette.mode === 'light';
  const breadcrumbs = useBreadcrumbs(location.pathname);
  const drawerWidth = isMobile ? DRAWER_EXPANDED : (collapsed ? DRAWER_COLLAPSED : DRAWER_EXPANDED);

  const handleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('zyro_sidebar_collapsed', String(next));
  };

  const handleLogout = async () => {
    setAnchorEl(null);
    await dispatch(logoutAsync());
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  const navItemStyle = (active) => ({
    borderRadius: 6,
    mx: 1.5,
    mb: 0.5,
    minHeight: 36, // 20% reduced from 44
    color: active ? '#ffffff' : 'text.secondary',
    backgroundColor: active ? theme.palette.primary.main : 'transparent',
    '& .MuiListItemIcon-root': { color: active ? '#ffffff' : 'text.secondary' },
    '&:hover': {
      backgroundColor: active ? theme.palette.primary.main : alpha(theme.palette.primary.main, 0.05),
      color: active ? '#ffffff' : 'primary.main',
      '& .MuiListItemIcon-root': { color: active ? '#ffffff' : 'primary.main' },
    },
    transition: 'all 0.15s ease',
  });

  const DrawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Logo */}
      <Box sx={{
        px: collapsed ? 1 : 2.5, py: 1.5,
        display: 'flex', alignItems: 'center',
        gap: collapsed ? 0 : 1.5,
        justifyContent: collapsed ? 'center' : 'flex-start',
        minHeight: 52, flexShrink: 0,
      }}>
        <Box sx={{
          width: 36, height: 36, borderRadius: '4px', flexShrink: 0,
          backgroundColor: 'primary.main',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 4px 12px rgba(39,176,139,0.3)',
        }}>
          <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: '1.2rem', lineHeight: 1 }}>Z</Typography>
        </Box>
        {!collapsed && (
          <Box>
            <Typography sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1, fontSize: '1.05rem' }}>Zyro</Typography>
            <Typography sx={{ color: 'primary.main', fontSize: '0.6rem', letterSpacing: '0.12em', fontWeight: 700 }}>
              SUPER ADMIN
            </Typography>
          </Box>
        )}
      </Box>

      <Divider />

      {/* Nav Items */}
      <List sx={{ flex: 1, pt: 1.5, px: 0, overflowY: 'auto', overflowX: 'hidden' }}>
        {navItems.map((item) => {
          if (item.children) {
            if (collapsed) {
              return (
                <Tooltip key={item.label} title={item.label} placement="right" arrow>
                  <ListItem disablePadding>
                    <ListItemButton
                      onClick={() => { setCollapsed(false); localStorage.setItem('zyro_sidebar_collapsed', 'false'); setConfigOpen(true); }}
                      sx={{ ...navItemStyle(false), justifyContent: 'center', px: 1 }}
                    >
                      <ListItemIcon sx={{ minWidth: 0, color: 'text.secondary', justifyContent: 'center' }}>{item.icon}</ListItemIcon>
                    </ListItemButton>
                  </ListItem>
                </Tooltip>
              );
            }
            return (
              <React.Fragment key={item.label}>
                <ListItem disablePadding>
                  <ListItemButton onClick={() => setConfigOpen(!configOpen)} sx={navItemStyle(false)}>
                    <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 600 }} />
                    {configOpen ? <ExpandLess fontSize="small" sx={{ color: 'text.secondary' }} /> : <ExpandMore fontSize="small" sx={{ color: 'text.secondary' }} />}
                  </ListItemButton>
                </ListItem>
                <Collapse in={configOpen} timeout="auto">
                  <List disablePadding>
                    {item.children.map((child) => (
                      <ListItem key={child.path} disablePadding>
                        <ListItemButton
                          onClick={() => { navigate(child.path); setMobileOpen(false); }}
                          sx={{ ...navItemStyle(isActive(child.path)), pl: 5 }}
                        >
                          <ListItemIcon sx={{ minWidth: 30, '& svg': { fontSize: '1rem' } }}>
                            {child.icon}
                          </ListItemIcon>
                          <ListItemText primary={child.label} primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: 500 }} />
                          {isActive(child.path) && (
                            <Box sx={{
                              width: 6, height: 6, borderRadius: '4px',
                              bgcolor: '#ffffff', flexShrink: 0,
                            }} />
                          )}
                        </ListItemButton>
                      </ListItem>
                    ))}
                  </List>
                </Collapse>
              </React.Fragment>
            );
          }

          const active = isActive(item.path);
          return (
            <Tooltip key={item.path} title={collapsed ? item.label : ''} placement="right" arrow>
              <ListItem disablePadding>
                <ListItemButton
                  onClick={() => { navigate(item.path); setMobileOpen(false); }}
                  sx={{
                    ...navItemStyle(active),
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    px: collapsed ? 1 : 2,
                  }}
                >
                  <ListItemIcon sx={{
                    minWidth: collapsed ? 0 : 36,
                    justifyContent: 'center',
                  }}>
                    {item.icon}
                  </ListItemIcon>
                  {!collapsed && (
                    <>
                      <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 600 }} />
                      {active && (
                        <Box sx={{ width: 6, height: 6, borderRadius: '4px', bgcolor: '#ffffff', flexShrink: 0 }} />
                      )}
                    </>
                  )}
                </ListItemButton>
              </ListItem>
            </Tooltip>
          );
        })}
      </List>

      <Divider />

      {/* User Footer + Collapse Toggle */}
      <Box sx={{ p: collapsed ? 1 : 1.5, flexShrink: 0 }}>
        {/* User info */}
        {!collapsed && (
          <Box sx={{
            display: 'flex', alignItems: 'center', gap: 1.5,
            p: 1, borderRadius: 1,
            '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.04) },
            cursor: 'pointer', transition: 'background 0.15s',
            mb: 1,
          }}>
            <Avatar sx={{
              width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.875rem', fontWeight: 700, flexShrink: 0,
            }}>
              {user?.fullName?.[0] ?? 'A'}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }} noWrap>
                {user?.fullName ?? 'Super Admin'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }} noWrap>
                {user?.email ?? 'admin@zyro.com'}
              </Typography>
            </Box>
          </Box>
        )}
        {collapsed && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.875rem', fontWeight: 700 }}>
              {user?.fullName?.[0] ?? 'A'}
            </Avatar>
          </Box>
        )}

        {/* Collapse toggle — desktop only */}
        {!isMobile && (
          <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
            <ListItemButton
              onClick={handleCollapse}
              sx={{
                borderRadius: 1, justifyContent: 'center',
                py: 0.75, color: 'text.secondary',
                '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.05), color: 'primary.main' },
              }}
            >
              {collapsed
                ? <ChevronRight fontSize="small" />
                : <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ChevronLeft fontSize="small" />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>Collapse</Typography>
                </Box>
              }
            </ListItemButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar Desktop */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          display: { xs: 'none', md: 'block' },
          transition: 'width 0.2s ease',
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            transition: 'width 0.2s ease',
            overflowX: 'hidden',
          },
        }}
      >
        {DrawerContent}
      </Drawer>

      {/* Sidebar Mobile */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_EXPANDED },
        }}
      >
        {DrawerContent}
      </Drawer>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        {/* Top AppBar */}
        <AppBar position="sticky" elevation={0}>
          <Toolbar sx={{ minHeight: 52, gap: 1 }}>
            {/* Mobile menu toggle */}
            <IconButton
              edge="start"
              sx={{ display: { md: 'none' } }}
              onClick={() => setMobileOpen(true)}
            >
              <MenuIcon />
            </IconButton>

            {/* Page title on mobile */}
            <Typography variant="h6" sx={{ fontWeight: 700, display: { xs: 'block', md: 'none' } }}>
              Zyro
            </Typography>

            {/* Breadcrumbs - Desktop */}
            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <Breadcrumbs separator="›" sx={{ fontSize: '0.8125rem' }}>
                {breadcrumbs.map((crumb, i) => {
                  const isLast = i === breadcrumbs.length - 1;
                  return isLast ? (
                    <Typography key={crumb.path} sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary' }}>
                      {crumb.label}
                    </Typography>
                  ) : (
                    <MuiLink
                      key={crumb.path}
                      component="button"
                      underline="hover"
                      sx={{ fontSize: '0.8125rem', color: 'text.secondary', cursor: 'pointer', fontWeight: 500 }}
                      onClick={() => navigate(crumb.path)}
                    >
                      {crumb.label}
                    </MuiLink>
                  );
                })}
              </Breadcrumbs>
            </Box>

            <Box sx={{ flex: 1 }} />

            {/* System Online indicator */}
            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.5 }}>
              <Circle sx={{ fontSize: 8, color: 'success.main' }} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                Online
              </Typography>
            </Box>

            {/* Theme Toggle */}
            <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
              <IconButton onClick={toggleTheme} size="small" sx={{ color: 'text.secondary', ml: 0.5 }}>
                {mode === 'dark'
                  ? <LightMode fontSize="small" />
                  : <DarkMode fontSize="small" />
                }
              </IconButton>
            </Tooltip>

            {/* Notifications */}
            <Tooltip title="Notifications">
              <IconButton size="small" sx={{ color: 'text.secondary' }}>
                <Badge badgeContent={3} color="error" sx={{ '& .MuiBadge-badge': { fontSize: '0.65rem', minWidth: 16, height: 16 } }}>
                  <Notifications fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            {/* User Avatar Menu */}
            <Tooltip title="Account">
              <Box
                onClick={(e) => setAnchorEl(e.currentTarget)}
                sx={{
                  display: 'flex', alignItems: 'center', gap: 1, ml: 0.5, cursor: 'pointer',
                  p: '4px 10px 4px 4px', borderRadius: 1,
                  border: `1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'}`,
                  '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.05) },
                  transition: 'background 0.15s',
                }}
              >
                <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: '0.75rem', fontWeight: 700 }}>
                  {user?.fullName?.[0] ?? 'A'}
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 600, display: { xs: 'none', sm: 'block' }, maxWidth: 120 }} noWrap>
                  {user?.fullName ?? 'Super Admin'}
                </Typography>
                <KeyboardArrowDown fontSize="small" sx={{ color: 'text.secondary', fontSize: 16 }} />
              </Box>
            </Tooltip>

            <Menu
              anchorEl={anchorEl}
              open={!!anchorEl}
              onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                sx: { mt: 1, minWidth: 180, borderRadius: 1, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' },
              }}
            >
              <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{user?.fullName ?? 'Super Admin'}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{user?.email ?? 'admin@zyro.com'}</Typography>
              </Box>
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/profile'); }} sx={{ mt: 0.5, gap: 1.5 }}>
                <Person fontSize="small" sx={{ color: 'text.secondary' }} />
                <Typography variant="body2">My Profile</Typography>
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout} sx={{ gap: 1.5, color: 'error.main' }}>
                <Logout fontSize="small" />
                <Typography variant="body2" sx={{ color: 'error.main', fontWeight: 600 }}>Logout</Typography>
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box
          component="main"
          sx={{
            flex: 1,
            p: { xs: 2, sm: 2.5, md: 3 },
            overflow: 'auto',
            maxWidth: '100%',
          }}
        >
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

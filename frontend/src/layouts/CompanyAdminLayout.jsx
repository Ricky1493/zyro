import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Drawer, AppBar, Toolbar, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Typography, IconButton, Avatar,
  Tooltip, Divider, useTheme, alpha, Badge, Menu, Button,
  MenuItem, Breadcrumbs, Link as MuiLink, useMediaQuery, Collapse,
  TextField, InputAdornment
} from '@mui/material';
import {
  Dashboard, People, Security, Settings, History, Logout, Menu as MenuIcon,
  DarkMode, LightMode, Notifications, ChevronLeft, ChevronRight,
  Person, KeyboardArrowDown, Circle, Business, Contacts, Assessment,
  Inventory2, Category as CategoryIcon, ExpandLess, ExpandMore, Tune,
  Receipt, LocalShipping, LocationOn, Map, Web, Search, Close,
  Description, FormatListNumbered, AltRoute, Storefront,
  AccountBalance, PointOfSale, Calculate, PhoneCallback, Speed, TrackChanges, TrendingUp, ViewKanban
} from '@mui/icons-material';
import { caLogoutAsync } from '../redux/slices/caAuthSlice';
import { useAppTheme } from '../contexts/ThemeContext';
import { fetchHierarchyLevels } from '../redux/slices/catalogSlice';
import { useEffect } from 'react';
import { commerceConfigService, moduleService, brandingService, companyService } from '../services/apiServices';
import { getImageUrl } from '../utils/imageUtils';
import AdminGlobalSearchModal from '../components/common/AdminGlobalSearchModal';

const DRAWER_EXPANDED = 260;
const DRAWER_COLLAPSED = 68;

const workspaceNavItems = [
  { label: 'Dashboard', icon: <Dashboard />, path: '/ca/dashboard' },
];

const crmNavItems = [
  { label: 'CRM Dashboard', icon: <Assessment fontSize="small" />, path: '/ca/crm/dashboard' },
  {
    label: 'Leads',
    icon: <Contacts fontSize="small" />,
    path: '/ca/crm/leads',
    matchPaths: ['/ca/crm/follow-ups', '/ca/crm/scoring', '/ca/crm/aging'],
  },
  {
    label: 'Deals',
    icon: <ViewKanban fontSize="small" />,
    path: '/ca/crm/deals/kanban',
    matchPaths: ['/ca/crm/deals'],
  },
  { label: 'Quotations', icon: <Receipt fontSize="small" />, path: '/ca/crm/quotes' },
  { label: 'Deal Invoices', icon: <Receipt fontSize="small" />, path: '/ca/crm/deal-invoices' },
  {
    label: 'Reports & Activity',
    icon: <TrendingUp fontSize="small" />,
    path: '/ca/crm/reports',
    matchPaths: ['/ca/crm/targets', '/ca/crm/performance'],
  },
];

const fieldSalesNavItems = [
  { label: 'Visit Dashboard', icon: <Assessment fontSize="small" />, path: '/ca/field-sales/dashboard' },
  { label: 'Live Operations Map', icon: <Map fontSize="small" />, path: '/ca/field-sales/map-view' },
  { label: 'Visit Management', icon: <LocationOn fontSize="small" />, path: '/ca/field-sales/visits' },
  { label: 'Route Master', icon: <AltRoute fontSize="small" />, path: '/ca/field-sales/routes' },
  { label: 'Visit Customers', icon: <Storefront fontSize="small" />, path: '/ca/field-sales/customers' },
  { label: 'Beat Plans', icon: <AltRoute fontSize="small" />, path: '/ca/field-sales/beat-plans' },
];

const employeeNavItems = [
  { label: 'Employees', icon: <People fontSize="small" />, path: '/ca/employees' },
  { label: 'Roles & Permissions', icon: <Security fontSize="small" />, path: '/ca/roles' },
];

const configNavItems = [
  { label: 'State Master', icon: <LocationOn fontSize="small" />, path: '/ca/crm/states' },
  { label: 'City Master', icon: <LocationOn fontSize="small" />, path: '/ca/crm/cities' },
  { label: 'Company Settings', icon: <Settings fontSize="small" />, path: '/ca/settings' },
  { label: 'Audit Logs', icon: <History fontSize="small" />, path: '/ca/audit-logs' },
];

const catalogNavItems = [
  { label: 'Catalog Dashboard', path: '/ca/catalog/dashboard', icon: <Assessment fontSize="small" /> },
  { label: 'Hierarchy Nodes', path: '/ca/catalog/nodes', icon: <CategoryIcon fontSize="small" /> },
  { label: 'Products', path: '/ca/catalog/products', icon: <Inventory2 fontSize="small" /> },
  { label: 'Catalog Reports', path: '/ca/catalog/reports', icon: <Assessment fontSize="small" /> },
];

const inventoryNavItems = [
  { label: 'Inventory Dashboard', path: '/ca/inventory/dashboard', icon: <Assessment fontSize="small" /> },
  { label: 'Warehouses', path: '/ca/inventory/warehouses', icon: <Business fontSize="small" /> },
  { label: 'Opening Stock', path: '/ca/inventory/opening-stock', icon: <Inventory2 fontSize="small" /> },
  { label: 'Stock Ledger', path: '/ca/inventory/ledger', icon: <History fontSize="small" /> },
  { label: 'Stock Transfer', path: '/ca/inventory/transfers', icon: <LocalShipping fontSize="small" /> },
  { label: 'Stock Adjustment', path: '/ca/inventory/adjustments', icon: <Tune fontSize="small" /> },
  { label: 'Stock Reservation', path: '/ca/inventory/reservations', icon: <Inventory2 fontSize="small" /> },
  { label: 'Serial Numbers', path: '/ca/inventory/serial-numbers', icon: <Receipt fontSize="small" /> },
  { label: 'Batch Tracking', path: '/ca/inventory/batches', icon: <CategoryIcon fontSize="small" /> },
  { label: 'Inventory Reports', path: '/ca/inventory/reports', icon: <Assessment fontSize="small" /> },
];

const networkNavItems = [
  { label: 'Network Dashboard', path: '/ca/network/dashboard', icon: <Assessment fontSize="small" /> },
  { label: 'Customers', path: '/ca/commerce/customers', icon: <Contacts fontSize="small" /> },
  { label: 'Customer Addresses', path: '/ca/commerce/customers/addresses', icon: <Receipt fontSize="small" /> },
  { label: 'Dealers', path: '/ca/commerce/dealers', icon: <Business fontSize="small" /> },
  { label: 'Dealer Addresses', path: '/ca/commerce/dealers/addresses', icon: <Receipt fontSize="small" /> },
  { label: 'Dealer Pricing', path: '/ca/commerce/dealers/pricing', icon: <Receipt fontSize="small" /> },
  { label: 'Dealer Credit', path: '/ca/commerce/dealers/credit', icon: <Receipt fontSize="small" /> },
  { label: 'Outstanding Tracking', path: '/ca/commerce/dealers/outstanding', icon: <Receipt fontSize="small" /> },
];

const ordersNavItems = [
  { label: 'Order Dashboard', path: '/ca/commerce/order-dashboard', icon: <Assessment fontSize="small" /> },
  { label: 'Sales Orders', path: '/ca/commerce/orders', icon: <Receipt fontSize="small" /> },
  { label: 'Dispatches', path: '/ca/commerce/dispatch', icon: <LocalShipping fontSize="small" /> },
  { label: 'Returns', path: '/ca/commerce/returns', icon: <Receipt fontSize="small" /> },
  { label: 'Order Reports', path: '/ca/commerce/order-reports', icon: <Assessment fontSize="small" /> },
];

const billingNavItems = [
  { label: 'Billing Dashboard', path: '/ca/billing/dashboard', icon: <Assessment fontSize="small" /> },
  { label: 'Retail POS', path: '/ca/billing/pos', icon: <PointOfSale fontSize="small" /> },
  { label: 'Sales & Invoices', path: '/ca/billing/sales', icon: <Receipt fontSize="small" /> },
  { label: 'Purchases & Bills', path: '/ca/billing/purchases', icon: <Calculate fontSize="small" /> },
  { label: 'Parties (Customers & Vendors)', path: '/ca/billing/parties', icon: <Contacts fontSize="small" /> },
  { label: 'Stock & Inventory', path: '/ca/billing/stock', icon: <Inventory2 fontSize="small" /> },
  { label: 'Accounting & Vouchers', path: '/ca/billing/accounting', icon: <AccountBalance fontSize="small" /> },
  { label: 'GST Reports', path: '/ca/billing/gst', icon: <Assessment fontSize="small" /> },
];

const websiteNavItems = [
  { label: 'Website Settings', path: '/ca/website', icon: <Settings fontSize="small" /> },
  { label: 'Page Management', path: '/ca/website/pages', icon: <Description fontSize="small" /> },
  { label: 'Navigation Menu', path: '/ca/website/menus', icon: <FormatListNumbered fontSize="small" /> },
  { label: 'Footer Management', path: '/ca/website/footer', icon: <Description fontSize="small" /> },
  { label: 'Homepage Builder', path: '/ca/website/homepage', icon: <Web fontSize="small" /> },
  { label: 'Media Library', path: '/ca/website/media', icon: <Web fontSize="small" /> },
  { label: 'SEO Settings', path: '/ca/website/seo', icon: <Settings fontSize="small" /> },
  { label: 'Forms', path: '/ca/website/forms', icon: <Description fontSize="small" /> },
  { label: 'Analytics', path: '/ca/website/analytics', icon: <Assessment fontSize="small" /> },
  { label: 'Banner Management', path: '/ca/website/banners', icon: <Web fontSize="small" /> },
  { label: 'Blog Management', path: '/ca/website/blogs', icon: <Description fontSize="small" /> },
  { label: 'Testimonials', path: '/ca/website/testimonials', icon: <Description fontSize="small" /> },
  { label: 'FAQs', path: '/ca/website/faqs', icon: <Description fontSize="small" /> },
];

const ROUTE_LABELS = {
  '/ca/dashboard': 'Dashboard',
  '/ca/crm/dashboard': 'CRM Dashboard',
  '/ca/crm/deals': 'Deals Pipeline',
  '/ca/crm/deals/kanban': 'Deals Pipeline',
  '/ca/crm/deals/list': 'Opportunities Directory',
  '/ca/crm/quotes': 'Quotations & CPQ',
  '/ca/crm/quotes/new': 'Create Quotation',
  '/ca/crm/leads': 'Lead Management',
  '/ca/crm/follow-ups': 'Follow Up',
  '/ca/crm/scoring': 'Lead scoring',
  '/ca/crm/invoices': 'Tax & Proforma Invoice',
  '/ca/crm/deal-invoices': 'CRM Deal Invoices',
  '/ca/crm/aging': 'Lead Aging & Updates',
  '/ca/crm/targets': 'Target Setting',
  '/ca/crm/performance': 'Performance Tracking',
  '/ca/crm/reports': 'CRM Reports',
  '/ca/field-sales/dashboard': 'Visit Dashboard',
  '/ca/field-sales/map-view': 'Live Operations Map',
  '/ca/field-sales/visits': 'Visit Management',
  '/ca/field-sales/routes': 'Route Master',
  '/ca/field-sales/customers': 'Visit Customers',
  '/ca/field-sales/beat-plans': 'Beat Plans',
  '/ca/catalog/dashboard': 'Catalog Dashboard',
  '/ca/inventory/dashboard': 'Inventory Dashboard',
  '/ca/commerce/order-dashboard': 'Order Dashboard',
  '/ca/billing/dashboard': 'Billing Dashboard',
  '/ca/billing/pos': 'Retail POS',
  '/ca/billing/sales': 'Sales & Invoices',
  '/ca/billing/purchases': 'Purchases & Bills',
  '/ca/billing/parties': 'Parties (Customers & Vendors)',
  '/ca/billing/stock': 'Stock & Inventory',
  '/ca/billing/accounting': 'Accounting & Books',
  '/ca/billing/gst': 'GST Reports',
  '/ca/website': 'Website Settings',
  '/ca/website/homepage': 'Homepage Management',
  '/ca/website/banners': 'Banner Management',
  '/ca/website/pages': 'Static Pages',
  '/ca/website/blogs': 'Blog Management',
  '/ca/website/testimonials': 'Testimonials',
  '/ca/website/faqs': 'FAQs',
  '/ca/website/media': 'Media Library',
  '/ca/crm/states': 'State Master',
  '/ca/crm/cities': 'City Master',
  '/ca/employees': 'Employees',
  '/ca/roles': 'Roles & Permissions',
  '/ca/settings': 'Settings',
  '/ca/network/dashboard': 'Network Dashboard',
  '/ca/audit-logs': 'Audit Logs',
};

export function isVisitOnlyUser(role) {
  if (!role) return false;
  const lower = role.toLowerCase();
  return lower === 'field sales manager' ||
    lower === 'field sales executive' ||
    lower === 'visit manager' ||
    lower === 'visit executive' ||
    (lower.includes('field sales') && !lower.includes('crm')) ||
    (lower.includes('visit') && !lower.includes('crm'));
}

function useBreadcrumbs(pathname, isVisitOnly = false) {
  const defaultHome = isVisitOnly ? '/ca/field-sales/dashboard' : '/ca/dashboard';
  const defaultLabel = isVisitOnly ? 'Visit Dashboard' : 'Home';
  const parts = [{ label: defaultLabel, path: defaultHome }];
  if (pathname === defaultHome || pathname === '/ca/dashboard') return parts;
  const label = ROUTE_LABELS[pathname];
  if (label) parts.push({ label, path: pathname });
  else if (pathname.includes('/ca/employees/') && pathname.includes('/edit')) {
    parts.push({ label: 'Employees', path: '/ca/employees' });
    parts.push({ label: 'Edit Employee', path: pathname });
  } else if (pathname.includes('/ca/employees/new')) {
    parts.push({ label: 'Employees', path: '/ca/employees' });
    parts.push({ label: 'New Employee', path: pathname });
  } else if (pathname.includes('/ca/roles/')) {
    parts.push({ label: 'Roles & Permissions', path: '/ca/roles' });
    parts.push({ label: 'Role Detail', path: pathname });
  }
  return parts;
}

export default function CompanyAdminLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { mode, toggleTheme } = useAppTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.caAuth);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('ca_sidebar_collapsed') === 'true');
  const [anchorEl, setAnchorEl] = useState(null);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [navFilter, setNavFilter] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setGlobalSearchOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  const [openSections, setOpenSections] = useState({
    workspace: true,
    crm: true,
    fieldSales: true,
    employees: true,
    config: false,
    catalog: true,
    inventory: true,
    network: true,
    orders: true,
    website: false,
  });

  const toggleSection = (key) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    const p = location.pathname;
    if (p.startsWith('/ca/crm')) {
      setOpenSections(prev => ({ ...prev, crm: true }));
    } else if (p.startsWith('/ca/field-sales')) {
      setOpenSections(prev => ({ ...prev, fieldSales: true }));
    } else if (p.startsWith('/ca/employees') || p.startsWith('/ca/roles')) {
      setOpenSections(prev => ({ ...prev, employees: true }));
    } else if (p.startsWith('/ca/config') || p.startsWith('/ca/crm/states') || p.startsWith('/ca/crm/cities') || p.startsWith('/ca/settings') || p.startsWith('/ca/audit-logs')) {
      setOpenSections(prev => ({ ...prev, config: true }));
    } else if (p.startsWith('/ca/catalog')) {
      setOpenSections(prev => ({ ...prev, catalog: true }));
    } else if (p.startsWith('/ca/inventory')) {
      setOpenSections(prev => ({ ...prev, inventory: true }));
    } else if (p.startsWith('/ca/network') || p.startsWith('/ca/commerce/dealers') || p.startsWith('/ca/commerce/customers')) {
      setOpenSections(prev => ({ ...prev, network: true }));
    } else if (p.startsWith('/ca/commerce/order') || p.startsWith('/ca/commerce/dispatch') || p.startsWith('/ca/commerce/returns')) {
      setOpenSections(prev => ({ ...prev, orders: true }));
    } else if (p.startsWith('/ca/billing')) {
      setOpenSections(prev => ({ ...prev, billing: true }));
    } else if (p.startsWith('/ca/website')) {
      setOpenSections(prev => ({ ...prev, website: true }));
    }
  }, [location.pathname]);

  const [commerceConfig, setCommerceConfig] = useState(null);
  const [modulesConfig, setModulesConfig] = useState(null);
  const [brandingConfig, setBrandingConfig] = useState(null);
  const [companyMaster, setCompanyMaster] = useState(null);

  const { hierarchyLevels } = useSelector(s => s.catalog);

  useEffect(() => {
    if (user?.companyId) {
      dispatch(fetchHierarchyLevels(user.companyId));
      commerceConfigService.get(user.companyId).then(({ data }) => {
        setCommerceConfig(data.data);
      }).catch(err => console.error(err));
      moduleService.get(user.companyId).then(({ data }) => {
        setModulesConfig(data.data);
      }).catch(err => console.error(err));
      brandingService.get(user.companyId).then(({ data }) => {
        setBrandingConfig(data.data);
      }).catch(err => console.error(err));
      companyService.getById(user.companyId).then(({ data }) => {
        setCompanyMaster(data.data);
      }).catch(err => console.error(err));
    }
  }, [user]);

  const isVisitOnly = isVisitOnlyUser(user?.roleName);
  const isLight = theme.palette.mode === 'light';
  const breadcrumbs = useBreadcrumbs(location.pathname, isVisitOnly);
  const drawerWidth = isMobile ? DRAWER_EXPANDED : (collapsed ? DRAWER_COLLAPSED : DRAWER_EXPANDED);

  const themeColor = user?.themeColor || theme.palette.primary.main;

  const handleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem('ca_sidebar_collapsed', String(next));
  };

  const handleLogout = async () => {
    setAnchorEl(null);
    await dispatch(caLogoutAsync());
    navigate('/ca/login');
  };

  const isActive = (path, matchPaths = []) =>
    location.pathname === path ||
    location.pathname.startsWith(path + '/') ||
    matchPaths.some(mp => location.pathname === mp || location.pathname.startsWith(mp + '/'));

  const hasAccess = (path) => {
    if (!user) return false;
    const role = user.roleName;
    if (role === 'Company Admin' || role === 'Super Admin') return true;

    // Visit-only users are strictly restricted to Field Sales module
    if (isVisitOnlyUser(role)) {
      return path.startsWith('/ca/field-sales');
    }

    // Everyone else gets the main dashboard
    if (path === '/ca/dashboard') return true;
    if (path.startsWith('/ca/network')) return hasAccess('/ca/commerce/customers');

    if (role === 'Sales Executive') {
      // Sales Exec manages leads, follow-ups, and field sales
      return path.startsWith('/ca/crm') || path.startsWith('/ca/field-sales');
    }

    if (role === 'Sales Manager' || role?.toLowerCase().includes('sales')) {
      // Sales Manager manages team, leads, and field sales
      return path.startsWith('/ca/crm') || path.startsWith('/ca/field-sales');
    }

    if (role === 'Inventory Manager') {
      return path.startsWith('/ca/inventory');
    }

    if (role === 'Order Executive') {
      return path.startsWith('/ca/commerce/order') ||
        path.startsWith('/ca/commerce/orders') ||
        path.startsWith('/ca/commerce/dispatch') ||
        path.startsWith('/ca/commerce/returns');
    }

    if (role === 'Product Manager') {
      return path.startsWith('/ca/catalog');
    }

    if (role === 'Website Manager') {
      return path.startsWith('/ca/website');
    }

    // By default, deny access
    return false;
  };

  // Auto-redirect visit-only users away from /ca/dashboard to /ca/field-sales/dashboard
  useEffect(() => {
    if (isVisitOnlyUser(user?.roleName)) {
      if (location.pathname === '/ca' || location.pathname === '/ca/' || location.pathname === '/ca/dashboard') {
        navigate('/ca/field-sales/dashboard', { replace: true });
      }
    }
  }, [user, location.pathname, navigate]);

  const navItemStyle = (active) => ({
    borderRadius: 1, mx: 1, mb: 0.35, minHeight: 34,
    position: 'relative',
    overflow: 'hidden',
    color: active ? themeColor : 'text.secondary',
    backgroundColor: active ? alpha(themeColor, 0.09) : 'transparent',
    '& .MuiListItemIcon-root': { color: active ? themeColor : 'text.secondary' },
    '&:hover': {
      backgroundColor: alpha(themeColor, 0.05), color: themeColor,
      '& .MuiListItemIcon-root': { color: themeColor },
    },
    transition: 'all 0.15s ease',
    ...(active && {
      '&::before': {
        content: '""',
        position: 'absolute',
        left: 0,
        top: '15%',
        bottom: '15%',
        width: 4,
        borderRadius: '0 4px 4px 0',
        backgroundColor: themeColor,
      }
    })
  });

  const renderNavSection = (title, items, key, sectionIcon) => {
    let accessibleItems = items.filter(item => hasAccess(item.path));
    if (navFilter.trim()) {
      const q = navFilter.trim().toLowerCase();
      accessibleItems = accessibleItems.filter(item =>
        item.label.toLowerCase().includes(q) ||
        (title && title.toLowerCase().includes(q))
      );
    }
    if (accessibleItems.length === 0) return null;

    const isOpen = Boolean(navFilter.trim()) || (openSections[key] !== false);

    if (collapsed) {
      return (
        <Box key={key || title} sx={{ mb: 0.5 }}>
          {title && <Divider sx={{ my: 0.75, mx: 1.5 }} />}
          {accessibleItems.map((item) => {
            const active = isActive(item.path, item.matchPaths);
            return (
              <Tooltip key={item.path} title={item.label} placement="right" arrow>
                <ListItem disablePadding>
                  <ListItemButton
                    onClick={() => { navigate(item.path); setMobileOpen(false); }}
                    sx={{
                      ...navItemStyle(active),
                      justifyContent: 'center',
                      px: 1,
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 0, justifyContent: 'center' }}>
                      {item.badge ? (
                        <Badge badgeContent={item.badge} color="error" variant="dot">
                          {item.icon}
                        </Badge>
                      ) : item.icon}
                    </ListItemIcon>
                  </ListItemButton>
                </ListItem>
              </Tooltip>
            );
          })}
        </Box>
      );
    }

    return (
      <Box key={key || title} sx={{ mb: 0.5 }}>
        {title && (
          <Box
            onClick={() => toggleSection(key)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              px: 2,
              py: 0.8,
              cursor: 'pointer',
              borderRadius: 1,
              mx: 1,
              mb: 0.3,
              transition: 'all 0.15s ease',
              '&:hover': { bgcolor: alpha(themeColor, 0.06) },
            }}
          >
            {sectionIcon && (
              <Box sx={{ mr: 1, display: 'flex', alignItems: 'center', color: isOpen ? themeColor : 'text.disabled' }}>
                {sectionIcon}
              </Box>
            )}
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: isOpen ? themeColor : 'text.disabled',
                textTransform: 'uppercase',
                fontSize: '0.68rem',
                flex: 1,
              }}
            >
              {title}
            </Typography>
            {isOpen ? (
              <ExpandLess sx={{ fontSize: 18, color: 'text.disabled' }} />
            ) : (
              <ExpandMore sx={{ fontSize: 18, color: 'text.disabled' }} />
            )}
          </Box>
        )}

        <Collapse in={!title || isOpen} timeout="auto" unmountOnExit={false}>
          {accessibleItems.map((item) => {
            const active = isActive(item.path, item.matchPaths);
            return (
              <ListItem key={item.path} disablePadding>
                <ListItemButton
                  onClick={() => { navigate(item.path); setMobileOpen(false); }}
                  sx={{
                    ...navItemStyle(active),
                    pl: title ? 3.5 : 2,
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 32, justifyContent: 'flex-start', color: active ? themeColor : 'text.disabled' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography sx={{ fontSize: '0.82rem', fontWeight: active ? 700 : 500 }}>
                        {item.label}
                      </Typography>
                    }
                  />
                  {item.badge && (
                    <Box sx={{
                      bgcolor: 'error.main', color: 'white', px: 1, py: 0.25,
                      borderRadius: '4px', fontSize: '0.7rem', fontWeight: 700, mr: active ? 1 : 0
                    }}>
                      {item.badge}
                    </Box>
                  )}
                  {active && <Box sx={{ width: 5, height: 5, borderRadius: '1px', bgcolor: themeColor, flexShrink: 0 }} />}
                </ListItemButton>
              </ListItem>
            );
          })}
        </Collapse>
      </Box>
    );
  };

  const DrawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box sx={{
        px: collapsed ? 1 : 2.5, py: 1.5, display: 'flex', alignItems: 'center',
        gap: collapsed ? 0 : 1.5, justifyContent: collapsed ? 'center' : 'flex-start',
        minHeight: 52, flexShrink: 0,
      }}>
        <Box sx={{
          width: 36, height: 36, borderRadius: '6px', flexShrink: 0,
          background: `linear-gradient(135deg, ${themeColor}, ${alpha(themeColor, 0.8)})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 12px ${alpha(themeColor, 0.25)}`,
          overflow: 'hidden'
        }}>
          {brandingConfig?.logoUrl || companyMaster?.logoUrl ? (
            <img src={getImageUrl(brandingConfig?.logoUrl || companyMaster?.logoUrl)} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#fff' }} />
          ) : (
            <Business sx={{ color: '#fff', fontSize: 20 }} />
          )}
        </Box>
        {!collapsed && (
          <Box>
            <Typography sx={{ fontWeight: 800, color: 'text.primary', lineHeight: 1, fontSize: '1.05rem' }}>
              {user?.companyName || 'Company Portal'}
            </Typography>
            <Typography sx={{ color: themeColor, fontSize: '0.6rem', letterSpacing: '0.12em', fontWeight: 700, mt: 0.5 }}>
              WORKSPACE
            </Typography>
          </Box>
        )}
      </Box>

      <Divider />

      {/* Side Nav Bar Search Filter */}
      {!collapsed ? (
        <Box sx={{ px: 1.5, py: 1, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search navigation..."
            value={navFilter}
            onChange={(e) => setNavFilter(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 17, color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: navFilter ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setNavFilter('')} sx={{ p: 0.25 }}>
                    <Close sx={{ fontSize: 13 }} />
                  </IconButton>
                </InputAdornment>
              ) : null,
              sx: {
                fontSize: '0.78rem',
                height: 32,
                borderRadius: 1,
                bgcolor: isLight ? alpha(theme.palette.text.primary, 0.03) : alpha('#fff', 0.04),
                '& fieldset': { borderColor: alpha(theme.palette.divider, 0.8) },
                '&:hover fieldset': { borderColor: themeColor },
                '&.Mui-focused fieldset': { borderColor: themeColor, borderWidth: '1px' }
              }
            }}
          />
        </Box>
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 0.8, borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Tooltip title="Search sidebar (click to expand)" placement="right">
            <IconButton size="small" onClick={() => setCollapsed(false)} sx={{ color: 'text.secondary' }}>
              <Search sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <List sx={{ flex: 1, pt: 1, px: 0, overflowY: 'auto', overflowX: 'hidden' }}>
        {isVisitOnly ? (
          renderNavSection('Field Sales', fieldSalesNavItems, 'fieldSales', <AltRoute sx={{ fontSize: 16 }} />)
        ) : (
          <>
            {/* Workspace Hub */}
            {renderNavSection(null, workspaceNavItems, 'workspace')}

            {/* CRM Module */}
            {modulesConfig?.crmEnabled !== false && renderNavSection('CRM', crmNavItems, 'crm', <Contacts sx={{ fontSize: 16 }} />)}

            {/* Field Sales & Visit Management Module */}
            {modulesConfig?.fieldSalesEnabled !== false && renderNavSection('Field Sales', fieldSalesNavItems, 'fieldSales', <AltRoute sx={{ fontSize: 16 }} />)}

            {/* Employee Management Module */}
            {renderNavSection('Employee Management', employeeNavItems, 'employees', <People sx={{ fontSize: 16 }} />)}

            {/* Master Configuration & Territory Masters */}
            {renderNavSection('Configuration', configNavItems, 'config', <Settings sx={{ fontSize: 16 }} />)}

            {/* Catalog Module */}
            {modulesConfig?.commerceEnabled && hasAccess('/ca/catalog') && renderNavSection('Catalog', catalogNavItems, 'catalog', <Inventory2 sx={{ fontSize: 16 }} />)}

            {/* Inventory Module */}
            {modulesConfig?.commerceEnabled && commerceConfig?.invManagement && hasAccess('/ca/inventory') && renderNavSection('Inventory', inventoryNavItems, 'inventory', <Business sx={{ fontSize: 16 }} />)}

            {/* B2B Network Module */}
            {modulesConfig?.commerceEnabled && hasAccess('/ca/commerce/customers') && renderNavSection('Network', networkNavItems, 'network', <Contacts sx={{ fontSize: 16 }} />)}

            {/* Orders & Shipping Module */}
            {modulesConfig?.commerceEnabled && hasAccess('/ca/commerce/orders') && renderNavSection('Orders & Shipping', ordersNavItems, 'orders', <Receipt sx={{ fontSize: 16 }} />)}

            {/* Billing & Accounting Module */}
            {modulesConfig?.billingEnabled && renderNavSection('Billing & Accounts', billingNavItems, 'billing', <PointOfSale sx={{ fontSize: 16 }} />)}

            {/* Website Section */}
            {modulesConfig?.staticWebsiteEnabled && hasAccess('/ca/website') && renderNavSection('Website', websiteNavItems, 'website', <Web sx={{ fontSize: 16 }} />)}

            {/* No matches fallback */}
            {navFilter.trim() && (
              <Box sx={{ p: 2, textAlign: 'center', color: 'text.secondary' }}>
                <Typography variant="caption" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                  Can't find in menu?
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<Search fontSize="small" />}
                  onClick={() => setGlobalSearchOpen(true)}
                  sx={{ fontSize: '0.72rem', textTransform: 'none', py: 0.3 }}
                >
                  Global Search (Ctrl+K)
                </Button>
              </Box>
            )}
          </>
        )}
      </List>

      <Divider />

      <Box sx={{ p: collapsed ? 1 : 1.5, flexShrink: 0 }}>
        {!collapsed && (
          <Box sx={{
            display: 'flex', alignItems: 'center', gap: 1.5, p: 1, borderRadius: 1,
            '&:hover': { bgcolor: alpha(themeColor, 0.04) }, cursor: 'pointer', mb: 1,
          }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: themeColor, fontSize: '0.875rem', fontWeight: 700 }}>
              {user?.fullName?.[0] ?? 'U'}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.2 }} noWrap>
                {user?.fullName}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }} noWrap>
                {user?.roleName}
              </Typography>
            </Box>
          </Box>
        )}
        {collapsed && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: themeColor, fontSize: '0.875rem', fontWeight: 700 }}>
              {user?.fullName?.[0] ?? 'U'}
            </Avatar>
          </Box>
        )}

        {!isMobile && (
          <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
            <ListItemButton onClick={handleCollapse} sx={{
              borderRadius: 1, justifyContent: 'center', py: 0.75, color: 'text.secondary',
              '&:hover': { bgcolor: alpha(themeColor, 0.05), color: themeColor },
            }}>
              {collapsed ? <ChevronRight fontSize="small" /> : (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <ChevronLeft fontSize="small" />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>Collapse</Typography>
                </Box>
              )}
            </ListItemButton>
          </Tooltip>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <Drawer variant="permanent" sx={{
        width: drawerWidth, flexShrink: 0, display: { xs: 'none', md: 'block' },
        transition: 'width 0.2s ease', '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box', overflowX: 'hidden' },
      }}>
        {DrawerContent}
      </Drawer>

      <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{
        display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_EXPANDED },
      }}>
        {DrawerContent}
      </Drawer>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: `1px solid ${theme.palette.divider}` }}>
          <Toolbar sx={{ minHeight: 52, gap: 1 }}>
            <IconButton edge="start" sx={{ display: { md: 'none' } }} onClick={() => setMobileOpen(true)}>
              <MenuIcon />
            </IconButton>

            <Typography variant="h6" sx={{ fontWeight: 700, display: { xs: 'block', md: 'none' } }}>
              {user?.companyCode}
            </Typography>

            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <Breadcrumbs separator="›" sx={{ fontSize: '0.8125rem' }}>
                {breadcrumbs.map((crumb, i) => {
                  const isLast = i === breadcrumbs.length - 1;
                  return isLast ? (
                    <Typography key={crumb.path} sx={{ fontSize: '0.8125rem', fontWeight: 600, color: 'text.primary' }}>
                      {crumb.label}
                    </Typography>
                  ) : (
                    <MuiLink component="button" underline="hover" sx={{ fontSize: '0.8125rem', color: 'text.secondary', fontWeight: 500 }}
                      onClick={() => navigate(crumb.path)}
                    >
                      {crumb.label}
                    </MuiLink>
                  );
                })}
              </Breadcrumbs>
            </Box>

            <Box sx={{ flex: 1 }} />

            {/* Quick Switcher to Public Storefront */}
            <Tooltip title="Open Public Website & Storefront">
              <Button
                size="small"
                variant="outlined"
                startIcon={<Storefront fontSize="small" />}
                onClick={() => window.open('http://localhost:5176', '_blank')}
                sx={{
                  display: { xs: 'none', sm: 'inline-flex' },
                  borderRadius: 1,
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  mr: 1.5,
                  py: 0.5,
                  px: 1.5,
                  borderColor: alpha(themeColor, 0.4),
                  color: themeColor,
                  '&:hover': { borderColor: themeColor, bgcolor: alpha(themeColor, 0.08) }
                }}
              >
                Storefront
              </Button>
            </Tooltip>

            {/* Quick Search Bar in Top Nav Bar */}
            <Box
              onClick={() => setGlobalSearchOpen(true)}
              sx={{
                display: { xs: 'none', sm: 'flex' },
                alignItems: 'center',
                gap: 0.75,
                px: 1.25,
                py: 0.4,
                borderRadius: 1,
                bgcolor: isLight ? alpha(theme.palette.text.primary, 0.035) : alpha('#fff', 0.06),
                border: `1px solid ${theme.palette.divider}`,
                cursor: 'pointer',
                color: 'text.secondary',
                width: { sm: 130, md: 160 },
                mr: 1,
                transition: 'all 0.15s ease',
                '&:hover': {
                  bgcolor: isLight ? alpha(theme.palette.text.primary, 0.07) : alpha('#fff', 0.1),
                  borderColor: themeColor,
                  color: 'text.primary',
                }
              }}
            >
              <Search sx={{ fontSize: 16, color: 'text.secondary', flexShrink: 0 }} />
              <Typography
                variant="body2"
                noWrap
                sx={{
                  fontSize: '0.74rem',
                  fontWeight: 500,
                  flex: 1,
                  color: 'text.secondary',
                  userSelect: 'none',
                  whiteSpace: 'nowrap'
                }}
              >
                Search...
              </Typography>
              <Box sx={{
                px: 0.6,
                py: 0.1,
                borderRadius: '4px',
                fontSize: '0.62rem',
                fontWeight: 700,
                bgcolor: isLight ? '#f1f5f9' : '#1e293b',
                border: `1px solid ${theme.palette.divider}`,
                color: 'text.secondary',
                flexShrink: 0
              }}>
                Ctrl+K
              </Box>
            </Box>

            {/* Mobile Search Icon Button */}
            <Tooltip title="Search (Ctrl+K)">
              <IconButton
                size="small"
                onClick={() => setGlobalSearchOpen(true)}
                sx={{ display: { xs: 'flex', sm: 'none' }, color: 'text.secondary', mr: 0.5 }}
              >
                <Search fontSize="small" />
              </IconButton>
            </Tooltip>

            <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 0.5, mr: 1 }}>
              <Circle sx={{ fontSize: 8, color: 'success.main' }} />
              <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 500 }}>Online</Typography>
            </Box>

            <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
              <IconButton onClick={toggleTheme} size="small" sx={{ color: 'text.secondary', ml: 0.5 }}>
                {mode === 'dark' ? <LightMode fontSize="small" /> : <DarkMode fontSize="small" />}
              </IconButton>
            </Tooltip>

            <Tooltip title="Notifications">
              <IconButton size="small" sx={{ color: 'text.secondary' }}>
                <Badge badgeContent={0} color="error" sx={{ '& .MuiBadge-badge': { fontSize: '0.65rem', minWidth: 16, height: 16 } }}>
                  <Notifications fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>

            <Tooltip title="Account">
              <Box onClick={(e) => setAnchorEl(e.currentTarget)} sx={{
                display: 'flex', alignItems: 'center', gap: 1, ml: 0.5, cursor: 'pointer',
                p: '4px 10px 4px 4px', borderRadius: 1,
                border: `1px solid ${isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)'}`,
                '&:hover': { bgcolor: alpha(themeColor, 0.05) }, transition: 'background 0.15s',
              }}>
                <Avatar sx={{ width: 28, height: 28, bgcolor: themeColor, fontSize: '0.75rem', fontWeight: 700 }}>
                  {user?.fullName?.[0] ?? 'U'}
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 600, display: { xs: 'none', sm: 'block' }, maxWidth: 120, color: 'text.primary' }} noWrap>
                  {user?.fullName}
                </Typography>
                <KeyboardArrowDown fontSize="small" sx={{ color: 'text.secondary', fontSize: 16 }} />
              </Box>
            </Tooltip>

            <Menu
              anchorEl={anchorEl} open={!!anchorEl} onClose={() => setAnchorEl(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{ sx: { mt: 1, minWidth: 180, borderRadius: 1, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' } }}
            >
              <Box sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{user?.fullName}</Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>{user?.email}</Typography>
              </Box>
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/ca/profile'); }} sx={{ mt: 0.5, gap: 1.5 }}>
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

        <Box component="main" sx={{ flex: 1, p: { xs: 1.5, sm: 2, md: 2.5 }, overflowY: 'auto', overflowX: 'hidden', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
          <Outlet />
        </Box>

        <AdminGlobalSearchModal open={globalSearchOpen} onClose={() => setGlobalSearchOpen(false)} />
      </Box>
    </Box>
  );
}

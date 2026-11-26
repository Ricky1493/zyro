import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog, DialogContent, Box, InputBase, Typography, List,
  ListItemButton, ListItemIcon, ListItemText, Chip, Divider,
  CircularProgress, IconButton, alpha, useTheme
} from '@mui/material';
import {
  Search, Close, Web, Store, People, Business, Inventory2,
  Receipt, Settings, Palette, ViewCarousel, Description,
  LocalShipping, ArrowForward, KeyboardReturn, Contacts,
  ViewKanban, Speed, TrackChanges, TrendingUp, History,
  PhoneCallback, Assessment, AltRoute, Map, LocationOn,
  Storefront, PointOfSale, Calculate, AccountBalance
} from '@mui/icons-material';
import api from '../../services/api';

const ADMIN_NAVIGATION_SHORTCUTS = [
  // CRM Modules
  { label: 'Deals Pipeline & Opportunities', path: '/ca/crm/deals/kanban', category: 'CRM', icon: ViewKanban, keywords: 'deals pipeline opportunities stages win won lost kanban' },
  { label: 'Quotations & CPQ Proposals', path: '/ca/crm/quotes', category: 'CRM', icon: Receipt, keywords: 'quotes quotations cpq commercial proposal pricing estimates print pdf rev' },
  { label: 'Lead Management', path: '/ca/crm/leads', category: 'CRM', icon: Contacts, keywords: 'leads prospects inquiries contacts convert company customer capital rajiv' },
  { label: 'Follow-Up Interactions', path: '/ca/crm/follow-ups', category: 'CRM', icon: PhoneCallback, keywords: 'followups calls meetings reminders upcoming scheduled client' },
  { label: 'Lead Scoring & Priority', path: '/ca/crm/scoring', category: 'CRM', icon: Speed, keywords: 'lead scoring qualification hot warm cold priority grade' },
  { label: 'Lead Aging & Updates', path: '/ca/crm/aging', category: 'CRM', icon: History, keywords: 'lead aging timeline updates stale overdue' },
  { label: 'Sales Target Setting', path: '/ca/crm/targets', category: 'CRM', icon: TrackChanges, keywords: 'targets sales quotas kpi rep goals monthly revenue' },
  { label: 'Sales Performance Tracking', path: '/ca/crm/performance', category: 'CRM', icon: TrendingUp, keywords: 'performance leaderboard velocity sales representative' },
  { label: 'CRM Reports & Funnel', path: '/ca/crm/reports', category: 'CRM', icon: Assessment, keywords: 'crm reports conversion win rate funnel analytics' },

  // Field Sales Modules
  { label: 'Field Visit Dashboard', path: '/ca/field-sales/dashboard', category: 'Field Sales', icon: Assessment, keywords: 'field sales visit dashboard metrics store reps' },
  { label: 'Live Operations Map', path: '/ca/field-sales/map-view', category: 'Field Sales', icon: Map, keywords: 'map live tracking gps telemetry locations field' },
  { label: 'Visit Management', path: '/ca/field-sales/visits', category: 'Field Sales', icon: LocationOn, keywords: 'visits checkin checkout store customer visit logs' },
  { label: 'Route Master', path: '/ca/field-sales/routes', category: 'Field Sales', icon: AltRoute, keywords: 'routes paths territory beat geo travel' },
  { label: 'Beat Plans', path: '/ca/field-sales/beat-plans', category: 'Field Sales', icon: AltRoute, keywords: 'beat plans weekly schedule planner itinerary' },
  { label: 'Visit Customers & Outlets', path: '/ca/field-sales/customers', category: 'Field Sales', icon: Storefront, keywords: 'visit customers outlets retailers stores shops outlets' },

  // Commerce & Network
  { label: 'Orders & Fulfillment', path: '/ca/commerce/orders', category: 'Commerce', icon: Receipt, keywords: 'sales orders dispatches shipments pending confirmed' },
  { label: 'Dispatches & Logistics', path: '/ca/commerce/dispatch', category: 'Commerce', icon: LocalShipping, keywords: 'dispatches shipments courier tracking shiprocket vamaship' },
  { label: 'Returns & RMA', path: '/ca/commerce/returns', category: 'Commerce', icon: Receipt, keywords: 'returns rma replacement refund credit' },
  { label: 'Customers Management', path: '/ca/commerce/customers', category: 'Commerce', icon: People, keywords: 'b2c users clients retail accounts' },
  { label: 'Dealers & B2B Network', path: '/ca/commerce/dealers', category: 'Commerce', icon: Business, keywords: 'dealers credit limits pricing wholesale distributors' },
  { label: 'Order Analytics Dashboard', path: '/ca/commerce/order-dashboard', category: 'Commerce', icon: Assessment, keywords: 'order dashboard fulfillment revenue' },

  // Billing & Accounting
  { label: 'Retail POS Counter', path: '/ca/billing/pos', category: 'Billing', icon: PointOfSale, keywords: 'pos retail cash counter barcode scanner checkout' },
  { label: 'Sales & Tax Invoices', path: '/ca/billing/sales', category: 'Billing', icon: Receipt, keywords: 'invoices tax gst pos accounting sales billing' },
  { label: 'Purchases & Vendor Bills', path: '/ca/billing/purchases', category: 'Billing', icon: Calculate, keywords: 'purchases bills vendor invoice expense' },
  { label: 'Parties (Customers & Vendors)', path: '/ca/billing/parties', category: 'Billing', icon: Contacts, keywords: 'parties suppliers vendors ledger accounts' },
  { label: 'Accounting & Vouchers', path: '/ca/billing/accounting', category: 'Billing', icon: AccountBalance, keywords: 'accounting vouchers journals ledger balance sheet' },
  { label: 'GST Tax Reports', path: '/ca/billing/gst', category: 'Billing', icon: Assessment, keywords: 'gst gstr1 gstr3b tax filing summary' },

  // Catalog & Inventory
  { label: 'Products & Catalog', path: '/ca/catalog/products', category: 'Catalog', icon: Inventory2, keywords: 'items sku pricing stock parts catalog printer' },
  { label: 'Product Hierarchy Nodes', path: '/ca/catalog/nodes', category: 'Catalog', icon: Inventory2, keywords: 'categories taxonomy nodes brands families' },
  { label: 'Warehouse & Inventory', path: '/ca/inventory/warehouses', category: 'Inventory', icon: LocalShipping, keywords: 'stock transfer opening adjustments godowns' },
  { label: 'Stock Movement Ledger', path: '/ca/inventory/ledger', category: 'Inventory', icon: History, keywords: 'stock ledger transactions in out audit' },

  // Organization & Settings
  { label: 'Employees & Staff', path: '/ca/employees', category: 'Organization', icon: People, keywords: 'staff permissions access hr reps employees' },
  { label: 'Roles & Permissions', path: '/ca/roles', category: 'Organization', icon: People, keywords: 'security roles permissions access control' },
  { label: 'Company Settings', path: '/ca/settings', category: 'Settings', icon: Settings, keywords: 'configurations profile company gstin logo' },
  { label: 'State Master', path: '/ca/crm/states', category: 'Settings', icon: LocationOn, keywords: 'states territory regions state master' },
  { label: 'City Master', path: '/ca/crm/cities', category: 'Settings', icon: LocationOn, keywords: 'cities territory district city master' },

  // CMS & Website
  { label: 'Website Settings & Branding', path: '/ca/website', category: 'CMS & Storefront', icon: Palette, keywords: 'branding logo color domain theme' },
  { label: 'Homepage Sections & Hero Banners', path: '/ca/website/homepage', category: 'CMS & Storefront', icon: ViewCarousel, keywords: 'banner slider promo blocks products' },
  { label: 'Banner Manager', path: '/ca/website/banners', category: 'CMS & Storefront', icon: ViewCarousel, keywords: 'hero slides promotional images' },
  { label: 'Website Pages Manager', path: '/ca/website/pages', category: 'CMS & Storefront', icon: Description, keywords: 'about contact terms privacy pages' },
];

export default function AdminGlobalSearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [productResults, setProductResults] = useState([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  // Filter local navigation items based on query
  const filteredNavItems = query.trim()
    ? ADMIN_NAVIGATION_SHORTCUTS.filter(item => {
        const q = query.toLowerCase();
        return (
          item.label.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
        );
      })
    : ADMIN_NAVIGATION_SHORTCUTS.slice(0, 8);

  // Live product search in company admin
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setProductResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/catalog/products', {
          params: { search: q, pageSize: 4 }
        });
        const items = data?.data?.items || data?.data || data?.items || [];
        setProductResults(items);
      } catch (e) {
        setProductResults([]);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Combine items for keyboard navigation
  const allActionItems = [
    ...filteredNavItems.map(item => ({ type: 'NAV', ...item })),
    ...productResults.map(prod => ({ type: 'PROD', ...prod }))
  ];

  const handleSelect = (item) => {
    onClose();
    if (item.type === 'NAV') {
      navigate(item.path);
    } else if (item.type === 'PROD') {
      navigate(`/ca/catalog/products/${item.id}`);
    }
  };

  const handleKeyDown = (e) => {
    if (allActionItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < allActionItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : allActionItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allActionItems[highlightedIndex]) {
        handleSelect(allActionItems[highlightedIndex]);
      }
    }
  };

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 1,
          overflow: 'hidden',
          boxShadow: '0 24px 60px -12px rgba(15, 23, 42, 0.35)',
          border: `1px solid ${theme.palette.divider}`,
          bgcolor: theme.palette.background.paper
        }
      }}
    >
      {/* Search Input Bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 2.5,
          py: 1.5,
          borderBottom: `1px solid ${theme.palette.divider}`,
          gap: 1.5
        }}
      >
        <Search sx={{ color: theme.palette.text.secondary, fontSize: 24 }} />
        <InputBase
          autoFocus
          inputRef={inputRef}
          placeholder="Search modules, settings, products, or orders (Ctrl+K)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          sx={{
            flex: 1,
            fontSize: '1rem',
            fontWeight: 500,
            color: theme.palette.text.primary
          }}
        />
        {loading && <CircularProgress size={18} sx={{ color: theme.palette.primary.main }} />}
        <IconButton size="small" onClick={onClose} sx={{ color: theme.palette.text.secondary }}>
          <Close fontSize="small" />
        </IconButton>
      </Box>

      {/* Results / Navigation Body */}
      <DialogContent sx={{ p: 1.5, maxHeight: 420, overflowY: 'auto' }}>
        {/* Navigation Section */}
        {filteredNavItems.length > 0 && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: theme.palette.text.secondary, px: 1.5, py: 0.5, display: 'block', letterSpacing: 0.5 }}>
              NAVIGATION & MODULES
            </Typography>
            <List disablePadding>
              {filteredNavItems.map((item, idx) => {
                const IconComponent = item.icon || Web;
                const isSelected = highlightedIndex === idx;

                return (
                  <ListItemButton
                    key={item.path}
                    onClick={() => handleSelect({ type: 'NAV', ...item })}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    sx={{
                      borderRadius: 1,
                      py: 1,
                      px: 1.5,
                      bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
                      '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 38, color: isSelected ? theme.palette.primary.main : theme.palette.text.secondary }}>
                      <IconComponent fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      secondary={item.category}
                      primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: 600, color: theme.palette.text.primary }}
                      secondaryTypographyProps={{ fontSize: '0.72rem', color: theme.palette.text.secondary }}
                    />
                    {isSelected && (
                      <Chip
                        icon={<KeyboardReturn sx={{ fontSize: '12px !important' }} />}
                        label="Jump"
                        size="small"
                        sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: theme.palette.primary.main, color: '#fff' }}
                      />
                    )}
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        )}

        {/* Live Products Section */}
        {productResults.length > 0 && (
          <Box sx={{ mt: 1 }}>
            <Divider sx={{ mb: 1.5 }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: theme.palette.text.secondary, px: 1.5, py: 0.5, display: 'block', letterSpacing: 0.5 }}>
              MATCHING PRODUCTS ({productResults.length})
            </Typography>
            <List disablePadding>
              {productResults.map((prod, pIdx) => {
                const actualIndex = filteredNavItems.length + pIdx;
                const isSelected = highlightedIndex === actualIndex;

                return (
                  <ListItemButton
                    key={prod.id}
                    onClick={() => handleSelect({ type: 'PROD', ...prod })}
                    onMouseEnter={() => setHighlightedIndex(actualIndex)}
                    sx={{
                      borderRadius: 1,
                      py: 1,
                      px: 1.5,
                      bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.1) : 'transparent',
                      '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.08) }
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 38, color: theme.palette.primary.main }}>
                      <Inventory2 fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={prod.productName || prod.name}
                      secondary={`SKU: ${prod.sku || 'N/A'} | Price: ₹${Number(prod.sellingPrice || prod.price || 0).toLocaleString('en-IN')}`}
                      primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: 600, color: theme.palette.text.primary }}
                      secondaryTypographyProps={{ fontSize: '0.72rem', color: theme.palette.text.secondary }}
                    />
                    <ArrowForward sx={{ fontSize: 16, color: theme.palette.text.secondary }} />
                  </ListItemButton>
                );
              })}
            </List>
          </Box>
        )}

        {/* Empty State */}
        {allActionItems.length === 0 && !loading && (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No results found for "{query}". Try searching for orders, products, or website.
            </Typography>
          </Box>
        )}
      </DialogContent>

      {/* Footer Shortcut Helper */}
      <Box
        sx={{
          px: 2.5,
          py: 1.2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc',
          borderTop: `1px solid ${theme.palette.divider}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '0.75rem',
          color: theme.palette.text.secondary
        }}
      >
        <Box sx={{ display: 'flex', gap: 2 }}>
          <span><kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: 4, color: '#1e293b' }}>↑</kbd> <kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: 4, color: '#1e293b' }}>↓</kbd> to navigate</span>
          <span><kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: 4, color: '#1e293b' }}>Enter</kbd> to select</span>
          <span><kbd style={{ background: '#e2e8f0', padding: '1px 5px', borderRadius: 4, color: '#1e293b' }}>Esc</kbd> to close</span>
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>
          Global Command Palette
        </Typography>
      </Box>
    </Dialog>
  );
}

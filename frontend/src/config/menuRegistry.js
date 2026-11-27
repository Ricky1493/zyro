// Single source of truth for all Company Admin sidebar sections & menu routes.
// Used by both RoleMenuAccessPage and CompanyAdminLayout.

export const MENU_SECTIONS = [
  {
    key: 'workspace',
    title: 'Workspace',
    items: [
      { label: 'Dashboard', path: '/ca/dashboard', matchPaths: [] },
    ],
  },
  {
    key: 'crm',
    title: 'CRM',
    items: [
      { label: 'CRM Dashboard', path: '/ca/crm/dashboard', matchPaths: [] },
      { label: 'Leads', path: '/ca/crm/leads', matchPaths: ['/ca/crm/follow-ups', '/ca/crm/scoring', '/ca/crm/aging'] },
      { label: 'Deals', path: '/ca/crm/deals/kanban', matchPaths: ['/ca/crm/deals'] },
      { label: 'Quotations', path: '/ca/crm/quotes', matchPaths: [] },
      { label: 'Deal Invoices', path: '/ca/crm/deal-invoices', matchPaths: ['/ca/crm/invoices', '/ca/billing/sales'] },
      { label: 'Payments & Advances', path: '/ca/crm/payments', matchPaths: [] },
      { label: 'Reports & Activity', path: '/ca/crm/reports', matchPaths: ['/ca/crm/targets', '/ca/crm/performance'] },
    ],
  },
  {
    key: 'fieldSales',
    title: 'Field Sales',
    items: [
      { label: 'Visit Dashboard', path: '/ca/field-sales/dashboard', matchPaths: [] },
      { label: 'Live Operations Map', path: '/ca/field-sales/map-view', matchPaths: [] },
      { label: 'Visit Management', path: '/ca/field-sales/visits', matchPaths: [] },
      { label: 'Route Master', path: '/ca/field-sales/routes', matchPaths: [] },
      { label: 'Visit Customers', path: '/ca/field-sales/customers', matchPaths: [] },
      { label: 'Beat Plans', path: '/ca/field-sales/beat-plans', matchPaths: [] },
    ],
  },
  {
    key: 'catalog',
    title: 'Catalog',
    items: [
      { label: 'Catalog Dashboard', path: '/ca/catalog/dashboard', matchPaths: [] },
      { label: 'Hierarchy Nodes', path: '/ca/catalog/nodes', matchPaths: [] },
      { label: 'Products', path: '/ca/catalog/products', matchPaths: [] },
      { label: 'Catalog Reports', path: '/ca/catalog/reports', matchPaths: [] },
    ],
  },
  {
    key: 'inventory',
    title: 'Inventory',
    items: [
      { label: 'Inventory Dashboard', path: '/ca/inventory/dashboard', matchPaths: [] },
      { label: 'Warehouses', path: '/ca/inventory/warehouses', matchPaths: [] },
      { label: 'Opening Stock', path: '/ca/inventory/opening-stock', matchPaths: [] },
      { label: 'Stock Ledger', path: '/ca/inventory/ledger', matchPaths: [] },
      { label: 'Stock Transfer', path: '/ca/inventory/transfers', matchPaths: [] },
      { label: 'Stock Adjustment', path: '/ca/inventory/adjustments', matchPaths: [] },
      { label: 'Stock Reservation', path: '/ca/inventory/reservations', matchPaths: [] },
      { label: 'Serial Numbers', path: '/ca/inventory/serial-numbers', matchPaths: [] },
      { label: 'Batch Tracking', path: '/ca/inventory/batches', matchPaths: [] },
      { label: 'Inventory Reports', path: '/ca/inventory/reports', matchPaths: [] },
    ],
  },
  {
    key: 'network',
    title: 'Network',
    items: [
      { label: 'Network Dashboard', path: '/ca/network/dashboard', matchPaths: [] },
      { label: 'Customers', path: '/ca/commerce/customers', matchPaths: ['/ca/commerce/customers/addresses'] },
      { label: 'Dealers', path: '/ca/commerce/dealers', matchPaths: ['/ca/commerce/dealers/addresses', '/ca/commerce/dealers/pricing', '/ca/commerce/dealers/credit', '/ca/commerce/dealers/outstanding'] },
    ],
  },
  {
    key: 'orders',
    title: 'Orders',
    items: [
      { label: 'Order Dashboard', path: '/ca/commerce/order-dashboard', matchPaths: [] },
      { label: 'Sales Orders', path: '/ca/commerce/orders', matchPaths: [] },
      { label: 'Dispatches', path: '/ca/commerce/dispatch', matchPaths: [] },
      { label: 'Returns', path: '/ca/commerce/returns', matchPaths: [] },
      { label: 'Order Reports', path: '/ca/commerce/order-reports', matchPaths: [] },
    ],
  },
  {
    key: 'billing',
    title: 'Billing',
    items: [
      { label: 'Billing Dashboard', path: '/ca/billing/dashboard', matchPaths: [] },
      { label: 'Retail POS', path: '/ca/billing/pos', matchPaths: [] },
      { label: 'Sales & Invoices', path: '/ca/billing/sales', matchPaths: [] },
      { label: 'Purchases & Bills', path: '/ca/billing/purchases', matchPaths: [] },
      { label: 'Parties (Customers & Vendors)', path: '/ca/billing/parties', matchPaths: [] },
      { label: 'Stock & Inventory', path: '/ca/billing/stock', matchPaths: [] },
      { label: 'Accounting & Vouchers', path: '/ca/billing/accounting', matchPaths: [] },
      { label: 'GST Reports', path: '/ca/billing/gst', matchPaths: [] },
    ],
  },
  {
    key: 'website',
    title: 'Website',
    items: [
      { label: 'Website Settings', path: '/ca/website', matchPaths: ['/ca/website/pages', '/ca/website/menus', '/ca/website/footer', '/ca/website/homepage', '/ca/website/media', '/ca/website/seo', '/ca/website/forms', '/ca/website/analytics', '/ca/website/banners', '/ca/website/blogs', '/ca/website/testimonials', '/ca/website/faqs'] },
    ],
  },
  {
    key: 'employees',
    title: 'Employee Management',
    items: [
      { label: 'Employees', path: '/ca/employees', matchPaths: [] },
      { label: 'Roles & Permissions', path: '/ca/roles', matchPaths: ['/ca/roles/menus'] },
    ],
  },
  {
    key: 'config',
    title: 'Configuration',
    items: [
      { label: 'State Master', path: '/ca/crm/states', matchPaths: ['/ca/config/states'] },
      { label: 'City Master', path: '/ca/crm/cities', matchPaths: ['/ca/config/cities'] },
      { label: 'Company Settings', path: '/ca/settings', matchPaths: [] },
      { label: 'Audit Logs', path: '/ca/audit-logs', matchPaths: [] },
    ],
  },
];

export const ALL_MENU_ITEMS = MENU_SECTIONS.flatMap(sec =>
  sec.items.map(item => ({ ...item, sectionKey: sec.key, sectionTitle: sec.title }))
);

export function isAdminRole(roleName) {
  if (!roleName) return false;
  const r = roleName.trim().toLowerCase();
  return r === 'company admin' || r === 'super admin';
}

export function checkMenuAccess(user, pathname) {
  if (!user) return false;
  if (isAdminRole(user.roleName)) return true;

  const allowed = Array.isArray(user.allowedMenus) ? user.allowedMenus : [];
  if (allowed.length === 0) return false;

  // Profile page is always accessible to any logged-in user
  if (pathname === '/ca/profile') return true;

  // Direct match or child path of any granted menu
  if (allowed.some(m => pathname === m || pathname.startsWith(m + '/'))) {
    return true;
  }

  // Match via matchPaths defined on any granted menu item
  for (const item of ALL_MENU_ITEMS) {
    if (allowed.includes(item.path) && Array.isArray(item.matchPaths)) {
      if (item.matchPaths.some(mp => pathname === mp || pathname.startsWith(mp + '/'))) {
        return true;
      }
    }
  }

  return false;
}

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import PrivateRoute from './PrivateRoute';
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import CompanyAdminLayout from '../layouts/CompanyAdminLayout';
import { lazy, Suspense } from 'react';
import { CircularProgress, Box } from '@mui/material';
import CAPrivateRoute from './CAPrivateRoute';

// Lazy-loaded pages
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'));
const CompaniesPage = lazy(() => import('../pages/companies/CompaniesPage'));
const CompanyFormPage = lazy(() => import('../pages/companies/CompanyFormPage'));
const CompanyDetailPage = lazy(() => import('../pages/companies/CompanyDetailPage'));
const CompanyUsersPage = lazy(() => import('../pages/companies/CompanyUsersPage'));
const ModulesPage = lazy(() => import('../pages/modules/ModulesPage'));
const SubscriptionsPage = lazy(() => import('../pages/subscriptions/SubscriptionsPage'));
const HierarchyPage = lazy(() => import('../pages/hierarchy/HierarchyPage'));
const CompanySettingsPage = lazy(() => import('../pages/settings/CompanySettingsPage'));
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage'));
const MyProfilePage = lazy(() => import('../pages/profile/MyProfilePage'));

// CA Pages
const CALoginPage = lazy(() => import('../pages/company-admin/auth/CompanyAdminLoginPage'));
const CADashboardPage = lazy(() => import('../pages/company-admin/dashboard/CompanyAdminDashboardPage'));
const CAEmployeesPage = lazy(() => import('../pages/company-admin/employees/EmployeesPage'));
const CAEmployeeFormPage = lazy(() => import('../pages/company-admin/employees/EmployeeFormPage'));
const CAEmployeeProfilePage = lazy(() => import('../pages/company-admin/employees/EmployeeProfilePage'));
const CAEmployeeImportPage = lazy(() => import('../pages/company-admin/employees/EmployeeImportPage'));
const CARolesPage = lazy(() => import('../pages/company-admin/roles/RolesPage'));
const CARoleMenuAccessPage = lazy(() => import('../pages/company-admin/roles/RoleMenuAccessPage'));
const CASettingsPage = lazy(() => import('../pages/company-admin/settings/CompanyAdminSettingsPage'));
const WebsiteSettingsPage = lazy(() => import('../pages/company-admin/website/WebsiteSettingsPage'));
const HomepageManager = lazy(() => import('../pages/company-admin/cms/HomepageManager'));
const NavigationMenuManager = lazy(() => import('../pages/company-admin/cms/NavigationMenuManager'));
const FooterManager = lazy(() => import('../pages/company-admin/cms/FooterManager'));
const SeoManager = lazy(() => import('../pages/company-admin/cms/SeoManager'));
const FormsManager = lazy(() => import('../pages/company-admin/cms/FormsManager'));
const AnalyticsManager = lazy(() => import('../pages/company-admin/cms/AnalyticsManager'));
const BannerManager = lazy(() => import('../pages/company-admin/cms/BannerManager'));
const PagesManager = lazy(() => import('../pages/company-admin/cms/PagesManager'));
const BlogsManager = lazy(() => import('../pages/company-admin/cms/BlogsManager'));
const TestimonialsManager = lazy(() => import('../pages/company-admin/cms/TestimonialsManager'));
const FaqsManager = lazy(() => import('../pages/company-admin/cms/FaqsManager'));
const MediaLibraryManager = lazy(() => import('../pages/company-admin/cms/MediaLibraryManager'));
const CAAuditLogsPage = lazy(() => import('../pages/company-admin/audit-logs/AuditLogsPage'));
const CompanyAdminProfilePage = lazy(() => import('../pages/company-admin/profile/CompanyAdminProfilePage'));
const CatalogDashboardPage = lazy(() => import('../pages/crm/CatalogDashboard'));
const HierarchyConfigPage = lazy(() => import('../pages/crm/HierarchyConfigPage'));
const HierarchyNodePage = lazy(() => import('../pages/crm/HierarchyNodePage'));
const ProductListPage = lazy(() => import('../pages/crm/ProductListPage'));
const ProductFormPage = lazy(() => import('../pages/crm/ProductFormPage'));
const ProductDetailPage = lazy(() => import('../pages/crm/ProductDetailPage'));
const CatalogReportsPage = lazy(() => import('../pages/crm/CatalogReports'));
const NetworkDashboardPage = lazy(() => import('../pages/network/NetworkDashboardPage'));

const CustomerListPage = lazy(() => import('../pages/commerce/CustomerListPage'));
const CustomerFormPage = lazy(() => import('../pages/commerce/CustomerFormPage'));
const CustomerDetailPage = lazy(() => import('../pages/commerce/CustomerDetailPage'));
const CustomerAddressesPage = lazy(() => import('../pages/commerce/CustomerAddressesPage'));

const DealerListPage = lazy(() => import('../pages/commerce/DealerListPage'));
const DealerFormPage = lazy(() => import('../pages/commerce/DealerFormPage'));
const DealerDetailPage = lazy(() => import('../pages/commerce/DealerDetailPage'));
const DealerAddressesPage = lazy(() => import('../pages/commerce/DealerAddressesPage'));
const DealerPricingScreen = lazy(() => import('../pages/commerce/DealerPricingScreen'));
const DealerCreditScreen = lazy(() => import('../pages/commerce/DealerCreditScreen'));
const OutstandingTrackingScreen = lazy(() => import('../pages/commerce/OutstandingTrackingScreen'));
const CommerceReportsPage = lazy(() => import('../pages/commerce/CommerceReportsPage'));
const CrmDashboardPage = lazy(() => import('../pages/crm/CrmDashboard'));
const LeadListPage = lazy(() => import('../pages/crm/LeadListPage'));
const LeadFormPage = lazy(() => import('../pages/crm/LeadFormPage'));
const LeadDetailsPage = lazy(() => import('../pages/crm/LeadDetailsPage'));
const LeadImportPage = lazy(() => import('../pages/crm/LeadImportPage'));
const CRMReportsPage = lazy(() => import('../pages/crm/CRMReports'));
const StatesMasterPage = lazy(() => import('../pages/crm/StatesMasterPage'));
const CitiesMasterPage = lazy(() => import('../pages/crm/CitiesMasterPage'));
// Borg Sales CRM 7 Modules
const FollowUpWorkspacePage = lazy(() => import('../pages/crm/FollowUpWorkspacePage'));
const LeadScoringPage = lazy(() => import('../pages/crm/LeadScoringPage'));
const ProformaInvoicePage = lazy(() => import('../pages/crm/ProformaInvoicePage'));
const LeadAgingPage = lazy(() => import('../pages/crm/LeadAgingPage'));
const TargetSettingPage = lazy(() => import('../pages/crm/TargetSettingPage'));
const PerformanceTrackingPage = lazy(() => import('../pages/crm/PerformanceTrackingPage'));
// Enterprise Deals Pipeline
const DealKanbanPage = lazy(() => import('../pages/crm/deals/DealKanbanPage'));
const DealListPage = lazy(() => import('../pages/crm/deals/DealListPage'));
const DealDetailPage = lazy(() => import('../pages/crm/deals/DealDetailPage'));
const QuotationListPage = lazy(() => import('../pages/crm/quotes/QuotationListPage'));
const QuotationBuilderPage = lazy(() => import('../pages/crm/quotes/QuotationBuilderPage'));
const QuotationDetailPage = lazy(() => import('../pages/crm/quotes/QuotationDetailPage'));
const PublicQuoteAcceptance = lazy(() => import('../pages/crm/quotes/PublicQuoteAcceptance'));
const InventoryManagementPage = lazy(() => import('../pages/commerce/InventoryManagementPage'));
const VisitManagementPage = lazy(() => import('../pages/commerce/VisitManagementPage'));

// ── Phase 5 Order & Dispatch Pages ───────────────────────────────────
const OrderListPage = lazy(() => import('../pages/commerce/OrderListPage'));
const OrderFormPage = lazy(() => import('../pages/commerce/OrderFormPage'));
const OrderDetailPage = lazy(() => import('../pages/commerce/OrderDetailPage'));
const DispatchListPage = lazy(() => import('../pages/commerce/DispatchListPage'));
const DispatchFormPage = lazy(() => import('../pages/commerce/DispatchFormPage'));
const DispatchDetailPage = lazy(() => import('../pages/commerce/DispatchDetailPage'));
const OrderReportsPage = lazy(() => import('../pages/commerce/OrderReportsPage'));
const OrderDashboardPage = lazy(() => import('../pages/commerce/OrderDashboardPage'));
const ReturnListPage = lazy(() => import('../pages/commerce/ReturnListPage'));
const ReturnFormPage = lazy(() => import('../pages/commerce/ReturnFormPage'));
const ReturnDetailPage = lazy(() => import('../pages/commerce/ReturnDetailPage'));

// ── Billing & Accounting Module Pages ──────────────────────────────────
const BillingDashboardPage = lazy(() => import('../pages/billing/BillingDashboardPage'));
const PosCounterPage = lazy(() => import('../pages/billing/PosCounterPage'));
const BillingSalesPage = lazy(() => import('../pages/billing/BillingSalesPage'));
const CreateSalesInvoicePage = lazy(() => import('../pages/billing/CreateSalesInvoicePage'));
const CrmDealInvoicesPage = lazy(() => import('../pages/crm/CrmDealInvoicesPage'));
const CrmPaymentsPage = lazy(() => import('../pages/crm/CrmPaymentsPage'));
const PublicInvoicePaymentPage = lazy(() => import('../pages/crm/PublicInvoicePaymentPage'));
const BillingPurchasesPage = lazy(() => import('../pages/billing/BillingPurchasesPage'));
const CreatePurchaseBillPage = lazy(() => import('../pages/billing/CreatePurchaseBillPage'));
const BillingPartiesPage = lazy(() => import('../pages/billing/BillingPartiesPage'));
const BillingStockPage = lazy(() => import('../pages/billing/BillingStockPage'));
const BillingAccountingPage = lazy(() => import('../pages/billing/BillingAccountingPage'));
const BillingGstPage = lazy(() => import('../pages/billing/BillingGstPage'));



const Loader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
    <CircularProgress color="primary" />
  </Box>
);

// Field Sales / Phase 6
const VisitDashboardPage = lazy(() => import('../pages/field-sales/VisitDashboardPage'));
const VisitListPage = lazy(() => import('../pages/field-sales/VisitListPage'));
const VisitFormPage = lazy(() => import('../pages/field-sales/VisitFormPage'));
const VisitDetailPage = lazy(() => import('../pages/field-sales/VisitDetailPage'));
const RouteListPage = lazy(() => import('../pages/field-sales/routes/RouteListPage'));
const VisitCustomerListPage = lazy(() => import('../pages/field-sales/customers/VisitCustomerListPage'));
const BeatPlanListPage = lazy(() => import('../pages/field-sales/BeatPlanListPage'));
const BeatPlanFormPage = lazy(() => import('../pages/field-sales/BeatPlanFormPage'));
const FieldSalesMapViewPage = lazy(() => import('../pages/field-sales/FieldSalesMapViewPage'));

// ── Public Routes ────────────────────────────────────────────────────────
const PublicSiteGateway = lazy(() => import('./PublicSiteGateway'));
const PublicLayout = lazy(() => import('../layouts/PublicLayout'));
const StaticHomepage = lazy(() => import('../pages/public/StaticHomepage'));
const CommerceHomepage = lazy(() => import('../pages/public/CommerceHomepage'));
const StorefrontHomePage = lazy(() => import('../pages/public/StorefrontHomePage'));
const StorefrontCatalogPage = lazy(() => import('../pages/public/StorefrontCatalogPage'));
const StorefrontProductDetailPage = lazy(() => import('../pages/public/StorefrontProductDetailPage'));
const StorefrontCartPage = lazy(() => import('../pages/public/StorefrontCartPage'));
const StorefrontCheckoutPage = lazy(() => import('../pages/public/StorefrontCheckoutPage'));
const CustomerOrdersPage = lazy(() => import('../pages/public/CustomerOrdersPage'));
const CustomerOrderDetailPage = lazy(() => import('../pages/public/CustomerOrderDetailPage'));
const PublicCustomerAddressesPage = lazy(() => import('../pages/public/CustomerAddressesPage'));

// ── Phase 8 Inventory Pages ──────────────────────────────────────────────
const InventoryDashboardPage = lazy(() => import('../pages/inventory/InventoryDashboardPage'));
const WarehouseListPage = lazy(() => import('../pages/inventory/WarehouseListPage'));
const WarehouseFormPage = lazy(() => import('../pages/inventory/WarehouseFormPage'));
const OpeningStockPage = lazy(() => import('../pages/inventory/OpeningStockPage'));
const StockLedgerPage = lazy(() => import('../pages/inventory/StockLedgerPage'));
const StockTransferListPage = lazy(() => import('../pages/inventory/StockTransferListPage'));
const StockTransferFormPage = lazy(() => import('../pages/inventory/StockTransferFormPage'));
const StockAdjustmentPage = lazy(() => import('../pages/inventory/StockAdjustmentPage'));
const StockAdjustmentListPage = lazy(() => import('../pages/inventory/StockAdjustmentListPage'));
const InventoryReportsPage = lazy(() => import('../pages/inventory/InventoryReportsPage'));
const StockReservationPage = lazy(() => import('../pages/inventory/StockReservationPage'));
const SerialNumbersPage = lazy(() => import('../pages/inventory/SerialNumbersPage'));
const BatchTrackingPage = lazy(() => import('../pages/inventory/BatchTrackingPage'));

const isSuperAdminHost = typeof window !== 'undefined' && (
  window.location.hostname.includes('demo9') ||
  window.location.hostname.includes('superadmin') ||
  (typeof __BUILD_TARGET__ !== 'undefined' && __BUILD_TARGET__ === 'sa')
);

function RoleCustomerRedirect() {
  const { user } = useSelector((s) => s.caAuth);
  const role = user?.roleName?.toLowerCase() || '';
  const isVisitOnly = role === 'field sales manager' ||
    role === 'field sales executive' ||
    role === 'visit manager' ||
    role === 'visit executive' ||
    (role.includes('field sales') && !role.includes('crm')) ||
    (role.includes('visit') && !role.includes('crm'));
  if (isVisitOnly) {
    return <Navigate to="/ca/field-sales/customers" replace />;
  }
  return <Navigate to="/ca/commerce/customers" replace />;
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loader />}>
        <Routes>
          {/* Public Client Invoice Payment Link */}
          <Route path="/invoice/:publicToken" element={<PublicInvoicePaymentPage />} />

          {/* Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          </Route>

          {/* Protected Routes */}
          <Route element={<PrivateRoute><DashboardLayout /></PrivateRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/companies" element={<CompaniesPage />} />
            <Route path="/companies/new" element={<CompanyFormPage />} />
            <Route path="/companies/:id/edit" element={<CompanyFormPage />} />
            <Route path="/companies/:id/users" element={<CompanyUsersPage />} />
            <Route path="/companies/:id/modules" element={<ModulesPage />} />
            <Route path="/companies/:id" element={<CompanyDetailPage />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/hierarchy" element={<HierarchyPage />} />
            <Route path="/settings" element={<CompanySettingsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/profile" element={<MyProfilePage />} />
          </Route>

          {/* CA Routes & Direct Aliases */}
          <Route path="/ca" element={<Navigate to="/ca/dashboard" replace />} />
          <Route path="/ca/" element={<Navigate to="/ca/dashboard" replace />} />
          <Route path="/ca/login" element={<CALoginPage />} />
          <Route element={<CAPrivateRoute><CompanyAdminLayout /></CAPrivateRoute>}>
            <Route path="/ca/dashboard" element={<CADashboardPage />} />
            <Route path="/ca/customers" element={<RoleCustomerRedirect />} />
            <Route path="/ca/customer" element={<RoleCustomerRedirect />} />
            <Route path="/ca/visit-customers" element={<Navigate to="/ca/field-sales/customers" replace />} />
            <Route path="/ca/routes" element={<Navigate to="/ca/field-sales/routes" replace />} />
            <Route path="/ca/beat-plans" element={<Navigate to="/ca/field-sales/beat-plans" replace />} />
            <Route path="/ca/visits" element={<Navigate to="/ca/field-sales/visits" replace />} />
            <Route path="/ca/employees" element={<CAEmployeesPage />} />
            <Route path="/ca/employees/new" element={<CAEmployeeFormPage />} />
            <Route path="/ca/employees/:id/edit" element={<CAEmployeeFormPage />} />
            <Route path="/ca/employees/import" element={<CAEmployeeImportPage />} />
            <Route path="/ca/employees/:id" element={<CAEmployeeProfilePage />} />
            <Route path="/ca/roles" element={<CARolesPage />} />
            <Route path="/ca/roles/menus" element={<CARoleMenuAccessPage />} />
            <Route path="/ca/settings" element={<CASettingsPage />} />
            <Route path="/ca/website" element={<WebsiteSettingsPage />} />
            <Route path="/ca/website/pages" element={<PagesManager />} />
            <Route path="/ca/website/menus" element={<NavigationMenuManager />} />
            <Route path="/ca/website/footer" element={<FooterManager />} />
            <Route path="/ca/website/homepage" element={<HomepageManager />} />
            <Route path="/ca/website/media" element={<MediaLibraryManager />} />
            <Route path="/ca/website/seo" element={<SeoManager />} />
            <Route path="/ca/website/forms" element={<FormsManager />} />
            <Route path="/ca/website/analytics" element={<AnalyticsManager />} />
            <Route path="/ca/website/banners" element={<BannerManager />} />
            <Route path="/ca/website/blogs" element={<BlogsManager />} />
            <Route path="/ca/website/testimonials" element={<TestimonialsManager />} />
            <Route path="/ca/website/faqs" element={<FaqsManager />} />
            <Route path="/ca/audit-logs" element={<CAAuditLogsPage />} />
            <Route path="/ca/profile" element={<CompanyAdminProfilePage />} />
            <Route path="/ca/crm/dashboard" element={<CrmDashboardPage />} />
            <Route path="/ca/crm/deals" element={<DealKanbanPage />} />
            <Route path="/ca/crm/deals/kanban" element={<DealKanbanPage />} />
            <Route path="/ca/crm/deals/list" element={<DealListPage />} />
            <Route path="/ca/crm/deals/:id" element={<DealDetailPage />} />
            <Route path="/ca/crm/quotes" element={<QuotationListPage />} />
            <Route path="/ca/crm/quotes/new" element={<QuotationBuilderPage />} />
            <Route path="/ca/crm/quotes/:id" element={<QuotationDetailPage />} />
            <Route path="/ca/crm/leads" element={<LeadListPage />} />
            <Route path="/ca/crm/leads/new" element={<LeadFormPage />} />
            <Route path="/ca/crm/leads/:id/edit" element={<LeadFormPage />} />
            <Route path="/ca/crm/leads/import" element={<LeadImportPage />} />
            <Route path="/ca/crm/leads/:id" element={<LeadDetailsPage />} />
            <Route path="/ca/crm/follow-ups" element={<FollowUpWorkspacePage />} />
            <Route path="/ca/crm/scoring" element={<LeadScoringPage />} />
            <Route path="/ca/crm/invoices" element={<ProformaInvoicePage />} />
            <Route path="/ca/crm/deal-invoices" element={<CrmDealInvoicesPage />} />
            <Route path="/ca/crm/payments" element={<CrmPaymentsPage />} />
            <Route path="/ca/crm/aging" element={<LeadAgingPage />} />
            <Route path="/ca/crm/targets" element={<TargetSettingPage />} />
            <Route path="/ca/crm/performance" element={<PerformanceTrackingPage />} />
            <Route path="/ca/crm/reports" element={<CRMReportsPage />} />
            <Route path="/ca/crm/states" element={<StatesMasterPage />} />
            <Route path="/ca/crm/cities" element={<CitiesMasterPage />} />
            <Route path="/ca/config/states" element={<StatesMasterPage />} />
            <Route path="/ca/config/cities" element={<CitiesMasterPage />} />

            {/* Inventory / Phase 8 Routes */}
            <Route path="/ca/inventory/dashboard" element={<InventoryDashboardPage />} />
            <Route path="/ca/inventory/warehouses" element={<WarehouseListPage />} />
            <Route path="/ca/inventory/warehouses/new" element={<WarehouseFormPage />} />
            <Route path="/ca/inventory/warehouses/:id/edit" element={<WarehouseFormPage />} />
            <Route path="/ca/inventory/opening-stock" element={<OpeningStockPage />} />
            <Route path="/ca/inventory/ledger" element={<StockLedgerPage />} />
            <Route path="/ca/inventory/transfers" element={<StockTransferListPage />} />
            <Route path="/ca/inventory/transfers/new" element={<StockTransferFormPage />} />
            <Route path="/ca/inventory/adjustments" element={<StockAdjustmentListPage />} />
            <Route path="/ca/inventory/adjustments/new" element={<StockAdjustmentPage />} />
            <Route path="/ca/inventory/reservations" element={<StockReservationPage />} />
            <Route path="/ca/inventory/serial-numbers" element={<SerialNumbersPage />} />
            <Route path="/ca/inventory/batches" element={<BatchTrackingPage />} />
            <Route path="/ca/inventory/reports" element={<InventoryReportsPage />} />

            <Route path="/ca/visits" element={<VisitManagementPage />} />

            {/* Commerce / Phase 4 Routes */}
            <Route path="/ca/network/dashboard" element={<NetworkDashboardPage />} />
            <Route path="/ca/commerce/customers" element={<CustomerListPage />} />
            <Route path="/ca/commerce/customers/new" element={<CustomerFormPage />} />
            <Route path="/ca/commerce/customers/:id/edit" element={<CustomerFormPage />} />
            <Route path="/ca/commerce/customers/:id" element={<CustomerDetailPage />} />
            <Route path="/ca/commerce/customers/addresses" element={<CustomerAddressesPage />} />

            <Route path="/ca/commerce/dealers" element={<DealerListPage />} />
            <Route path="/ca/commerce/dealers/new" element={<DealerFormPage />} />
            <Route path="/ca/commerce/dealers/:id/edit" element={<DealerFormPage />} />
            <Route path="/ca/commerce/dealers/:id" element={<DealerDetailPage />} />
            <Route path="/ca/commerce/dealers/addresses" element={<DealerAddressesPage />} />
            <Route path="/ca/commerce/dealers/pricing" element={<DealerPricingScreen />} />
            <Route path="/ca/commerce/dealers/credit" element={<DealerCreditScreen />} />
            <Route path="/ca/commerce/dealers/outstanding" element={<OutstandingTrackingScreen />} />
            <Route path="/ca/commerce/reports" element={<CommerceReportsPage />} />

            {/* Phase 5 Orders & Dispatch Routes */}
            <Route path="/ca/commerce/orders" element={<OrderListPage />} />
            <Route path="/ca/commerce/orders/new" element={<OrderFormPage />} />
            <Route path="/ca/commerce/orders/:id/edit" element={<OrderFormPage />} />
            <Route path="/ca/commerce/orders/:id" element={<OrderDetailPage />} />
            <Route path="/ca/commerce/dispatch" element={<DispatchListPage />} />
            <Route path="/ca/commerce/dispatch/new" element={<DispatchFormPage />} />
            <Route path="/ca/commerce/dispatch/:id" element={<DispatchDetailPage />} />
            <Route path="/ca/commerce/order-reports" element={<OrderReportsPage />} />
            <Route path="/ca/commerce/order-dashboard" element={<OrderDashboardPage />} />
            <Route path="/ca/commerce/returns" element={<ReturnListPage />} />
            <Route path="/ca/commerce/returns/new" element={<ReturnFormPage />} />
            <Route path="/ca/commerce/returns/:id" element={<ReturnDetailPage />} />

            {/* Catalog / Phase 3 Routes */}
            <Route path="/ca/catalog/dashboard" element={<CatalogDashboardPage />} />
            <Route path="/ca/catalog/hierarchy-config" element={<HierarchyConfigPage />} />
            <Route path="/ca/catalog/nodes" element={<HierarchyNodePage />} />
            <Route path="/ca/catalog/nodes/:levelId" element={<HierarchyNodePage />} />
            <Route path="/ca/catalog/products" element={<ProductListPage />} />
            <Route path="/ca/catalog/products/new" element={<ProductFormPage />} />
            <Route path="/ca/catalog/products/:id/edit" element={<ProductFormPage />} />
            <Route path="/ca/catalog/products/:id" element={<ProductDetailPage />} />
            <Route path="/ca/catalog/reports" element={<CatalogReportsPage />} />

            {/* Field Sales / Phase 6 Routes */}
            <Route path="/ca/field-sales/dashboard" element={<VisitDashboardPage />} />
            <Route path="/ca/field-sales/map-view" element={<FieldSalesMapViewPage />} />
            <Route path="/ca/field-sales/visits" element={<VisitListPage />} />
            <Route path="/ca/field-sales/visits/new" element={<VisitFormPage />} />
            <Route path="/ca/field-sales/visits/:id" element={<VisitDetailPage />} />
            <Route path="/ca/field-sales/visits/:id/edit" element={<VisitFormPage />} />

            <Route path="/ca/field-sales/routes" element={<RouteListPage />} />
            <Route path="/ca/field-sales/customers" element={<VisitCustomerListPage />} />

            <Route path="/ca/field-sales/beat-plans" element={<BeatPlanListPage />} />
            <Route path="/ca/field-sales/beat-plans/new" element={<BeatPlanFormPage />} />
            <Route path="/ca/field-sales/beat-plans/:id/edit" element={<BeatPlanFormPage />} />

            {/* Billing Module Routes */}
            <Route path="/ca/billing/dashboard" element={<BillingDashboardPage />} />
            <Route path="/ca/billing/pos" element={<PosCounterPage />} />
            <Route path="/ca/billing/sales" element={<BillingSalesPage />} />
            <Route path="/ca/billing/sales/new" element={<CreateSalesInvoicePage />} />
            <Route path="/ca/billing/purchases" element={<BillingPurchasesPage />} />
            <Route path="/ca/billing/purchases/new" element={<CreatePurchaseBillPage />} />
            <Route path="/ca/billing/parties" element={<BillingPartiesPage />} />
            <Route path="/ca/billing/stock" element={<BillingStockPage />} />
            <Route path="/ca/billing/accounting" element={<BillingAccountingPage />} />
            <Route path="/ca/billing/gst" element={<BillingGstPage />} />
          </Route>

          {isSuperAdminHost ? (
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          ) : (
            <Route path="/" element={<PublicSiteGateway />} />
          )}

          {/* Shared Public Website Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/home" element={<StorefrontHomePage />} />
            <Route path="/shop" element={<StorefrontCatalogPage />} />
            <Route path="/products" element={<StorefrontCatalogPage />} />
            <Route path="/product/:slug" element={<StorefrontProductDetailPage />} />
            <Route path="/cart" element={<StorefrontCartPage />} />
            <Route path="/checkout" element={<StorefrontCheckoutPage />} />
            <Route path="/my-orders" element={<CustomerOrdersPage />} />
            <Route path="/my-orders/:id" element={<CustomerOrderDetailPage />} />
            <Route path="/orders" element={<CustomerOrdersPage />} />
            <Route path="/orders/:id" element={<CustomerOrderDetailPage />} />
            <Route path="/my-addresses" element={<PublicCustomerAddressesPage />} />
            <Route path="/addresses" element={<PublicCustomerAddressesPage />} />
            <Route path="/account/addresses" element={<PublicCustomerAddressesPage />} />
            <Route path="/page/:slug" element={<StaticHomepage />} />
          </Route>

          {/* Public CPQ Quotation Digital Acceptance Portal */}
          <Route path="/quote/:publicToken" element={<PublicQuoteAcceptance />} />

          <Route path="*" element={<Navigate to={isSuperAdminHost ? "/login" : "/ca/login"} replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

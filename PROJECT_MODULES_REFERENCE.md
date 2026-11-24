# Zyro CRM-Commerce Platform — Full Module Reference
> Generated: 2026-06-13 | Technology Stack: React (Vite) + ASP.NET Core + MySQL/SQL
> Projects: `frontend` (Super Admin), `commerce-website` (Public Storefront), `backend` (ASP.NET Core API)

---

## Project Overview

| Project | Tech | Purpose | URL Pattern |
|---|---|---|---|
| `frontend` | React + MUI | Super Admin & Company Admin panels | `/` (port 5173) |
| `commerce-website` | React + MUI | Public B2C/B2B storefront per company | `/?companyCode=XXX` |
| `backend` | ASP.NET Core 8 (C#) | Unified REST API for all clients | `/api/...` |
| `database` | SQL/MySQL | Schema migrations and seed data | — |

---

## ARCHITECTURE LAYERS (Backend)

```
CRMCommerce.API        → Controllers (REST Endpoints)
CRMCommerce.BAL        → Business Logic / Services
CRMCommerce.DAL        → Data Access Layer (Repositories)
CRMCommerce.MODEL      → Entities & DTOs
CRMCommerce.COMMON     → Shared constants, models, helpers
DbMigrator             → Database migration runner
```

---

## ═══════════════════════════════════════════════════════
## MODULE 1 — SUPER ADMIN (frontend — `/` routes)
## ═══════════════════════════════════════════════════════

**Who uses it:** The platform owner / super admin team only.
**Auth Route:** `/login` → JWT token stored in localStorage (role: `SuperAdmin`)
**Layout:** `DashboardLayout` with sidebar navigation

---

### 1.1 Authentication (Super Admin)

**Frontend Pages:**
- `pages/auth/LoginPage.jsx` — Email + password login form
- `pages/auth/ForgotPasswordPage.jsx` — Email-based password reset trigger

**Backend API:**
- `POST /api/auth/login` — Returns JWT access token + refresh token
- `POST /api/auth/refresh-token` — Exchange refresh token for new access token
- `POST /api/auth/logout` — Revokes all refresh tokens (requires SuperAdmin role)
- `POST /api/auth/forgot-password` — Triggers reset email (safe response regardless of email existence)

**Controller:** `AuthController.cs`
**Service:** `AuthService.cs`
**Roles Allowed:** Public (login/forgot), SuperAdmin (logout)

---

### 1.2 Super Admin Dashboard

**Frontend Page:** `pages/dashboard/DashboardPage.jsx`
**Route:** `/dashboard`

**Description:** Main landing page after super admin login. Shows platform-wide statistics including total companies, subscriptions, and activity metrics.

**Backend API:**
- `GET /api/ca/{companyId}/dashboard/stats` — Summary statistics
- `GET /api/ca/{companyId}/dashboard/charts` — Chart data

**Controller:** `CompanyAdminDashboardController` (Phase1Controllers.cs)

---

### 1.3 Company Management

**Frontend Pages:**
- `pages/companies/CompaniesPage.jsx` — Searchable & paginated company list
- `pages/companies/CompanyFormPage.jsx` — Create / Edit company form (with logo upload)
- `pages/companies/CompanyDetailPage.jsx` — Full company detail view with all config tabs
- `pages/companies/CompanyUsersPage.jsx` — View company users/employees

**Routes:** `/companies`, `/companies/new`, `/companies/:id/edit`, `/companies/:id`, `/companies/:id/users`

**Features:**
- Create, update, and manage company records
- Upload company logo (stored in `/uploads/`)
- Set company status: Active / Inactive / Suspended
- View all users under each company
- Access nested company configuration

**Backend API:**
- `GET /api/company` — List all companies (paginated, searchable) [SuperAdmin]
- `GET /api/company/{id}` — Get company by ID [SuperAdmin or owning CompanyAdmin]
- `POST /api/company` — Create/Update company with optional logo upload [SuperAdmin]
- `PATCH /api/company/{id}/status` — Update company status [SuperAdmin]

**Controller:** `CompanyController.cs`
**Service:** `ICompanyService` → `Services.cs`

---

### 1.4 Module Management

**Frontend Page:** `pages/modules/ModulesPage.jsx`
**Routes:** `/modules`, `/companies/:id/modules`

**Description:** Toggle which functional modules (CRM, Catalog, Commerce, Field Sales, Inventory, Website/CMS) are enabled or disabled per company. This controls feature access across the entire platform.

**Modules Manageable:**
- CRM (Lead Management)
- Catalog (Product Hierarchy + Products)
- Commerce (Customers, Dealers, Orders)
- Field Sales (Visits, Beat Plans)
- Inventory (Warehouses, Stock)
- Website CMS

**Backend API:**
- `GET /api/companies/{companyId}/modules` — Get module config for company
- `POST /api/companies/{companyId}/modules` — Save module toggles [SuperAdmin]

**Controller:** `ModuleController` (FeatureControllers.cs)
**Service:** `IModuleService`

---

### 1.5 Subscription & Plan Management

**Frontend Page:** `pages/subscriptions/SubscriptionsPage.jsx`
**Route:** `/subscriptions`

**Description:** Manage subscription plans (pricing tiers) and assign/renew plans for companies.

**Features:**
- Create / Edit / List subscription plans
- Assign a plan to a company with start/end dates
- Renew company subscriptions
- View plan details per company

**Backend API:**
- `GET /api/plans` — Get all subscription plans [SuperAdmin]
- `GET /api/plans/{id}` — Get plan by ID [SuperAdmin]
- `POST /api/plans` — Create/Update subscription plan [SuperAdmin]
- `GET /api/companies/{companyId}/subscription` — Get company's current subscription [SuperAdmin]
- `POST /api/companies/{companyId}/subscription/assign` — Assign a plan to company [SuperAdmin]
- `POST /api/companies/{companyId}/subscription/renew` — Renew subscription [SuperAdmin]

**Controllers:** `SubscriptionPlanController`, `SubscriptionController` (FeatureControllers.cs)
**Service:** `ISubscriptionService`

---

### 1.6 Product Hierarchy Configuration (Super Admin)

**Frontend Page:** `pages/hierarchy/HierarchyPage.jsx`
**Route:** `/hierarchy`

**Description:** Super admin defines the product hierarchy levels (e.g., Category → Sub-Category → Brand) that each company can use for its product catalog. This is a template/config level operation.

**Backend API:**
- `GET /api/companies/{companyId}/hierarchy` — Get hierarchy levels for company [SuperAdmin]
- `POST /api/companies/{companyId}/hierarchy` — Save/create hierarchy level [SuperAdmin]
- `DELETE /api/companies/{companyId}/hierarchy/{id}` — Delete hierarchy level [SuperAdmin]

**Controller:** `ProductHierarchyController` (FeatureControllers.cs)
**Service:** `IProductHierarchyService`

---

### 1.7 CRM Configuration (Super Admin)

**Frontend Page:** `pages/settings/CompanySettingsPage.jsx` (via CRM config tab)
**Route:** `/settings`

**Description:** Super admin configures CRM-level settings per company — lead sources, follow-up types, lead statuses, and pipeline stages.

**Backend API:**
- `GET /api/companies/{companyId}/crm-config` — Get CRM configuration [SuperAdmin]
- `POST /api/companies/{companyId}/crm-config` — Save CRM configuration [SuperAdmin]

**Controller:** `CRMConfigController` (FeatureControllers.cs)
**Service:** `ICRMConfigService`

---

### 1.8 Branding Configuration (Super Admin)

**Frontend Page:** `pages/branding/BrandingPage.jsx`

**Description:** Upload and configure branding assets (logo, favicon) and color schemes per company. These values flow into the commerce website for dynamic theming.

**Backend API:**
- `GET /api/companies/{companyId}/branding` — Get company branding [SuperAdmin, CompanyAdmin]
- `POST /api/companies/{companyId}/branding` — Upload logo, favicon, save brand colors [SuperAdmin, CompanyAdmin]
  - Supports multipart/form-data for logo and favicon image files

**Controller:** `BrandingController` (FeatureControllers.cs)
**Service:** `IBrandingService`

---

### 1.9 Super Admin Reports

**Frontend Page:** `pages/reports/ReportsPage.jsx`
**Route:** `/reports`

**Description:** Platform-wide reporting for the super admin. Covers company activity, subscription statuses, and platform usage metrics.

**Reports Available:**
- Company Report (companies by date range, status, activity)
- Subscription Report (active/expired subscriptions across companies)
- Usage Report (API and feature usage per company)

**Backend API:**
- `GET /api/reports/companies` — Company-level report with date filter [SuperAdmin]
- `GET /api/reports/subscriptions` — Subscription status report [SuperAdmin]
- `GET /api/reports/usage` — Usage metrics report [SuperAdmin]

**Controller:** `ReportsController` (FeatureControllers.cs)
**Service:** `IReportsService`

---

### 1.10 Super Admin Profile

**Frontend Page:** `pages/profile/MyProfilePage.jsx`
**Route:** `/profile`

**Description:** View and update the super admin's own profile information.

---

## ═══════════════════════════════════════════════════════
## MODULE 2 — COMPANY ADMIN (frontend — `/ca/` routes)
## ═══════════════════════════════════════════════════════

**Who uses it:** The business owner / company administrator managing their own company.
**Auth Route:** `/ca/login` → JWT token (role: `CompanyAdmin`)
**Layout:** `CompanyAdminLayout` with sidebar

---

### 2.1 Company Admin Authentication

**Frontend Pages:**
- `pages/company-admin/auth/CompanyAdminLoginPage.jsx`

**Backend API:**
- `POST /api/ca/auth/login` — Returns JWT + refresh token for company admin
- `POST /api/ca/auth/refresh-token` — Exchange refresh token
- `POST /api/ca/auth/logout` — Revoke refresh tokens

**Controller:** `CompanyAdminAuthController` (Phase1Controllers.cs)
**Service:** `ICompanyAdminAuthService`

---

### 2.2 Company Admin Dashboard

**Frontend Page:** `pages/company-admin/dashboard/CompanyAdminDashboardPage.jsx`
**Route:** `/ca/dashboard`

**Description:** Company-level summary dashboard showing employees, leads, orders, and visit counts, plus charts for activity trends.

**Backend API:**
- `GET /api/ca/{companyId}/dashboard/stats` — KPI summary cards
- `GET /api/ca/{companyId}/dashboard/charts` — Chart/trend data

**Controller:** `CompanyAdminDashboardController` (Phase1Controllers.cs)

---

### 2.3 Employee Management

**Frontend Pages:**
- `pages/company-admin/employees/EmployeesPage.jsx` — List employees
- `pages/company-admin/employees/EmployeeModal.jsx` — Create/Edit employee modal

**Route:** `/ca/employees`

**Features:**
- Add, edit, activate/deactivate employees
- Assign roles to employees
- Filter by department, status, role
- Reset employee passwords
- Audit logged on create/update actions

**Backend API:**
- `GET /api/ca/{companyId}/employees` — List employees with filters & pagination
- `GET /api/ca/{companyId}/employees/{id}` — Get employee by ID
- `GET /api/ca/{companyId}/employees/managers` — Dropdown list of managers
- `POST /api/ca/{companyId}/employees` — Create/Update employee (Save unified endpoint)
- `PATCH /api/ca/{companyId}/employees/{id}/status` — Activate/Deactivate
- `POST /api/ca/{companyId}/employees/{id}/reset-password` — Reset password

**Controller:** `EmployeeController` (Phase1Controllers.cs)
**Service:** `IEmployeeService`

---

### 2.4 Role & Permission Management

**Frontend Pages:**
- `pages/company-admin/roles/RolesPage.jsx` — List and manage roles
- Permission editor built within the roles page

**Route:** `/ca/roles`

**Features:**
- Create, update, delete custom roles for the company
- Clone existing roles as templates
- Configure fine-grained permissions per role (module-level access control)

**Backend API:**
- `GET /api/ca/{companyId}/roles` — List all roles
- `GET /api/ca/{companyId}/roles/{id}` — Get role by ID
- `POST /api/ca/{companyId}/roles` — Create/Update role
- `DELETE /api/ca/{companyId}/roles/{id}` — Delete role (checks for assigned users)
- `POST /api/ca/{companyId}/roles/{id}/clone` — Clone role with new name
- `GET /api/ca/{companyId}/roles/{roleId}/permissions` — Get permissions for role
- `POST /api/ca/{companyId}/roles/{roleId}/permissions` — Save all permissions for role

**Controllers:** `RoleController`, `PermissionController` (Phase1Controllers.cs)
**Services:** `IRoleService`, `IPermissionService`

---

### 2.5 Company Admin Settings

**Frontend Page:** `pages/company-admin/settings/CompanyAdminSettingsPage.jsx`
**Route:** `/ca/settings`

**Description:** Manage company-level operational settings (timezone, currency, date format, notifications, etc.)

**Backend API:**
- `GET /api/ca/{companyId}/settings` — Get company settings
- `POST /api/ca/{companyId}/settings` — Save company settings

**Controller:** `CompanyAdminSettingsController` (Phase1Controllers.cs)
**Service:** `ICompanySettingsService`

---

### 2.6 Audit Logs

**Frontend Page:** `pages/company-admin/audit-logs/AuditLogsPage.jsx`
**Route:** `/ca/audit-logs`

**Description:** View a paginated audit trail of all administrative actions performed within the company (employee created/updated, role changes, etc.). Filterable by date range and action type.

**Backend API:**
- `GET /api/ca/{companyId}/audit-logs` — List audit logs with filters

**Controller:** `AuditLogController` (Phase1Controllers.cs)
**Service:** `IAuditLogService`

---

### 2.7 Company Admin Profile

**Frontend Page:** `pages/company-admin/profile/CompanyAdminProfilePage.jsx`
**Route:** `/ca/profile`

**Description:** Company admin can view and update their own profile details.

---

## ═══════════════════════════════════════════════════════
## MODULE 3 — CRM (Company Admin — `/ca/crm/` routes)
## ═══════════════════════════════════════════════════════

**Description:** Lead and opportunity management system to track potential customers from inquiry to conversion.

---

### 3.1 CRM Dashboard

**Frontend Page:** `pages/crm/CrmDashboard.jsx`
**Route:** `/ca/crm/dashboard`

**Metrics Shown:** Total leads, leads by status (New/Contacted/Qualified/Converted/Lost), leads by source, employee performance, conversion rate.

**Backend API:**
- `GET /api/crm/{companyId}/dashboard` — CRM KPIs and summary

---

### 3.2 Lead Management

**Frontend Pages:**
- `pages/crm/LeadListPage.jsx` — Searchable, filterable lead list (22KB - feature-rich)
- `pages/crm/LeadDetailsPage.jsx` — Full lead detail with history, follow-ups
- `pages/crm/LeadModal.jsx` — Quick create/edit lead modal
- `pages/crm/FollowUpModal.jsx` — Log follow-up actions

**Routes:** `/ca/crm/leads`, `/ca/crm/leads/:id`

**Features:**
- Create, edit leads with fields: name, phone, email, source, status, assigned employee
- Bulk import leads from CSV/Excel file upload
- Assign leads to employees (single or bulk assign)
- Update lead status (pipeline stage)
- Log follow-up activities (call, email, meeting) with next follow-up dates
- Full lead history/timeline view

**Backend API:**
- `GET /api/crm/{companyId}/leads` — List leads (search, status, assignee filter, pagination)
- `GET /api/crm/{companyId}/leads/{id}` — Lead detail with history
- `POST /api/crm/{companyId}/leads` — Create lead
- `PUT /api/crm/{companyId}/leads/{id}` — Update lead
- `POST /api/crm/{companyId}/leads/import` — Bulk import via file upload
- `PATCH /api/crm/{companyId}/leads/{id}/status` — Update lead status
- `PATCH /api/crm/{companyId}/leads/{id}/assign` — Assign to employee
- `PATCH /api/crm/{companyId}/leads/bulk-assign` — Bulk assign leads to employee
- `POST /api/crm/{companyId}/leads/{leadId}/followups` — Log a follow-up action

---

### 3.3 CRM Reports

**Frontend Page:** `pages/crm/CRMReports.jsx`
**Route:** `/ca/crm/reports`

**Reports Available:**
- Lead report (all leads with details)
- Employee performance report
- Lead source analysis
- Conversion rate report

**Backend API:**
- `GET /api/crm/{companyId}/reports/leads`
- `GET /api/crm/{companyId}/reports/employees`
- `GET /api/crm/{companyId}/reports/sources`
- `GET /api/crm/{companyId}/reports/conversions`

---

## ═══════════════════════════════════════════════════════
## MODULE 4 — PRODUCT CATALOG (Company Admin — `/ca/catalog/` routes)
## ═══════════════════════════════════════════════════════

**Description:** Full product information management system with configurable multi-level hierarchy (e.g., Category > Sub-Category > Brand).

---

### 4.1 Catalog Dashboard

**Frontend Page:** `pages/crm/CatalogDashboard.jsx`
**Route:** `/ca/catalog/dashboard`

**Metrics:** Total products, active/inactive counts, products by hierarchy level.

**Backend API:**
- `GET /api/catalog/{companyId}/dashboard`

---

### 4.2 Product Hierarchy Configuration

**Frontend Pages:**
- `pages/crm/HierarchyConfigPage.jsx` — Define hierarchy level names & order
- `pages/crm/HierarchyNodePage.jsx` — Add/manage nodes at each level (17KB - rich tree management)

**Routes:** `/ca/catalog/nodes`, `/ca/catalog/nodes/:levelId`

**Features:**
- Configure up to N hierarchy levels (e.g., Category > Sub-Category > Brand)
- Add, edit, delete nodes per level
- Bulk import hierarchy nodes from CSV/Excel file
- Tree-based navigation of nodes

**Backend API:**
- `GET /api/catalog/{companyId}/hierarchy-levels` — List hierarchy levels
- `POST/PUT /api/catalog/{companyId}/hierarchy-levels` — Save level
- `DELETE /api/catalog/{companyId}/hierarchy-levels/{id}` — Delete level
- `GET /api/catalog/{companyId}/hierarchy-nodes` — List nodes (filter by levelId, parentId)
- `POST/PUT /api/catalog/{companyId}/hierarchy-nodes` — Save node
- `DELETE /api/catalog/{companyId}/hierarchy-nodes/{id}` — Delete node
- `POST /api/catalog/{companyId}/hierarchy-nodes/{levelId}/import` — Bulk import nodes from file

---

### 4.3 Product Management

**Frontend Pages:**
- `pages/crm/ProductListPage.jsx` — Searchable product list with filters
- `pages/crm/ProductFormPage.jsx` — Create/Edit product (25KB - comprehensive form)
- `pages/crm/ProductDetailPage.jsx` — Full product detail view

**Routes:** `/ca/catalog/products`, `/ca/catalog/products/new`, `/ca/catalog/products/:id/edit`, `/ca/catalog/products/:id`

**Product Fields Include:**
- Name, SKU, description, slug (SEO URL)
- Pricing (base price, MRP, dealer price)
- Tax (HSN code, GST rate)
- Product images / media gallery (upload)
- Hierarchy node assignment (categories)
- Status (Active/Inactive/Draft)
- Custom attributes/specifications

**Features:**
- Full CRUD for products
- Clone an existing product
- Bulk import products from CSV/Excel
- Export products to CSV
- Upload product media/images
- Assign products to multiple hierarchy nodes

**Backend API:**
- `GET /api/catalog/{companyId}/products` — List products (search, status, nodeId filter, pagination)
- `GET /api/catalog/{companyId}/products/{id}` — Get product detail
- `POST /api/catalog/{companyId}/products` — Create product
- `PUT /api/catalog/{companyId}/products/{id}` — Update product
- `PATCH /api/catalog/{companyId}/products/{id}/status` — Update product status
- `POST /api/catalog/{companyId}/products/{id}/clone` — Clone product
- `POST /api/catalog/{companyId}/products/import` — Import products from file
- `GET /api/catalog/{companyId}/products/export` — Export products as CSV
- `POST /api/catalog/{companyId}/products/upload-media` — Upload product image

---

### 4.4 Catalog Reports

**Frontend Page:** `pages/crm/CatalogReports.jsx`
**Route:** `/ca/catalog/reports`

---

## ═══════════════════════════════════════════════════════
## MODULE 5 — COMMERCE (Company Admin — `/ca/commerce/` routes)
## ═══════════════════════════════════════════════════════

**Description:** B2B commerce module managing customers, dealers, orders, dispatches, and returns.

---

### 5.1 Commerce Config

**Frontend Page:** `pages/commerce-config/CommerceConfigPage.jsx`
**Route:** `/ca/commerce-config` (also accessible from super admin)

**Description:** Configure commerce-level settings: order number prefix/format, tax settings, payment terms, credit limit defaults, allowed payment modes, order workflow settings.

**Backend API:**
- `GET /api/companies/{companyId}/commerce-config`
- `POST /api/companies/{companyId}/commerce-config` [SuperAdmin, CompanyAdmin]

---

### 5.2 Customer Management

**Frontend Pages:**
- `pages/commerce/CustomerListPage.jsx` — Searchable customer list (9KB)
- `pages/commerce/CustomerFormPage.jsx` — Create/Edit customer
- `pages/commerce/CustomerDetailPage.jsx` — Customer detail with order history
- `pages/commerce/CustomerAddressesPage.jsx` — Customer address management

**Routes:** `/ca/commerce/customers/*`

**Features:**
- Full CRUD for customers (retail buyers)
- Manage multiple addresses per customer (billing & shipping)
- Set default billing and shipping address
- Bulk upload customers via CSV
- Filter by city, state, status

**Backend API:**
- `GET /api/companies/{companyId}/customers` — List customers
- `GET /api/companies/{companyId}/customers/{id}` — Customer with addresses
- `POST /api/companies/{companyId}/customers` — Create customer
- `PUT /api/companies/{companyId}/customers/{id}` — Update customer
- `PUT /api/companies/{companyId}/customers/{id}/status` — Update status
- `DELETE /api/companies/{companyId}/customers/{id}` — Delete customer
- `POST /api/companies/{companyId}/customers/bulk-upload` — Bulk upload CSV
- `GET/POST/PUT/DELETE /api/companies/{companyId}/customers/{customerId}/addresses` — Address CRUD
- `PUT .../addresses/{addressId}/set-default-billing` — Set default billing
- `PUT .../addresses/{addressId}/set-default-shipping` — Set default shipping

---

### 5.3 Dealer Management

**Frontend Pages:**
- `pages/commerce/DealerListPage.jsx` — Searchable dealer list
- `pages/commerce/DealerFormPage.jsx` — Create/Edit dealer
- `pages/commerce/DealerDetailPage.jsx` — Dealer detail with credit, orders
- `pages/commerce/DealerAddressesPage.jsx` — Address management
- `pages/commerce/DealerPricingScreen.jsx` — Set product-level dealer pricing
- `pages/commerce/DealerCreditScreen.jsx` — Credit limit & ledger management
- `pages/commerce/OutstandingTrackingScreen.jsx` — Dealer outstanding balance

**Routes:** `/ca/commerce/dealers/*`

**Features:**
- Full dealer CRUD (wholesale/B2B buyers)
- Multiple addresses (billing + shipping) with defaults
- Custom product pricing per dealer (override base price)
- Pricing history tracking
- Credit limit management
- Dealer ledger entries (payments received, credit notes)
- Outstanding balance tracking across all dealers
- Bulk upload dealers via CSV

**Backend API:**
- Full CRUD under `GET/POST/PUT/DELETE /api/companies/{companyId}/dealers/*`
- `GET /api/companies/{companyId}/dealers/{id}/pricing` — Get dealer pricing
- `POST /api/companies/{companyId}/dealers/{id}/pricing` — Save dealer pricing
- `GET /api/companies/{companyId}/dealers/{id}/pricing-history` — Pricing history
- `GET /api/companies/{companyId}/dealers/{id}/credit-summary` — Credit summary
- `PUT/POST /api/companies/{companyId}/dealers/{id}/credit-limit` — Set credit limit
- `GET /api/companies/{companyId}/dealers/{id}/credit-history` — Credit history
- `POST /api/companies/{companyId}/dealers/{id}/ledger` — Add ledger entry
- `GET /api/companies/{companyId}/dealers/{id}/ledger` — Get ledger
- `GET /api/companies/{companyId}/dealers/{id}/ledger-summary` — Ledger summary
- `GET /api/companies/{companyId}/dealers/outstanding` — All dealers outstanding

---

### 5.4 Order Management

**Frontend Pages:**
- `pages/commerce/OrderListPage.jsx` — Order list with filters (13KB)
- `pages/commerce/OrderFormPage.jsx` — Create/Edit order (35KB - very comprehensive)
- `pages/commerce/OrderDetailPage.jsx` — Full order detail (25KB)
- `pages/commerce/OrderDashboardPage.jsx` — Order KPI dashboard
- `pages/commerce/OrderReportsPage.jsx` — Order analytics

**Routes:** `/ca/commerce/orders/*`

**Order Types:** Customer Order, Dealer Order
**Order Statuses:** Draft → Confirmed → Processing → Dispatched → Delivered → Cancelled

**Features:**
- Create orders for customers or dealers
- Line items with quantity, price, discount, tax
- Automatic pricing (with dealer custom pricing if applicable)
- Order status workflow management
- Full order history and audit trail

**Backend API:**
- `GET /api/companies/{companyId}/orders` — List orders (search, status, type, customer/dealer filter, pagination)
- `GET /api/companies/{companyId}/orders/{id}` — Get order with all details
- `POST /api/companies/{companyId}/orders` — Create order
- `PUT /api/companies/{companyId}/orders/{id}` — Update order
- `PUT /api/companies/{companyId}/orders/{id}/status` — Update order status (with remarks via header)
- `GET /api/companies/{companyId}/reports/dashboard` — Order dashboard
- `GET /api/companies/{companyId}/reports/orders` — Order report
- `GET /api/companies/{companyId}/reports/revenue` — Revenue report

---

### 5.5 Dispatch Management

**Frontend Pages:**
- `pages/commerce/DispatchListPage.jsx` — List dispatches
- `pages/commerce/DispatchFormPage.jsx` — Create dispatch record (13KB)
- `pages/commerce/DispatchDetailPage.jsx` — Dispatch detail view

**Routes:** `/ca/commerce/dispatch/*`

**Description:** Manage physical dispatch of goods against orders. Creating a dispatch deducts inventory from the assigned warehouse automatically.

**Features:**
- Create dispatch against an order
- Specify dispatch date, courier, tracking number, vehicle info
- Auto-deducts inventory on dispatch creation
- Dispatch deletion reverses inventory

**Backend API:**
- `GET /api/companies/{companyId}/dispatch` — List dispatches
- `GET /api/companies/{companyId}/dispatch/{id}` — Get dispatch detail
- `POST /api/companies/{companyId}/dispatch` — Create dispatch (triggers inventory deduction)
- `DELETE /api/companies/{companyId}/dispatch/{id}` — Delete dispatch (reverses inventory)
- `GET /api/companies/{companyId}/reports/dispatch` — Dispatch report

---

### 5.6 Return Management

**Frontend Pages:**
- `pages/commerce/ReturnListPage.jsx` — Return requests list
- `pages/commerce/ReturnFormPage.jsx` — Create return request
- `pages/commerce/ReturnDetailPage.jsx` — Return detail view

**Routes:** `/ca/commerce/returns/*`

**Features:**
- Create return request against an order
- Return status workflow: Requested → Approved → Received → Refunded/Rejected
- Remarks and reason tracking

**Backend API:**
- `GET /api/companies/{companyId}/returns` — List returns
- `GET /api/companies/{companyId}/returns/{id}` — Get return detail
- `POST /api/companies/{companyId}/returns` — Create return
- `PUT /api/companies/{companyId}/returns/{id}/status` — Update return status

---

### 5.7 Commerce Reports

**Frontend Page:** `pages/commerce/CommerceReportsPage.jsx`
**Route:** `/ca/commerce/reports`

**Reports Available:**
- Customer report (filterable by city, state, status, date)
- Dealer report (same filters)
- Outstanding balance report
- Dealer pricing report

**Backend API:**
- `GET /api/companies/{companyId}/reports/customers`
- `GET /api/companies/{companyId}/reports/dealers`
- `GET /api/companies/{companyId}/reports/outstanding`
- `GET /api/companies/{companyId}/reports/dealer-pricing`

---

## ═══════════════════════════════════════════════════════
## MODULE 6 — FIELD SALES / VISITS (Company Admin — `/ca/field-sales/` routes)
## ═══════════════════════════════════════════════════════

**Description:** Field sales executive visit tracking — plan visits, check-in/out with GPS, log outcomes and notes.

---

### 6.1 Visit Dashboard

**Frontend Page:** `pages/field-sales/VisitDashboardPage.jsx`
**Route:** `/ca/field-sales/dashboard`

**Metrics:** Total visits, visits by status, employee-wise visit count, upcoming visits.

---

### 6.2 Beat Plan Management

**Frontend Pages:**
- `pages/field-sales/BeatPlanListPage.jsx` — List beat plans
- `pages/field-sales/BeatPlanFormPage.jsx` — Create/Edit beat plan (16KB)

**Routes:** `/ca/field-sales/beat-plans/*`

**Description:** A Beat Plan is a predefined route/schedule for field sales executives. It groups dealers/customers to be visited on specific days/routes.

**Features:**
- Create beat plans with assigned employees, days of week, and customer/dealer list
- Edit and delete beat plans
- View beat plan details

**Backend API:**
- `GET /api/companies/{companyId}/beatplans` — List beat plans
- `GET /api/companies/{companyId}/beatplans/{id}` — Get beat plan
- `POST /api/companies/{companyId}/beatplans` — Create beat plan
- `PUT /api/companies/{companyId}/beatplans/{id}` — Update beat plan
- `DELETE /api/companies/{companyId}/beatplans/{id}` — Delete beat plan

---

### 6.3 Visit Management

**Frontend Pages:**
- `pages/field-sales/VisitListPage.jsx` — List all visits with filters
- `pages/field-sales/VisitFormPage.jsx` — Create/Edit visit (15KB)
- `pages/field-sales/VisitDetailPage.jsx` — Full visit detail with check-in/out, photos, notes (19KB)

**Routes:** `/ca/field-sales/visits/*`

**Features:**
- Create planned visits for employees
- Check-in with GPS coordinates and timestamp
- Check-out with GPS coordinates and duration
- Log visit notes
- Record visit outcomes (sale made, follow-up needed, etc.)
- Upload visit photos
- Cancel visits
- Filter by employee, dealer, customer, status, date range

**Backend API:**
- `GET /api/companies/{companyId}/visits` — List visits (many filters)
- `GET /api/companies/{companyId}/visits/{id}` — Get visit detail
- `POST /api/companies/{companyId}/visits` — Create visit
- `PUT /api/companies/{companyId}/visits/{id}` — Update visit
- `POST /api/companies/{companyId}/visits/{id}/cancel` — Cancel visit
- `POST /api/companies/{companyId}/visits/{id}/checkin` — Record check-in (GPS)
- `POST /api/companies/{companyId}/visits/{id}/checkout` — Record check-out (GPS)
- `POST /api/companies/{companyId}/visits/{id}/notes` — Save visit notes
- `POST /api/companies/{companyId}/visits/{id}/outcomes` — Save visit outcome
- `POST /api/companies/{companyId}/visits/{id}/photos` — Save visit photo URL

---

## ═══════════════════════════════════════════════════════
## MODULE 7 — INVENTORY (Company Admin — `/ca/inventory/` routes)
## ═══════════════════════════════════════════════════════

**Description:** Multi-warehouse inventory management with stock tracking, transfers, adjustments, serial number and batch tracking.

---

### 7.1 Inventory Dashboard

**Frontend Page:** `pages/inventory/InventoryDashboardPage.jsx`
**Route:** `/ca/inventory/dashboard`

**Metrics:** Total stock value, low-stock alerts, warehouse count, recent movements.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/dashboard`

---

### 7.2 Warehouse Management

**Frontend Pages:**
- `pages/inventory/WarehouseListPage.jsx` — List warehouses
- `pages/inventory/WarehouseFormPage.jsx` — Create/Edit warehouse

**Routes:** `/ca/inventory/warehouses/*`

**Features:**
- Create and manage warehouse locations (name, address, contact)
- View stock levels per warehouse
- Activate/Deactivate warehouses

**Backend API:**
- `GET /api/companies/{companyId}/warehouses` — List warehouses
- `GET /api/companies/{companyId}/warehouses/{id}` — Get warehouse
- `POST /api/companies/{companyId}/warehouses` — Create warehouse
- `PUT /api/companies/{companyId}/warehouses/{id}` — Update warehouse
- `GET /api/companies/{companyId}/warehouses/{id}/stock` — Get stock for warehouse

---

### 7.3 Opening Stock

**Frontend Page:** `pages/inventory/OpeningStockPage.jsx`
**Route:** `/ca/inventory/opening-stock`

**Description:** Enter initial stock quantities for products in each warehouse when setting up the system.

**Backend API:**
- `POST /api/companies/{companyId}/inventory/opening-stock` — Save opening stock
- `GET /api/companies/{companyId}/inventory/opening-stock/history` — View history
- `DELETE /api/companies/{companyId}/inventory/opening-stock/{id}` — Delete entry

---

### 7.4 Stock Ledger

**Frontend Page:** `pages/inventory/StockLedgerPage.jsx`
**Route:** `/ca/inventory/ledger`

**Description:** Complete movement history for any product/warehouse combination. Shows all IN/OUT transactions with dates and references.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/ledger` — Get ledger (filter by warehouse, product, date range)

---

### 7.5 Stock Transfer

**Frontend Pages:**
- `pages/inventory/StockTransferListPage.jsx` — List transfers
- `pages/inventory/StockTransferFormPage.jsx` — Create inter-warehouse transfer

**Routes:** `/ca/inventory/transfers/*`

**Description:** Transfer stock between warehouses. Creates source deduction and destination addition in the ledger.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/transfers` — List transfers
- `POST /api/companies/{companyId}/inventory/transfer` — Create transfer
- `DELETE /api/companies/{companyId}/inventory/transfers/{id}` — Delete transfer (reverses stock)

---

### 7.6 Stock Adjustment

**Frontend Pages:**
- `pages/inventory/StockAdjustmentListPage.jsx` — List adjustments
- `pages/inventory/StockAdjustmentPage.jsx` — Create adjustment

**Routes:** `/ca/inventory/adjustments/*`

**Description:** Manual stock adjustments for damage, loss, physical count corrections, etc. with reason codes.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/adjustments` — List adjustments
- `POST /api/companies/{companyId}/inventory/adjustment` — Create adjustment

---

### 7.7 Stock Reservations

**Frontend Page:** `pages/inventory/StockReservationPage.jsx`
**Route:** `/ca/inventory/reservations`

**Description:** Reserve stock for pending orders to prevent overselling.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/reservations` — List reservations
- `POST /api/companies/{companyId}/inventory/reserve` — Reserve stock
- `POST /api/companies/{companyId}/inventory/release` — Release reservation

---

### 7.8 Serial Number Tracking

**Frontend Page:** `pages/inventory/SerialNumbersPage.jsx`
**Route:** `/ca/inventory/serial-numbers`

**Description:** Track individual serialized items (e.g., electronics). Link serial numbers to specific products and track their status.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/serial-numbers`
- `POST /api/companies/{companyId}/inventory/serial-numbers`

---

### 7.9 Batch Tracking

**Frontend Page:** `pages/inventory/BatchTrackingPage.jsx`
**Route:** `/ca/inventory/batches`

**Description:** Manage products in batches (e.g., pharmaceuticals, food). Track batch numbers, manufacturing dates, and expiry dates.

**Backend API:**
- `GET /api/companies/{companyId}/inventory/batches`
- `POST /api/companies/{companyId}/inventory/batches`

---

### 7.10 Inventory Reports

**Frontend Page:** `pages/inventory/InventoryReportsPage.jsx`
**Route:** `/ca/inventory/reports`

**Reports Available:**
- Stock Summary Report (current levels per product/warehouse)
- Stock Ledger Report (detailed movements)
- Stock Movement Report (IN/OUT trends by date)
- Low Stock Report (products below reorder level)
- Inventory Valuation Report (stock value at cost)
- Warehouse Stock Report (per-warehouse levels)
- Serial Number Report
- Batch Report

**Backend API:**
- `GET /api/companies/{companyId}/reports/stock-summary`
- `GET /api/companies/{companyId}/reports/stock-ledger`
- `GET /api/companies/{companyId}/reports/stock-movement`
- `GET /api/companies/{companyId}/reports/low-stock`
- `GET /api/companies/{companyId}/reports/inventory-valuation`
- `GET /api/companies/{companyId}/reports/warehouse-stock`
- `GET /api/companies/{companyId}/reports/serial-numbers`
- `GET /api/companies/{companyId}/reports/batches`

---

## ═══════════════════════════════════════════════════════
## MODULE 8 — WEBSITE / CMS (Company Admin — `/ca/website/` routes)
## ═══════════════════════════════════════════════════════

**Description:** Content Management System allowing company admins to control the public commerce website content without any coding.

**All CMS API routes:** `POST/GET/PUT/DELETE /api/companies/{companyId}/cms/*`
**Controller:** `CmsControllers.cs`
**Repository:** `ICmsRepositories` → `CmsRepositories.cs`

---

### 8.1 Homepage Manager

**Frontend Page:** `pages/company-admin/cms/HomepageManager.jsx`
**Route:** `/ca/website/homepage`

**Description:** Configure what sections appear on the public homepage and in what order. Each section is a configurable block (Hero, Featured Products, Categories, Testimonials, FAQs, Why Choose Us, etc.).

**Section Types:**
- `hero` — Hero banner with heading, subtext, CTA button, background image/color
- `featured_products` — Showcase selected products
- `featured_categories` — Highlight specific categories
- `testimonials` — Customer review carousel
- `faqs` — FAQ accordion
- `why_choose_us` — Trust badges / USP blocks
- `banner_slider` — Image slider
- Custom product collections

**Backend API:**
- `GET /api/companies/{companyId}/cms/homepage` — Get all homepage sections
- `POST /api/companies/{companyId}/cms/homepage` — Create new section
- `PUT /api/companies/{companyId}/cms/homepage/{id}` — Update section

---

### 8.2 Banner Management

**Frontend Page:** `pages/company-admin/cms/BannerManager.jsx`
**Route:** `/ca/website/banners`

**Description:** Manage promotional banners displayed in the BannerSlider on the homepage or other pages. Each banner has an image, link, title, subtitle, and display order.

**Backend API:**
- `GET /api/companies/{companyId}/cms/banners` — List banners
- `POST /api/companies/{companyId}/cms/banners` — Create banner
- `PUT /api/companies/{companyId}/cms/banners/{id}` — Update banner
- `DELETE /api/companies/{companyId}/cms/banners/{id}` — Delete banner

**Featured Products / Categories (within banner section):**
- `GET/POST /api/companies/{companyId}/cms/featured-products`
- `DELETE /api/companies/{companyId}/cms/featured-products/{productId}`
- `GET/POST /api/companies/{companyId}/cms/featured-categories`
- `DELETE /api/companies/{companyId}/cms/featured-categories/{categoryId}`

---

### 8.3 Product Collections

**Description:** Create named product collections (e.g., "New Arrivals", "Best Sellers") and assign products to them for homepage display.

**Backend API:**
- `GET /api/companies/{companyId}/cms/collections` — List collections
- `POST /api/companies/{companyId}/cms/collections` — Create collection
- `PUT /api/companies/{companyId}/cms/collections/{id}` — Update collection
- `DELETE /api/companies/{companyId}/cms/collections/{id}` — Delete collection
- `GET /api/companies/{companyId}/cms/collections/{collectionId}/products` — Get products in collection
- `POST /api/companies/{companyId}/cms/collections/{collectionId}/products` — Add product to collection
- `POST .../products/bulk` — Bulk add products to collection
- `DELETE .../products/{productId}` — Remove product from collection

---

### 8.4 Static Pages Manager

**Frontend Page:** `pages/company-admin/cms/PagesManager.jsx`
**Route:** `/ca/website/pages`

**Description:** Create and manage static content pages (About Us, Terms & Conditions, Privacy Policy, Refund Policy, etc.) with a rich text editor.

**Backend API:**
- `GET /api/companies/{companyId}/cms/pages` — List pages
- `POST /api/companies/{companyId}/cms/pages` — Create page
- `PUT /api/companies/{companyId}/cms/pages/{id}` — Update page
- `DELETE /api/companies/{companyId}/cms/pages/{id}` — Delete page

---

### 8.5 Blog Management

**Frontend Page:** `pages/company-admin/cms/BlogsManager.jsx`
**Route:** `/ca/website/blogs`

**Description:** Full blog system with categories and posts. Posts support rich content, featured images, SEO meta fields, and publish/draft status.

**Backend API:**
- `GET /api/companies/{companyId}/cms/blogs/categories` — List blog categories
- `POST /api/companies/{companyId}/cms/blogs/categories` — Create category
- `PUT .../categories/{id}` — Update category
- `DELETE .../categories/{id}` — Delete category
- `GET /api/companies/{companyId}/cms/blogs` — List blog posts
- `POST /api/companies/{companyId}/cms/blogs` — Create post
- `PUT /api/companies/{companyId}/cms/blogs/{id}` — Update post
- `DELETE /api/companies/{companyId}/cms/blogs/{id}` — Delete post

---

### 8.6 Testimonials Management

**Frontend Page:** `pages/company-admin/cms/TestimonialsManager.jsx`
**Route:** `/ca/website/testimonials`

**Description:** Manage customer testimonials displayed on the commerce website. Each testimonial has a customer name, avatar, rating, review text, and display order.

**Backend API:**
- `GET/POST /api/companies/{companyId}/cms/testimonials`
- `PUT /api/companies/{companyId}/cms/testimonials/{id}`
- `DELETE /api/companies/{companyId}/cms/testimonials/{id}`

---

### 8.7 FAQs Management

**Frontend Page:** `pages/company-admin/cms/FaqsManager.jsx`
**Route:** `/ca/website/faqs`

**Description:** Manage frequently asked questions displayed on the public website. Organized by question, answer, and display order.

**Backend API:**
- `GET/POST /api/companies/{companyId}/cms/faqs`
- `PUT /api/companies/{companyId}/cms/faqs/{id}`
- `DELETE /api/companies/{companyId}/cms/faqs/{id}`

---

### 8.8 Media Library

**Frontend Page:** `pages/company-admin/cms/MediaLibraryManager.jsx`
**Route:** `/ca/website/media`

**Description:** Centralized file/image upload manager. Files are organized by folder and stored in `/uploads/cms/` on the server. Supports images and documents.

**Backend API:**
- `GET /api/companies/{companyId}/cms/media` — List all media files
- `POST /api/companies/{companyId}/cms/media` — Upload file (multipart/form-data, with folderName)
- `DELETE /api/companies/{companyId}/cms/media/{id}` — Delete media record

---

### 8.9 Website Settings

**Frontend Page:** `pages/company-admin/website/WebsiteSettingsPage.jsx`
**Route:** `/ca/website`

**Sub-Tabs:**
- `BrandingTab.jsx` — Logo, favicon, primary/secondary colors, font selection
- `GeneralConfigTab.jsx` — Site title, meta description, contact info, address
- `SocialMediaTab.jsx` — Facebook, Instagram, Twitter, LinkedIn, YouTube links
- `PaymentGatewaysTab.jsx` — Configure Razorpay/Stripe/other payment gateway credentials
- `EmailConfigTab.jsx` — SMTP or API-based email configuration (masked credentials for non-superadmin)
- `CatalogSettingsTab.jsx` — Show/hide prices, enable inquiry-only mode, catalog display options
- `CustomerSettingsTab.jsx` — Registration settings, guest checkout toggle
- `DealerSettingsTab.jsx` — Dealer portal settings
- `CRMIntegrationTab.jsx` — Link website enquiries to CRM leads automatically

**Backend API:**
- `GET /api/companies/{companyId}/website/gateways` — Payment gateways
- `POST /api/companies/{companyId}/website/gateways` — Create gateway
- `PUT /api/companies/{companyId}/website/gateways/{id}` — Update gateway
- `DELETE /api/companies/{companyId}/website/gateways/{id}` — Delete gateway
- `GET /api/companies/{companyId}/website/email-settings` — Get email config
- `PUT /api/companies/{companyId}/website/email-settings` — Update email config
- `POST /api/companies/{companyId}/website/email-settings/test` — Send test email
- `GET /api/companies/{companyId}/website/social-media` — Get social links
- `POST /api/companies/{companyId}/website/social-media` — Create social link
- `PUT /api/companies/{companyId}/website/social-media/{id}` — Update link
- `DELETE /api/companies/{companyId}/website/social-media/{id}` — Delete link

**Controller:** `Phase7WebsiteControllers.cs`
**Service:** `IPhase7WebsiteServices`

---

## ═══════════════════════════════════════════════════════
## MODULE 9 — COMMERCE WEBSITE (Public Storefront)
## ═══════════════════════════════════════════════════════

**Project:** `commerce-website/`
**Tech:** React + MUI + Redux Toolkit
**Description:** Multi-tenant public-facing e-commerce/catalog website. Each company gets their own storefront, themed with their branding. The site auto-detects the company via hostname or `?companyCode=` query parameter.

---

### 9.1 Company Configuration & Theming

**File:** `commerce-website/src/App.jsx`
**Redux Slice:** `redux/companySlice.js`

**How it works:**
1. On load, calls `GET /api/public/company-config?host={hostname}&companyCode={code}`
2. Receives company config, branding colors, modules enabled, etc.
3. MUI theme is dynamically created using `branding.primaryColor` and `branding.secondaryColor`
4. All subsequent API calls use the `companyId` from the config

---

### 9.2 Public API Endpoints (No Auth Required)

**Controller:** `PublicControllers.cs`
**Route Prefix:** `/api/public`

| Endpoint | Description |
|---|---|
| `GET /api/public/company-config` | Resolve company by host or companyCode — returns branding, modules, config |
| `GET /api/public/catalog/products` | Public product search with filters (no pricing if price-hidden) |
| `GET /api/public/catalog/filters` | Get filter options (categories, attributes) for product listing |
| `GET /api/public/catalog/product/{slug}` | Product detail page by SEO-friendly slug |
| `GET /api/public/catalog/product/{id}/related` | Related products (up to 4) |
| `GET /api/public/cms/faqs` | Public FAQs for the website |
| `GET /api/public/cms/testimonials` | Public testimonials |
| `POST /api/public/enquiry` | Submit contact/product enquiry → creates lead in CRM |

---

### 9.3 Homepage (Dynamic CMS-Driven)

**File:** `pages/HomePage.jsx`
**Components:** `components/cms/CMSSectionRenderer.jsx`

**Description:** The homepage renders sections dynamically based on the CMS configuration stored by the company admin. The `CMSSectionRenderer` maps section types to components:

| Section Type | Component |
|---|---|
| `hero` | `cms/Hero.jsx` |
| `banner_slider` | `cms/BannerSlider.jsx` |
| `featured_products` | `cms/FeaturedProducts.jsx` |
| `featured_categories` | `cms/FeaturedCategories.jsx` |
| `testimonials` | `cms/Testimonials.jsx` |
| `faqs` | `cms/FAQ.jsx` |
| `why_choose_us` | `cms/WhyChooseUs.jsx` |

---

### 9.4 Product Listing Page

**File:** `pages/ProductListingPage.jsx` (8KB)

**Features:**
- Search by keyword
- Filter by category/hierarchy nodes, attributes
- Sort by newest, price low/high, popularity
- Pagination
- Product cards via `components/catalog/ProductCard.jsx`
- Sidebar filters via `components/catalog/ProductFilters.jsx`

---

### 9.5 Product Detail Page

**File:** `pages/ProductDetailPage.jsx` (8KB)
**Component:** `components/catalog/ProductGallery.jsx`

**Features:**
- Product image gallery with zoom
- Product name, SKU, description
- Price display (or price-on-inquiry if configured)
- Specifications / attributes
- Related products
- Enquiry form → submits to CRM via `POST /api/public/enquiry`

---

### 9.6 About Us Page

**File:** `pages/AboutUsPage.jsx` — Displays static CMS about-us content

---

### 9.7 Contact Us Page

**File:** `pages/ContactUsPage.jsx` — Contact form, map, address display

---

### 9.8 Blogs Page

**File:** `pages/BlogsPage.jsx` — Lists published blog posts

---

### 9.9 Header & Footer

**Components:**
- `components/Header.jsx` — Dynamic navigation, logo from branding, search bar, cart icon (if commerce enabled)
- `components/Footer.jsx` — Social links, quick links, contact info — all pulled from company CMS config

---

## ═══════════════════════════════════════════════════════
## CROSS-CUTTING CONCERNS
## ═══════════════════════════════════════════════════════

### Authentication & Authorization

| Role | Description | Auth Endpoint |
|---|---|---|
| `SuperAdmin` | Full platform access | `POST /api/auth/login` |
| `CompanyAdmin` | Full company access | `POST /api/ca/auth/login` |
| `CompanyUser` | Role-based access within company | `POST /api/ca/auth/login` |

- JWT Bearer token authentication
- Refresh token rotation support
- Role-based route protection on both frontend and backend
- Permission-based fine-grained access control per module

---

### File Upload Conventions

| Type | Storage Path | Notes |
|---|---|---|
| Company logos | `/uploads/{filename}` | GUID-based filename |
| Product images | `/uploads/products/{filename}` | GUID-based filename |
| CMS media files | `/uploads/cms/{companyId}_{filename}` | Company-scoped |
| Branding (logo/favicon) | `/uploads/{logo_/favicon_companyId_...}` | Company-scoped |

---

### API Response Format

All API responses follow the standard `ApiResponse<T>` wrapper:
```json
{
  "success": true,
  "message": "Optional message",
  "data": { ... }
}
```

---

### Database Migration

**Project:** `DbMigrator/`
**SQL Files:** `database/` directory (numbered migration files)

Notable migration files include:
- Product catalog tables
- Commerce tables (customers, dealers, orders, dispatch, returns)
- CRM tables (leads, follow-ups)
- Inventory tables (warehouses, stock ledger, transfers, adjustments)
- CMS tables (banners, pages, blogs, testimonials, FAQs, media)
- `35_product_collections.sql` — Product collections for CMS

---

*End of Document — Zyro CRM-Commerce Platform Module Reference*

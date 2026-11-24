# Phase 7.3: Public Commerce Website - Implementation Plan

## 1. Overview
Develop a high-performance, multi-tenant, public-facing product catalog website using React 19 and Vite. The website will dynamically adapt its theme, content, and products based on the accessing domain or subdomain.

## 2. Technical Stack
- **Framework**: React 19 (Vite)
- **UI Library**: Material UI (MUI)
- **State Management**: Redux Toolkit
- **Routing**: React Router 7
- **HTTP Client**: Axios
- **Icons**: Lucide React / MUI Icons
- **Data Persistence**: LocalStorage (for cart/preferences)

## 3. Core Architecture
### A. Multi-Tenant Initialization
- Detect hostname (e.g., `guptamotors.zyro.com` or `localhost:5174`).
- Call `GET /api/public/company/config?domain={host}` to retrieve:
  - Company ID
  - Branding (Logo, Colors, Favicon)
  - Commerce Config (Show Price, Enquiry Enabled, etc.)
  - CMS Homepage Sections

### B. Dynamic Theme Engine
- Create a custom MUI theme provider that injects primary/secondary colors fetched from the API.
- Global Styles for font and spacing based on company preferences.

## 4. Feature Modules
### Module 1: CMS & Discovery
- **Homepage**: Dynamic layout based on enabled sections (Hero, Featured Categories, Why Choose Us, etc.).
- **Banners**: SEO-optimized hero and promotional banners.
- **Static Pages**: Dynamic About Us, Privacy Policy, etc.
- **Blogs**: Integrated blog feed and detail view.

### Module 2: Product Catalog
- **Dynamic Hierarchy**: Sidebar filters generated based on the company's product hierarchy (Category > Subcat > Brand OR Category > Make > Model).
- **Listing Page**:
  - Grid/List toggle.
  - Sorting (Newest, Price, Most Viewed).
  - Search within results.
- **Product Detail**:
  - Image Zoom & Gallery.
  - Spec Tabs (Features, Specifications, Documents, Videos).
  - Related Products slider.

### Module 3: CRM & Enquiry
- **Enquiry Form**: Sticky enquiry button on product cards and details.
- **Lead Generation**: Submit enquiry to `POST /api/public/enquiry` -> Create CRM Lead -> Auto-assign based on CRM rules.

## 5. SEO & Performance
- **SEO URLs**: Clean paths like `/product/brake-pad-toyota-corolla`.
- **Meta Management**: Dynamic `<title>` and `<meta>` tags using `react-helmet-async`.
- **Performance**: Image lazy loading, component code-splitting.

## 6. Implementation Roadmap
1. **Day 1**: Project initialization, Routing setup, API Client configuration.
2. **Day 2**: Multi-tenant detection logic and Theme Engine implementation.
3. **Day 3**: Homepage & CMS section components.
4. **Day 4**: Product Listing with dynamic hierarchy filters.
5. **Day 5**: Product Detail page and Media integration.
6. **Day 6**: CRM Enquiry form and Search functionality.
7. **Day 7**: Testing, SEO audit, and Responsive optimization.

## 7. Verification Strategy
- **Isolation Test**: Access via different domains and verify data segregation.
- **Integration Test**: Submit enquiry and check CRM dashboard for new lead.
- **UI/UX Test**: Verify dynamic visibility (e.g., hide price if `cat_show_price` is false).

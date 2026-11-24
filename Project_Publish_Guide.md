# 📦 Project Publish Guide — Zyro CRM + Commerce SaaS

> Last Updated: 2026-06-24

---

## 🌐 Live Deployment Overview

| Module | Current Live URL | Notes |
|---|---|---|
| **API (Backend)** | https://demo8.way2webhost.com/ | ASP.NET Core, IIS hosted |
| **Commerce Website** | demo6 on way2webhost | Customer-facing storefront |
| **Company Admin (CA)** | demo6 on way2webhost → `/ca/` base path | Co-hosted with Commerce Website |

---

## 📁 Deploy Folder Structure (Local)

```
deploy/
├── api/              ← .NET Backend publish output
├── companyadmin/     ← Company Admin Panel (React/Vite, base: /ca/) → hosted in demo6
└── demo6/            ← Commerce Website + CA module
```

---

## 🔧 Module Details

### 1. API — `deploy/api/`
- **Live URL**: https://demo8.way2webhost.com/
- **Tech**: ASP.NET Core (.NET), IIS with AspNetCoreModuleV2
- **Entry**: `CRMCommerce.API.dll` / `CRMCommerce.API.exe`
- **Database**: MySQL at `50.7.144.138:3306` → `admin_zyro`
- **Config file**: `appsettings.json` (contains DB connection string + JWT secret)
- **IIS Config**: `web.config` (in-process hosting)
- **Upload Dir**: `wwwroot/uploads/`

### 2. Commerce Website — `deploy/demo6/`
- **Hosted at**: demo6 on way2webhost
- **Tech**: React + Vite SPA
- **Assets base path**: `/assets/`
- **Pages**: Home, Product Listing, Product Detail, Cart, Checkout, Login, Signup, Profile, Blogs, About, Contact
- **IIS Config**: `web.config` present (for SPA URL rewriting)

### 3. Company Admin (CA) — `deploy/companyadmin/`
- **Co-hosted with**: demo6 (Commerce Website)
- **Assets base path**: `/ca/assets/` ← note the `/ca/` prefix
- **Tech**: React + Vite SPA
- **Pages**: Dashboard, Orders, Products, Customers, Dealers, CRM, Inventory, Reports, Hierarchy, Roles, Warehouses, etc.

---

## ⚠️ Known Issues / Notes

- [ ] `companyadmin/index.html` title reads **"Zyro — Super Admin"** — should be "Zyro — Company Admin" (bug)
- [ ] `appsettings.json` contains **plain-text credentials** — consider environment variables for production
- [ ] `api/wwwroot/uploads/` is empty — verify upload path config on live server
- [ ] `superadmin` and `companyadmin` may need `web.config` for SPA routing if hosted on IIS sub-apps

---

## 📝 Additional Notes

_(Add more briefing notes here as you share them)_


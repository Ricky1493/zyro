# Zyro Project Automation Scripts

This folder contains automated scripts for launching, building, publishing, and archiving the Zyro project.

---

## 1. Full-Stack Dev Launcher (Run All 3 Projects)

- **PowerShell Launcher**: `Start-AllProjects.ps1`
- **1-Click Batch Launcher**: `start_all_projects.bat`
- **Stop All Services Script**: `Stop-AllProjects.ps1` / `stop_all_projects.bat`

### What it does:
Launches all three services concurrently in dedicated, clearly titled terminal windows:
1. **Backend Web API** (.NET Web API):
   - **URL**: `http://127.0.0.1:5000`
   - **Swagger Docs**: `http://127.0.0.1:5000/swagger`
2. **Company Admin Frontend** (React + Vite):
   - **URL**: `http://localhost:5173/ca/login`
3. **Commerce Storefront Website** (React + Vite):
   - **URL**: `http://localhost:5176`

### Features:
- **Port Conflict Detection**: Checks if ports 5000, 5173, or 5176 are already active and avoids duplicate crashes.
- **Dedicated Windows**: Each service has its own window with live logs for easy debugging and individual restarts.
- **Companion Stop Script**: `Stop-AllProjects.ps1` immediately kills all background processes listening on ports 5000, 5173, and 5176 with 1 click.

### How to run:
- **Option A (Explorer)**: Double-click `start_all_projects.bat`.
- **Option B (PowerShell)**:
  ```powershell
  # Launch all 3 services:
  .\Script\Start-AllProjects.ps1

  # Launch and auto-open browser tabs:
  .\Script\Start-AllProjects.ps1 -OpenBrowser

  # Stop all running services at once:
  .\Script\Stop-AllProjects.ps1
  ```

---

## 2. Demo6 Website Publishing Script

- **PowerShell Script**: `Publish-Demo6Website.ps1`
- **1-Click Batch Launcher**: `publish_demo6.bat`

### What it does:
1. Runs `npm run build` in `commerce-website/` (Storefront at root `/`).
2. Runs `npm run build:ca` in `frontend/` (Company Admin built with `base: '/ca/'`).
3. Stages the single-site IIS deployment structure:
   - Root `/`: Storefront application.
   - Subfolder `/ca/`: Company Admin application.
4. Injects verified IIS URL Rewrite rules:
   - Root `web.config`: Rewrites non-file routes to `/index.html`, exempts `/ca` and `/api`.
   - `/ca/web.config`: Uses `<clear />` and rewrites to `index.html` for Company Admin routes (`/ca/login`, `/ca/dashboard`).
5. Copies fallback CMS upload assets (`/uploads/cms/`).
6. Creates a production deployment zip archive:
   - **Output**: `deploy/demo6_full_build.zip`

### How to run:
- **Option A (Explorer)**: Double-click `publish_demo6.bat`.
- **Option B (PowerShell)**:
  ```powershell
  .\Script\Publish-Demo6Website.ps1
  # To repackage existing dist folders without rebuilding:
  .\Script\Publish-Demo6Website.ps1 -SkipBuild
  ```

---

## 3. 3-Project Source Backup & Compression Script

- **PowerShell Script**: `Compress-AllProjects.ps1`
- **1-Click Batch Launcher**: `compress_all_projects.bat`

### What it does:
1. Compresses all 3 core projects into a single clean `.zip` archive:
   - `backend/` (.NET Web API, models, DAL, BAL, controllers, migrations)
   - `frontend/` (React + Vite Company Admin)
   - `commerce-website/` (React + Vite Storefront)
   - `database/` & `Script/`
2. **Smart Exclusions**: Automatically skips bulky build/cache directories:
   - `node_modules`
   - `bin/` and `obj/`
   - `dist/`
   - `.git/` and `.vs/`
   - `deploy/` and `*.zip`
3. Creates a compact, portable source archive in seconds (~20–35 MB).
4. Generates both a primary archive and a timestamped backup:
   - `deploy/zyro_all_projects_source.zip`
   - `deploy/zyro_all_projects_source_YYYYMMDD_HHmmss.zip`

### How to run:
- **Option A (Explorer)**: Double-click `compress_all_projects.bat`.
- **Option B (PowerShell)**:
  ```powershell
  .\Script\Compress-AllProjects.ps1
  ```

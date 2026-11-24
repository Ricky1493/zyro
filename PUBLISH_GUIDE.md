# 🚀 Publish Guide — Commerce Website & Company Admin

> Project: Zyro CRM + Commerce SaaS
> Last Updated: 2026-06-24

---

## 📁 Project Structure Reference

```
Zyro/
├── commerce-website/     ← Customer-facing storefront (React + Vite)
├── frontend/             ← Company Admin + Super Admin (React + Vite)
├── deploy/
│   ├── demo6/            ← Upload target for demo6.way2webhost.com
│   │   ├── assets/       ← Commerce Website built files
│   │   ├── ca/           ← Company Admin built files
│   │   ├── index.html    ← Commerce Website entry
│   │   └── web.config    ← IIS SPA routing rules
│   ├── companyadmin/     ← Intermediate build output for CA
│   └── api/              ← .NET backend publish output
```

---

## 🛒 1. Commerce Website → `demo6.way2webhost.com/`

**Source folder:** `commerce-website/`
**Live URL:** https://demo6.way2webhost.com/
**API:** https://demo8.way2webhost.com/api (set in `.env.production`)

### Step 1 — Check API URL

Open `commerce-website/.env.production` and confirm:
```
VITE_API_URL=https://demo8.way2webhost.com/api
```

> ⚠️ Do NOT change `.env` (local dev file). Only `.env.production` is used during build.

### Step 2 — Install dependencies (first time only)

```bash
cd commerce-website
npm install
```

### Step 3 — Build for Production

```bash
cd commerce-website
npm run build
```

Output goes to: `commerce-website/dist/`

### Step 4 — Copy to Deploy Folder

Run this from the **Zyro root folder**:

```bash
robocopy commerce-website\dist deploy\demo6 /E /IS /IT /PURGE /XD deploy\demo6\ca /XF deploy\demo6\web.config
```

> ✅ This copies fresh build files, **skips** the `ca/` folder and `web.config` — so Company Admin is never overwritten.

### Step 5 — Upload to Server

Upload the contents of `deploy/demo6/` to the root of `demo6.way2webhost.com` via FTP or Hosting File Manager.

**Do NOT delete or overwrite:**
- `ca/` folder (Company Admin lives here)
- `web.config` (IIS SPA routing)

---

## 🏢 2. Company Admin (CA) → `demo6.way2webhost.com/ca/`

**Source folder:** `frontend/`
**Live URL:** https://demo6.way2webhost.com/ca/
**API:** https://demo8.way2webhost.com/api (set in `frontend/.env.production`)
**Base path:** `/ca/` (set via `BUILD_TARGET=ca` in vite.config.js)

### Step 1 — Check API URL

Open `frontend/.env.production` and confirm:
```
VITE_API_URL=https://demo8.way2webhost.com/api
```

### Step 2 — Install dependencies (first time only)

```bash
cd frontend
npm install
```

### Step 3 — Build for Production (Company Admin)

```bash
cd frontend
npm run build:ca
```

> ⚠️ Always use `build:ca` (NOT `build` or `build:sa`).
> `build:ca` sets `BUILD_TARGET=ca` which sets the Vite base path to `/ca/` automatically.

Output goes to: `frontend/dist/`

### Step 4 — Copy to Deploy Folder

Run this from the **Zyro root folder**:

```bash
robocopy frontend\dist deploy\demo6\ca /E /IS /IT /PURGE /XF deploy\demo6\ca\web.config
```

> ✅ Copies fresh CA build files into `deploy/demo6/ca/`, preserving its `web.config`.

### Step 5 — Upload to Server

Upload the contents of `deploy/demo6/ca/` into the `ca/` subfolder on `demo6.way2webhost.com`.

---

## 🔄 3. Publish Both Together (Full Deploy)

If you've made changes to **both** Commerce Website and Company Admin, run this sequence:

```bash
# Step 1: Build Commerce Website
cd commerce-website
npm run build
cd ..

# Step 2: Build Company Admin
cd frontend
npm run build:ca
cd ..

# Step 3: Copy Commerce Website to deploy/demo6 (skip ca/ and web.config)
robocopy commerce-website\dist deploy\demo6 /E /IS /IT /PURGE /XD deploy\demo6\ca /XF deploy\demo6\web.config

# Step 4: Copy Company Admin to deploy/demo6/ca
robocopy frontend\dist deploy\demo6\ca /E /IS /IT /PURGE /XF deploy\demo6\ca\web.config

# Step 5: Upload deploy/demo6/ to server via FTP
```

---

## ⚙️ Environment Files Reference

| File | Used When | Contains |
|---|---|---|
| `commerce-website/.env` | Local dev (`npm run dev`) | `VITE_API_URL=https://demo8.way2webhost.com/api` |
| `commerce-website/.env.production` | Production build (`npm run build`) | `VITE_API_URL=https://demo8.way2webhost.com/api` |
| `frontend/.env` | Local dev (`npm run dev`) | `VITE_API_URL=http://localhost:5000/api` |
| `frontend/.env.production` | Production build (`npm run build:ca`) | `VITE_API_URL=https://demo8.way2webhost.com/api` |

---

## 🧪 4. Local Development

### Commerce Website

```bash
cd commerce-website
npm run dev
# Opens at http://localhost:5176/
# Uses .env → already points to https://demo8.way2webhost.com/api
```

### Company Admin (CA)

```bash
cd frontend
npm run dev
# Opens at http://localhost:5173/
# Uses .env → points to http://localhost:5000/api (local backend)
# To use live API, temporarily change .env to https://demo8.way2webhost.com/api
```

---

## ⚠️ Important Rules

- **Never run `npm run build` for CA** — always `npm run build:ca`, otherwise base path `/ca/` won't be set and routing will break on the server.
- **Never delete `web.config`** from `deploy/demo6/` — it handles IIS URL rewriting for SPA routing.
- **Never overwrite `deploy/demo6/ca/`** when deploying only the commerce website (use the robocopy `/XD` flag as shown above).
- **Always verify `VITE_API_URL`** in `.env.production` before building — wrong API URL = blank pages on production.

---

## 📋 Quick Checklist Before Every Publish

- [ ] Code changes committed / saved
- [ ] `.env.production` has correct API URL
- [ ] `npm run build` / `npm run build:ca` completed with no errors
- [ ] Robocopy command used correct `/XD` and `/XF` exclusions
- [ ] Uploaded to correct folder on server
- [ ] Tested live URL after upload


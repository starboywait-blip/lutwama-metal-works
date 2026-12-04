# Lutwama Metal Works – E-Commerce Website & Workshop Portal

A modern, full-stack e-commerce and workshop management web application built for **Lutwama Metal Works** (Uganda).

## 🚀 Quick Start

### Option 1: Double-Click Launcher (Recommended for Windows)
Simply double-click **`start.bat`** in this folder. It will:
1. Start both the Express API and Vite React server concurrently.
2. Automatically open your browser to `http://localhost:5173`.

### Option 2: Command Line (cmd.exe or PowerShell)
If running from Windows Terminal or Command Prompt:
```cmd
npm.cmd run dev
```

> **Note for PowerShell users:** If PowerShell displays `npm.ps1 cannot be loaded because running scripts is disabled on this system`, use `npm.cmd run dev` or run:
> ```powershell
> Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
> npm run dev
> ```

---

## 🌐 URLs & Access

| Service | URL | Notes |
|---|---|---|
| **Storefront** | `http://localhost:5173` | Browsing products, cart, quotes, WhatsApp inquiries |
| **Admin Panel** | `http://localhost:5173/admin` | Inventory, order management, quotes, messages |
| **Backend API** | `http://localhost:5000` | REST API endpoints and file uploads |
| **Database** | `server/database/lutwama.db` | SQLite database |

### Admin Login
The admin is a private address with no public button: open `/admin` on your site
(e.g. `http://localhost:5173/admin` locally, `https://yoursite.com/admin` online).
There is **no default password**. The first time the server starts with an empty database it
creates the admin account and prints a **one-time random password in the terminal** (or uses
`ADMIN_USERNAME` / `ADMIN_PASSWORD` from your environment if set - see `.env.example`).
Save it, log in, and change it. To reset a forgotten password, run on the server:

```cmd
npm run set-password
```

If you copy an older `lutwama.db` into `server/database/`, its plain-text passwords are
upgraded to secure hashes on first start, and the old public default (`lutwama2026`) is
disabled and replaced with a one-time random password.

---

## 🛠️ Tech Stack & Architecture

- **Frontend:** React 18, Vite 8, Tailwind CSS, Lucide Icons
- **Backend:** Node.js (>=22.13.0 <25; Node 24 recommended), Express, Built-in `node:sqlite` (zero C++ compile dependencies)
- **Database:** SQLite (`server/database/lutwama.db`) with WAL mode enabled
- **Storage:** Local media uploads under `public/uploads`
- **Proxy:** Vite dev server automatically proxies `/api` and `/uploads` requests to port 5000

## Security notes
- Every admin API route requires a signed login token (8-hour expiry).
- Order totals are always calculated on the server from the product table.
- Uploads are admin-only, images/videos only (no SVG), content-checked, and served as inert files.
- Set `CORS_ORIGINS` to your real domain(s) and `TRUST_PROXY=1` behind a proxy in production. Use HTTPS.
- Never commit or share `server/database/` or `public/uploads/` - they hold customer data and secrets.

## Production (single server)
`npm run build` then `npm start` serves the website and the API together on one port
(`PORT`, default 5000). On a host with a persistent disk, set `DATA_DIR` to the disk's
mount path so the database and uploads survive restarts and redeploys.

## Alerts and visitors
- **Alerts:** set `RESEND_API_KEY` + `NOTIFY_EMAIL_TO` (email) and/or `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`
  and you are notified of every new order, quote and message. Nothing is sent until these are set.
- **Visitors:** the admin has a Visitors tab (daily visitors, phone vs computer, where people came from).
  It uses no cookies and stores no IP addresses.


## Stage 2 operational verification
See [Stage 2 release checklist](docs/STAGE2-OPERATIONS.md). The original UI and CSS are retained.
Use `npm run build`, `npm test`, then set `PUBLIC_SITE_URL` to the actual HTTPS origin and start the built app with `npm start`.
Run `npm run check:site` against port 5000 for read-only health, media and crawlability checks.
Alerts are now durable reference-only messages; administrators retrieve details inside the protected dashboard.

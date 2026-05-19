# Bakery Dashboard — Complete Setup & Run Guide

> Full-stack bakery management POC built with Next.js 15, Prisma, MySQL, and NextAuth v5.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Install Node.js](#2-install-nodejs)
3. [Install MySQL](#3-install-mysql)
4. [Create the Database](#4-create-the-database)
5. [Clone / Open the Project](#5-clone--open-the-project)
6. [Install Dependencies](#6-install-dependencies)
7. [Configure Environment Variables](#7-configure-environment-variables)
8. [Set Up the Database Schema](#8-set-up-the-database-schema)
9. [Seed Demo Data](#9-seed-demo-data)
10. [Run the App](#10-run-the-app)
11. [Login Credentials](#11-login-credentials)
12. [Troubleshooting Login Issues](#12-troubleshooting-login-issues)
13. [Available Scripts](#13-available-scripts)
14. [Project Structure](#14-project-structure)

---

## 1. Prerequisites

Before starting, make sure you have the following installed:

| Tool    | Minimum Version | Check command     |
| ------- | --------------- | ----------------- |
| Node.js | 20+             | `node --version`  |
| npm     | 10+             | `npm --version`   |
| MySQL   | 8.0+            | `mysql --version` |

---

## 2. Install Node.js

If Node.js is not installed:

1. Go to https://nodejs.org
2. Download the **LTS** version (20.x or higher)
3. Run the installer — accept all defaults
4. Open a **new** terminal and verify:

```bash
node --version
# Should print: v20.x.x or higher

npm --version
# Should print: 10.x.x or higher
```

---

## 3. Install MySQL

If MySQL is not installed, pick the option for your platform:

**Option A — MySQL Workbench (recommended, includes server + GUI)**

1. Go to https://dev.mysql.com/downloads/workbench/
2. Download and run the installer for your OS
3. During setup, make sure **MySQL Server** is included alongside Workbench
4. Set a password for the `root` user — **write this down**
5. Keep the default port: `3306`

**Option B — macOS (Homebrew)**

```bash
brew install mysql
brew services start mysql
mysql_secure_installation
```

**Option C — Windows (MySQL Installer)**

1. Go to https://dev.mysql.com/downloads/installer/
2. Download the **MySQL Installer** (web or full)
3. Choose **Developer Default** setup type
4. Follow the wizard — set a root password and keep port `3306`

Verify after installation:

```bash
mysql --version
# Should print: mysql  Ver 8.x.x ...
```

---

## 4. Create the Database

**Option A — MySQL Workbench GUI**

1. Open MySQL Workbench and connect to your local server
2. Open a new **Query** tab
3. Run the following SQL:

```sql
CREATE DATABASE bakery_dashboard;
CREATE USER 'bakery_user'@'localhost' IDENTIFIED BY 'bakery_pass';
GRANT ALL PRIVILEGES ON bakery_dashboard.* TO 'bakery_user'@'localhost';
FLUSH PRIVILEGES;
```

**Option B — MySQL CLI**

```bash
mysql -u root -p
```

Enter your root password when prompted, then run:

```sql
CREATE DATABASE bakery_dashboard;
CREATE USER 'bakery_user'@'localhost' IDENTIFIED BY 'bakery_pass';
GRANT ALL PRIVILEGES ON bakery_dashboard.* TO 'bakery_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

> You can use any database name, username, and password you prefer — just use those same values in the next step.

---

## 5. Clone / Open the Project

If you are using this project folder directly, navigate to it in your terminal:

```bash
cd "C:\Users\INY5339\OneDrive - The Kroger Co\Documents\POC\bakery-dashboard"
```

Verify you are in the right folder:

```bash
ls
# Should show: package.json, prisma/, src/, etc.
```

---

## 6. Install Dependencies

```bash
npm install
```

This installs all packages including Next.js, Prisma, NextAuth, and shadcn/ui. It may take 1–2 minutes on first run.

---

## 7. Configure Environment Variables

The app needs a `.env.local` file in the project root with your database and auth settings.

### Step 7a — Check if .env.local already exists

```bash
ls -la | grep env
```

### Step 7b — If .env.local does NOT exist, create it

Copy the example file:

```bash
cp .env.example .env.local
```

### Step 7c — Edit .env.local

Open `.env.local` in any text editor (Notepad, VS Code, etc.) and fill in these values:

```env
# ──────────────────────────────────────────────────
# DATABASE
# ──────────────────────────────────────────────────
# Replace the values below with what you set in Step 4
DATABASE_URL="mysql://bakery_user:bakery_pass@localhost:3306/bakery_dashboard"

# ──────────────────────────────────────────────────
# AUTH (NextAuth v5)
# ──────────────────────────────────────────────────
# A long random secret string — used to sign JWT tokens
# Generate one by running in your terminal:
#   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
AUTH_SECRET="paste-your-generated-secret-here"

# The base URL of the app (do not add a trailing slash)
AUTH_URL="http://localhost:3000"

# ──────────────────────────────────────────────────
# OPTIONAL — leave blank if not needed
# ──────────────────────────────────────────────────
# RESEND_API_KEY=""
# GOOGLE_MAPS_API_KEY=""
```

### Step 7d — Generate AUTH_SECRET

Run this command in your terminal to generate a secure secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste it as the value of `AUTH_SECRET` in `.env.local`.

**Important:** The app will NOT start without `AUTH_SECRET` and `DATABASE_URL`.

---

## 8. Set Up the Database Schema

Push the Prisma schema to your database (creates all tables):

```bash
npm run db:push
```

Expected output:

```
Environment variables loaded from .env.local
Prisma schema loaded from prisma/schema.prisma
Datasource "db": MySQL database "bakery_dashboard" at "localhost:3306"

Your database is now in sync with your Prisma schema.
```

If you see a connection error, go to [Troubleshooting](#12-troubleshooting-login-issues).

---

## 9. Seed Demo Data

Populate the database with demo users, products, orders, and more:

```bash
npm run db:seed
```

Expected output:

```
Seeding users...
Seeding business settings...
Seeding delivery zones...
Seeding suppliers...
Seeding customers...
Seeding ingredients...
Seeding recipes...
Seeding products...
Seeding orders, deliveries, invoices, payments...
Seeding expenses...

Seed complete!
```

**This step creates the admin account you will use to log in.**

---

## 10. Run the App

```bash
npm run dev
```

Expected output:

```
  ▲ Next.js 15.x.x (Turbopack)
  - Local:        http://localhost:3000
  - Ready in xxxms
```

Open your browser and go to:

```
http://localhost:3000
```

The app will automatically redirect you to the login page.

---

## 11. Login Credentials

After seeding (Step 9), use these accounts to log in:

| Role  | Email                   | Password    | Access                                               |
| ----- | ----------------------- | ----------- | ---------------------------------------------------- |
| Admin | `admin@sweetlayers.com` | `Admin123!` | Full access to all modules                           |
| Staff | `jane@sweetlayers.com`  | `Staff123!` | Limited — no analytics, expenses, or user management |
| Staff | `tom@sweetlayers.com`   | `Staff123!` | Limited — no analytics, expenses, or user management |

> **Security note:** Change all passwords immediately if deploying to a real environment.

---

## 12. Troubleshooting Login Issues

### Problem: Login page shows but login fails / nothing happens

**Cause 1 — AUTH_SECRET is missing or incorrect**

- Open `.env.local` and make sure `AUTH_SECRET` is set to a long random string (at least 32 characters)
- Regenerate it: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- Restart the dev server after changing `.env.local`

**Cause 2 — AUTH_URL is wrong**

- Make sure `.env.local` has exactly: `AUTH_URL="http://localhost:3000"`
- No trailing slash, no extra spaces

**Cause 3 — Database was not seeded**

- If you skipped Step 9, there are no users in the database
- Run: `npm run db:seed`

**Cause 4 — Wrong email or password**

- Email must be lowercase exactly as shown: `admin@sweetlayers.com`
- Password is case-sensitive: `Admin123!`

---

### Problem: "Can't reach database server" error

**Check MySQL is running:**

- **macOS:** `brew services list | grep mysql` — status should be `started`; start with `brew services start mysql`
- **Windows:** Open Start Menu → search **Services** → find `MySQL80` (or similar) → right-click → **Start**
- **MySQL Workbench:** Check the connection status indicator in the home screen

**Check your DATABASE_URL:**

- Make sure the username, password, and database name in `.env.local` match what you created in Step 4
- Format: `mysql://USERNAME:PASSWORD@localhost:3306/DATABASE_NAME`

**Test the connection manually:**

```bash
mysql -u bakery_user -p bakery_dashboard -h 127.0.0.1
```

If it connects, your DATABASE_URL is correct.

---

### Problem: "Error: @prisma/client did not initialize yet"

Run:

```bash
npm run db:generate
```

Then restart the dev server.

---

### Problem: Tables don't exist / schema errors

Re-push the schema:

```bash
npm run db:push
```

Then re-seed:

```bash
npm run db:seed
```

---

### Problem: Port 3000 is already in use

Either stop the other process, or run on a different port:

```bash
npm run dev -- -p 3001
```

Then open `http://localhost:3001` and update `AUTH_URL` in `.env.local` to match.

---

### Full Reset (start over)

If something is badly broken, reset everything:

```bash
npm run db:reset
```

This drops all tables, re-runs migrations, and re-seeds the database. Login credentials will be reset to defaults.

---

## 13. Available Scripts

| Command               | Description                                          |
| --------------------- | ---------------------------------------------------- |
| `npm run dev`         | Start development server (with Turbopack hot reload) |
| `npm run build`       | Build for production                                 |
| `npm run start`       | Start production server (run build first)            |
| `npm run lint`        | Run ESLint checks                                    |
| `npm run format`      | Format all files with Prettier                       |
| `npm run db:generate` | Regenerate Prisma client after schema changes        |
| `npm run db:push`     | Push schema to database (no migration file created)  |
| `npm run db:migrate`  | Create a tracked migration and apply it              |
| `npm run db:studio`   | Open Prisma Studio GUI at http://localhost:5555      |
| `npm run db:seed`     | Seed the database with demo data                     |
| `npm run db:reset`    | Reset database and re-seed (destructive)             |

---

## 14. Project Structure

```
bakery-dashboard/
├── prisma/
│   ├── schema.prisma          # Database schema (all models)
│   └── seed.ts                # Demo data seed script
├── src/
│   ├── app/
│   │   ├── (auth)/            # Public pages: /login, /forgot-password
│   │   ├── (dashboard)/       # Protected app pages
│   │   │   ├── overview/      # Dashboard home
│   │   │   ├── inventory/     # Ingredient inventory
│   │   │   ├── recipes/       # Recipe costing
│   │   │   ├── products/      # Product catalog
│   │   │   ├── customers/     # Customer management
│   │   │   ├── orders/        # Orders lifecycle
│   │   │   ├── deliveries/    # Delivery scheduling
│   │   │   ├── invoices/      # Invoices & quotations
│   │   │   ├── analytics/     # Reports & analytics (Admin only)
│   │   │   └── settings/      # Business settings
│   │   ├── (print)/           # Clean print layout for PDFs
│   │   └── api/               # API routes (PDF generation, auth)
│   ├── features/              # Domain modules
│   │   └── {module}/
│   │       ├── actions/       # Server actions (mutations)
│   │       ├── queries/       # Server queries (reads)
│   │       ├── components/    # Module-specific UI components
│   │       └── schemas/       # Zod validation schemas
│   ├── components/
│   │   ├── ui/                # shadcn/ui primitives
│   │   ├── layout/            # Sidebar, Header, ThemeToggle
│   │   └── shared/            # PageHeader, EmptyState, ConfirmDialog
│   ├── server/
│   │   ├── db.ts              # Prisma client singleton
│   │   └── repositories/      # All database access functions
│   └── lib/
│       ├── auth/              # requireAuth, requireAdmin helpers
│       ├── permissions/       # Role-based access control (RBAC)
│       ├── utils/             # Currency, date, error utilities
│       └── constants/         # Nav config, status labels
├── auth.ts                    # NextAuth v5 configuration
├── middleware.ts              # Route protection (runs on every request)
├── .env.local                 # Your local environment variables (not in git)
├── .env.example               # Template for .env.local
└── package.json
```

---

## App Modules Quick Reference

| URL               | Module               | Admin | Staff   |
| ----------------- | -------------------- | ----- | ------- |
| `/overview`       | Dashboard home       | ✅    | ✅      |
| `/inventory`      | Ingredient inventory | ✅    | ✅      |
| `/recipes`        | Recipe costing       | ✅    | ✅      |
| `/products`       | Product catalog      | ✅    | ✅      |
| `/customers`      | Customer management  | ✅    | ✅      |
| `/orders`         | Orders management    | ✅    | ✅      |
| `/deliveries`     | Delivery scheduling  | ✅    | ✅      |
| `/invoices`       | Invoices & PDFs      | ✅    | ✅      |
| `/analytics`      | Reports & analytics  | ✅    | ❌      |
| `/settings`       | Business settings    | ✅    | limited |
| `/settings/users` | User management      | ✅    | ❌      |

---

_Bakery Dashboard POC — Sweet Layers Bakery demo data_

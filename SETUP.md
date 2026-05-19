# Bakery Dashboard — Setup Guide

## Prerequisites

- Node.js 20+
- MySQL 8.0+ (local or remote — MySQL Workbench recommended)
- npm / pnpm / yarn

---

## Step 1 — Install dependencies

```bash
npm install
```

---

## Step 2 — Environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable              | Required | Description                                                                                                  |
| --------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`        | ✅       | MySQL connection string — `mysql://user:pass@localhost:3306/dbname`                                          |
| `AUTH_SECRET`         | ✅       | 32+ char random secret. Generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `AUTH_URL`            | ✅       | App base URL (`http://localhost:3000` for dev)                                                               |
| `RESEND_API_KEY`      | Optional | For email invoice sending                                                                                    |
| `GOOGLE_MAPS_API_KEY` | Optional | For distance-based delivery pricing                                                                          |

---

## Step 3 — Prisma setup

```bash
# Copy schema.prisma (from database design) into prisma/schema.prisma
# then run:

# Generate Prisma client
npm run db:generate

# Push schema to database (dev — no migration history needed initially)
npm run db:push

# OR create a tracked migration
npm run db:migrate
# When prompted, name the migration: "initial_schema"

# Seed the database with admin user and default data
npm run db:seed
```

**Default seed credentials:**
| Role | Email | Password |
|---|---|---|
| Admin | `admin@sweetlayers.com` | `Admin123!` |
| Staff | `jane@sweetlayers.com` | `Staff123!` |
| Staff | `tom@sweetlayers.com` | `Staff123!` |

> Change all passwords immediately after first login in production.

---

## Step 4 — Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

The app redirects to `/login` automatically. Sign in with the admin credentials above.

---

## Step 5 — Open Prisma Studio (optional)

```bash
npm run db:studio
```

Opens a browser-based GUI at `http://localhost:5555` to inspect/edit the database.

---

## Project scripts

| Script                | Description                                   |
| --------------------- | --------------------------------------------- |
| `npm run dev`         | Start dev server with Turbopack               |
| `npm run build`       | Production build                              |
| `npm run start`       | Start production server                       |
| `npm run lint`        | ESLint check                                  |
| `npm run format`      | Prettier format all files                     |
| `npm run db:generate` | Regenerate Prisma client after schema changes |
| `npm run db:push`     | Push schema changes to DB (no migration file) |
| `npm run db:migrate`  | Create and apply a tracked migration          |
| `npm run db:studio`   | Open Prisma Studio GUI                        |
| `npm run db:seed`     | Seed the database                             |
| `npm run db:reset`    | Reset DB and re-run all migrations + seed     |

---

## Folder structure (quick reference)

```
src/
├── app/               # Next.js routes (pages, layouts, API routes)
│   ├── (auth)/        # Login, forgot-password
│   └── (dashboard)/   # Protected app pages
├── features/          # Domain modules (inventory, orders, invoices…)
│   └── {module}/
│       ├── actions/   # Server actions ("use server")
│       ├── queries/   # Read-only server functions
│       ├── components/# Feature-specific UI
│       └── schemas/   # Zod validation schemas
├── components/        # Shared UI
│   ├── ui/            # shadcn/ui primitives
│   ├── layout/        # Sidebar, Header, ThemeToggle
│   └── shared/        # PageHeader, EmptyState, ConfirmDialog
├── server/            # Server-only code
│   ├── db.ts          # Prisma client singleton
│   └── repositories/  # All database access functions
├── lib/               # Pure utilities
│   ├── auth/          # requireAuth, requireAdmin
│   ├── permissions/   # can(), PERMISSIONS matrix
│   ├── utils/         # currency, dates, errors
│   └── constants/     # nav config, order status labels
└── types/             # Global TypeScript types (ActionResult, etc.)
```

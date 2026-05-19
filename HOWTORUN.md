# How to Run — Bakery Dashboard

> Quick start after cloning from GitHub.

---

## What you need installed first

| Tool    | Version | Download                                   |
| ------- | ------- | ------------------------------------------ |
| Node.js | 20+     | https://nodejs.org                         |
| MySQL   | 8.0+    | https://dev.mysql.com/downloads/workbench/ |

---

## Step 1 — Clone the repo

```bash
git clone <repo-url>
cd bakery-dashboard
```

---

## Step 2 — Install dependencies

```bash
npm install
```

---

## Step 3 — Create the MySQL database

Open **MySQL Workbench** (or any MySQL client) and run:

```sql
CREATE DATABASE bakery_dashboard;
CREATE USER 'bakery_user'@'localhost' IDENTIFIED BY 'bakery_pass';
GRANT ALL PRIVILEGES ON bakery_dashboard.* TO 'bakery_user'@'localhost';
FLUSH PRIVILEGES;
```

> You can use any name/password — just match them in Step 4.

---

## Step 4 — Create `.env.local`

Create a file named `.env.local` in the project root and paste the block below, filling in the marked values:

```env
DATABASE_URL="mysql://bakery_user:bakery_pass@localhost:3306/bakery_dashboard"
AUTH_SECRET="paste-generated-value-here"
AUTH_URL="http://localhost:3000"
RESEND_API_KEY=""
GOOGLE_MAPS_API_KEY=""
SENTRY_DSN=""
```

Generate `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste it as the value of `AUTH_SECRET`.

---

## Step 5 — Push schema + seed data

```bash
npm run db:push    # creates all tables
npm run db:seed    # loads demo data
```

---

## Step 6 — Start the app

```bash
npm run dev
```

Open **http://localhost:3000**

---

## Login credentials

| Role  | Email                   | Password    |
| ----- | ----------------------- | ----------- |
| Admin | `admin@sweetlayers.com` | `Admin123!` |
| Staff | `jane@sweetlayers.com`  | `Staff123!` |
| Staff | `tom@sweetlayers.com`   | `Staff123!` |

---

## Useful commands

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Start dev server                   |
| `npm run build`     | Production build                   |
| `npm run db:studio` | Browse DB at http://localhost:5555 |
| `npm run db:seed`   | Re-seed demo data                  |
| `npm run db:reset`  | Wipe DB and re-seed                |

---

## Troubleshooting

**"Can't reach database"** — Make sure MySQL is running and `DATABASE_URL` matches your credentials.

**Login fails** — Check `AUTH_SECRET` is set and run `npm run db:seed` if you skipped it.

**`@prisma/client` error** — Run `npm run db:generate`, then restart dev server.

**Port in use** — Run `npm run dev -- -p 3001` and update `AUTH_URL` in `.env.local`.

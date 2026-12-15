# TSCO B2G — Corporate Gift Box Configurator & Management Platform

Enterprise B2G corporate gift customization platform built for **TSCO**, combining an interactive RTL Persian gift-box configurator for corporate visitors with a full RBAC + ABAC management portal for Owners, System Administrators, and B2B Partners.

---

## 1. Executive Summary & Business Capabilities

### Public Customer Experience (`/`, `/gift`)
- **Corporate Entry Landing (`/`):** Branded entry point introducing the corporate gift service and routing visitors into the configurator.
- **Interactive Gift Configurator (`/gift`):**
  - **Box Size & Tier Selection:** Three box sizes with enforced item capacities (**S = 2**, **M = 3**, **L = 5**) and four quality tiers (**NORMAL**, **A**, **B**, **C**) with server-computed tier pricing.
  - **Live 2D Animated Box Preview:** Real-time open box (`box-body` / `box-lid`), flying product animation on selection, dynamic product arrangement, live total pricing calculation, and smooth lid-closing confirmation animation.
  - **Catalog & Validation:** Category filtering across active products, single-select enforcement per product, React Hook Form + Zod validation (`contactName`, `companyName`, `jobTitle`, `phone`, catalog/price request checkbox).
  - **Order Confirmation & Tracking:** Generates unique tracking codes (`TSCO-...`), captures immutable price/name snapshots, emits notifications to relevant roles/users, and shows a circular countdown timer before returning to `/`.

### Admin & B2B Portal (`/login`, `/admin/*`)
- **Executive Dashboard (`/admin`):** Live Persian date/time, quick request search (`tracking_code`, requester name, company), notification dropdown, KPI cards (`total`, `awaitingConfirmation`, `confirmed`, `delivered`), status distribution pie chart, latest requests feed, and compact management table.
- **Gift Requests Management (`/admin/requests`):**
  - Role- and scope-filtered table (`ALL`, `COMPANY`, `ASSIGNED`, `OWN`), query & dropdown filters (`status`, `box`), inline quick status switcher, full request details modal (products, timeline history, status update), edit dialog, and delete confirmation.
  - **Website-Themed Excel Export (`GET /api/admin/requests/export`):** Generates multi-sheet RTL `.xlsx` workbooks (`درخواست‌های هدیه` + `ریز اقلام سفارش‌ها`) styled with the exact TSCO light theme palette, KPI summary cards, status badge fills, and per-attribute masking.
- **Catalog & Pricing Management (`/admin/catalog`):** Full CRUD for products (with pagination and URL-based images), categories, box sizes, and grade prices (`NORMAL`, `A`, `B`, `C`), gated cleanly between `catalog:manage` and `prices:manage`.
- **User & Access Administration (`/admin/users`, `/admin/roles`, `/admin/settings`):**
  - User creation/editing with per-user attribute permissions (`user_attribute_permissions`) and `access_scope`.
  - Dynamic role creation and 13-permission bundle editor (`owner` / `roles:manage`).
  - System-wide configuration (`app_settings`) and default role-attribute matrix (`settings:manage`).
- **Security & Audit Trail (`/admin/security`):** Full activity log (`audit_logs`) recording actor ID, username, full name, role, action, resource, IP address, user-agent, severity (`INFO`, `WARNING`, `CRITICAL`), and JSON details.

---

## 2. System Architecture & Technology Stack

```mermaid
flowchart LR
    Visitor["Corporate Visitor (/ and /gift)"] --> NextApp["Next.js 16 App (Standalone / Node 22)"]
    AdminUser["Admin / Owner / B2B (/login and /admin)"] --> NextApp
    NextApp --> Auth["Auth + RBAC/ABAC Guard (jose JWT + bcryptjs)"]
    Auth --> API["Route Handlers (/api/*)"]
    API --> Excel["ExcelJS Exporter (.xlsx)"]
    API --> Audit["Audit & Notification Engine"]
    API --> Prisma["Prisma ORM 7 + MariaDB Adapter"]
    Audit --> Prisma
    Prisma --> MySQL["MySQL 8.4 (utf8mb4)"]
```

| Layer | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| Framework | Next.js (App Router, Turbopack, `standalone`) | `16.5.1` | SSR pages, API routes, production server |
| UI Runtime | React / React DOM | `19.3.1` | Component rendering & hooks |
| Language | TypeScript | `^5` | Strict static type checking |
| Styling & UI | Tailwind CSS + shadcn/UI (`@base-ui/react`, `lucide-react`) | `4.3.3` / `4.24.1` | RTL corporate theme (`YekanBakh`), accessible primitives |
| Forms & State | React Hook Form + Zod + Zustand + SWR | `7.93.0` / `4.6.7` / `5.1.0` / `2.5.1` | Form validation, configurator & animation state, data fetching |
| ORM & Driver | Prisma + `@prisma/client` + `@prisma/adapter-mariadb` | `7.10.1` | Typed DB queries, migrations, pooled MariaDB driver |
| Database | MySQL (`mysql:8.4`) | `8.4` | Persistent relational storage (`utf8mb4_unicode_ci`) |
| Auth & Crypto | `jose` + `bcryptjs` | `6.3.1` / `3.0.3` | HS256 JWT sessions (`tsco_session`) & password hashing |
| Reporting | `exceljs` | `4.4.0` | Multi-sheet styled RTL Excel workbooks |
| Package / Container | `pnpm` + Node.js (`node:22-alpine`) | `12.28.0` / `22` | Multi-stage Docker build & runtime |

---

## 3. Security, Authentication & RBAC + ABAC Governance

### Authentication & Session Controls
- **Password Verification:** Stored with `bcryptjs` (cost factor `12`). Failed lookups still run `verifyPassword` against `DUMMY_PASSWORD_HASH` to mitigate username timing enumeration.
- **Session Cookie (`tsco_session`):** Signed HS256 JWT (`issuer: "tscob2g"`, `audience: "tscob2g-app"`, `8h` expiration) verified on every protected page and API handler via `getAuthenticatedActor()` against live user/role/permission rows in MySQL (`is_active` checked on every request).
  - Flags: `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `secure` controlled by `COOKIE_SECURE` (defaults to `true` when `NODE_ENV=production`).
- **Brute-Force Protection:** Rate-limited in `src/lib/auth/rate-limit.ts` per `client_ip:username` pair, emitting `429 Retry-After` and logging `AUTH_LOGIN_RATE_LIMITED` at `CRITICAL` severity.

### Role-Based Access Control (RBAC) Matrix
Permissions are stored dynamically in MySQL (`roles`, `permissions`, `role_permissions`) and evaluated via `hasPermission()`:

| Permission Code | `owner` | `admin` | `b2b` | Description |
| :--- | :---: | :---: | :---: | :--- |
| `dashboard:view` | Yes | Yes | Yes | Access `/admin` dashboard |
| `gift_requests:read` | Yes | Yes | Yes | View scoped gift requests |
| `gift_requests:read_all` | Yes | Yes | Yes | Read requests across all companies |
| `gift_requests:update` | Yes | Yes | Yes | Edit allowed request fields & change status |
| `gift_requests:delete` | Yes | Yes | Yes | Delete gift requests |
| `notifications:read` | Yes | Yes | Yes | View & mark notifications read |
| `search:use` | Yes | Yes | Yes | Search tracking codes, requesters, companies |
| `catalog:manage` | Yes | Yes | Yes | Full CRUD for products, categories & boxes |
| `prices:manage` | Yes | Yes | Yes | Update product details/prices & box grade pricing |
| `security:view` | Yes | Yes | No | View `/admin/security` audit logs |
| `users:manage` | Yes | Yes | No | Create/edit/delete users & per-user ABAC overrides |
| `roles:manage` | Yes | No | No | Create/edit/delete roles & permission bundles |
| `settings:manage` | Yes | No | No | Update global app settings & default role attributes |

### Attribute-Based Access Control (ABAC) & Auditability
- **Row Scoping (`users.access_scope`):** `ALL`, `COMPANY` (company requests + assigned), `ASSIGNED`, or `OWN`.
- **Field-Level Read/Edit Masking:** `role_attribute_permissions` defines defaults per role; `user_attribute_permissions` overrides per user across 9 `gift_requests` attributes (`status`, `contact_name`, `contact_job_title`, `contact_phone`, `company_name_snapshot`, `box_size_id`, `customer_notes`, `visitor_requests`, `assigned_to_user_id`). Restricted fields are masked on read and rejected with `403` on `PATCH`.
- **Privilege Guardrails:** Only `owner` can edit or assign the `owner` role or delete roles; users cannot deactivate or delete their own active account; user deletion safely detaches `gift_requests.confirmed_by_user_id`, `gift_requests.assigned_to_user_id`, and `audit_logs.actor_user_id` via `ON DELETE SET NULL` inside a transaction.

### Production Hardening Notes for CTO Review
1. **TLS & Cookie Flag:** Always run behind HTTPS/TLS in production with `COOKIE_SECURE="true"` and a unique `>= 32` character random `JWT_SECRET`.
2. **Multi-Instance Rate Limiting:** `src/lib/auth/rate-limit.ts` uses in-process memory; if horizontally scaling behind a load balancer, front `/api/auth/login` with WAF/Nginx rate limits or swap the store to Redis.
3. **Database Secrets & Snapshots:** Never commit `.env`, `.env.docker`, or `prisma/seed-snapshot.json` (which contains real bcrypt hashes and customer records) to public version control.
4. **Admin Route Middleware:** Page/API guards enforce authentication server-side inside layouts, pages, and route handlers (`getAuthenticatedActor()`), rather than edge middleware, so session revocation (`is_active = false` or role changes) takes effect immediately from DB state.

---

## 4. Database Schema & Data Portability

Schema managed by **Prisma 7** (`prisma/schema.prisma`) across **17 tables** and **7 migrations** (`prisma/migrations/*`):

- **Catalog & Pricing:** `box_sizes`, `box_grades`, `product_categories`, `products`
- **Orders & History:** `companies`, `gift_requests`, `gift_request_items`, `request_history`
- **Identity & RBAC/ABAC:** `roles`, `permissions`, `role_permissions`, `role_attribute_permissions`, `users`, `user_attribute_permissions`
- **Operations & Observability:** `app_settings`, `notifications`, `audit_logs`

### Full-Database Seed Portability
`prisma/seed.mjs` supports two modes automatically:
1. **Snapshot Restore Mode (when `prisma/seed-snapshot.json` exists):** Restores all 17 tables in strict foreign-key order (preserving IDs, bcrypt hashes, catalog prices/images, requests, notifications, and audit logs).
2. **Default Seed Mode (fallback via `prisma/seed-data.mjs`):** Seeds default box sizes/grades, 9 categories, 37 products, 3 roles (`owner`, `admin`, `b2b`), 13 permissions, default ABAC rules, and baseline accounts (`habibetoon`, `admin`, `b2buser`).

> **Important:** Change all default seeded passwords immediately in production environments.

To capture the live database state into `prisma/seed-snapshot.json` before migrating to another DB or building Docker:
```powershell
pnpm db:export-seed
```

---

## 5. API Reference

### Public & Health Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Readiness/liveness probe (`SELECT 1` DB check; returns `200` or `503`) |
| `GET` | `/api/boxes` | List box sizes (`S`, `M`, `L`) with grade pricing |
| `GET` | `/api/products` | List active products and active categories with active product counts |
| `POST` | `/api/configurations` | Create gift request (computes prices server-side, generates tracking code, logs audit & notifications) |
| `GET, PATCH` | `/api/configurations/[id]` | Retrieve or update an existing configuration submission |

### Authentication Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Validate credentials, enforce rate limit & `dashboard:view`, set `tsco_session` cookie |
| `POST` | `/api/auth/logout` | Clear `tsco_session` cookie and record `AUTH_LOGOUT` audit entry |

### Authenticated Admin / B2B Endpoints
| Method | Endpoint | Required Access |
| :--- | :--- | :--- |
| `GET` | `/api/admin/search` | `search:use` + gift-request read access (row-scoped) |
| `GET, PATCH` | `/api/admin/notifications` | `notifications:read` |
| `GET, PATCH, DELETE` | `/api/admin/requests/[id]` | Gift-request read / `gift_requests:update` (+ ABAC attributes) / `gift_requests:delete` |
| `GET` | `/api/admin/requests/export` | Gift-request read access (all roles with read access; row & attribute scoped `.xlsx`) |
| `GET, POST` | `/api/admin/products` | `catalog:manage` or `prices:manage` (`GET`), `catalog:manage` (`POST`) |
| `PATCH, DELETE` | `/api/admin/products/[id]` | `catalog:manage` or `prices:manage` (`PATCH`), `catalog:manage` (`DELETE`) |
| `GET, POST` | `/api/admin/categories` | `catalog:manage` or `prices:manage` (`GET`), `catalog:manage` (`POST`) |
| `PATCH, DELETE` | `/api/admin/categories/[id]` | `catalog:manage` |
| `GET, POST` | `/api/admin/boxes` | `catalog:manage` or `prices:manage` (`GET`), `catalog:manage` (`POST`) |
| `PATCH, DELETE` | `/api/admin/boxes/[id]` | `catalog:manage` or `prices:manage` (`PATCH`), `catalog:manage` (`DELETE`) |
| `GET, POST` | `/api/admin/users` | `users:manage` |
| `PATCH, DELETE` | `/api/admin/users/[id]` | `users:manage` (`owner` protection enforced) |
| `GET, POST` | `/api/admin/roles` | `roles:manage` |
| `PATCH, DELETE` | `/api/admin/roles/[id]` | `roles:manage` |
| `GET` | `/api/admin/security` | `security:view` |
| `GET, PATCH` | `/api/admin/settings` | `settings:manage` |

---

## 6. Repository Structure

```text
├── docker/
│   └── mysql/                  # Optional custom pre-seeded MySQL 8.4 image build context
├── prisma/
│   ├── migrations/             # 7 versioned MySQL schema migrations
│   ├── schema.prisma           # 17-table relational schema
│   ├── seed.mjs                # Snapshot-aware & idempotent DB seeder
│   ├── seed-data.mjs           # Default baseline catalog, roles & settings seed
│   ├── seed-snapshot-schema.mjs# Ordered table definitions & MariaDB pool helper
│   └── export-seed.mjs         # Live DB -> prisma/seed-snapshot.json exporter
├── public/                     # Static assets & box SVG overlays
├── src/
│   ├── app/                    # App Router pages (/, /gift, /login, /admin/*) & API routes
│   ├── assets/                 # YekanBakh local font & 2D box PNG layers (box-body, box-lid)
│   ├── components/             # shadcn/UI primitives, configurator UI, admin & auth components
│   ├── features/               # Domain types, Zod schemas, pricing math, Zustand stores, constants
│   └── lib/                    # Prisma lazy singleton, auth/JWT/RBAC-ABAC, audit logger, Excel builder
├── .dockerignore
├── .env.docker.example         # Docker Compose environment variable template
├── Dockerfile                  # 4-stage build: base -> deps -> migrator -> builder -> runner
├── docker-compose.yml          # Full stack orchestration: db (MySQL 8.4) + db-init + app
├── next.config.ts              # standalone output, serverExternalPackages: ["exceljs"], images config
└── prisma.config.ts            # Prisma CLI configuration
```

---

## 7. Environment Configuration, Local Setup & Docker Deployment

### Environment Variables
| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | MySQL URI (`mysql://USER:PASS@HOST:PORT/DB?allowPublicKeyRetrieval=true`) — required by Prisma CLI; runtime fallback if `DATABASE_HOST` is omitted |
| `DATABASE_HOST` / `PORT` / `USER` / `PASSWORD` / `NAME` | Recommended | Discrete MariaDB adapter pool parameters used by `src/lib/prisma.ts` and `prisma/seed.mjs` |
| `JWT_SECRET` | Yes | Secret key (`>= 32` characters) for signing `tsco_session` HS256 JWTs |
| `COOKIE_SECURE` | Runtime | `"true"` behind HTTPS/TLS reverse proxy; `"false"` for local HTTP testing |
| `SEED_ONLY_IF_EMPTY` | Docker Init | `"true"` skips seeding if `users` already has rows; `"false"` forces idempotent upsert |
| `APP_PORT` / `DB_PORT` | Compose | Host ports exposed by Docker Compose (defaults: `3000` app, `3307` MySQL) |
| `MYSQL_ROOT_PASSWORD` | Compose | Root password for the containerized MySQL 8.4 service |

### Local Development
```powershell
pnpm install
Copy-Item .env.docker.example .env   # Configure local MySQL credentials & JWT_SECRET
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
pnpm dev
```

### Docker Compose Deployment (Recommended Full Stack)
```powershell
# 1. Refresh full DB snapshot (optional, if migrating existing local DB data)
pnpm db:export-seed

# 2. Configure environment variables (never commit .env.docker)
Copy-Item .env.docker.example .env.docker

# 3. Build and start MySQL 8.4 + auto-migrate/seed + Next.js standalone app
docker compose --env-file .env.docker up -d --build
```
Verify readiness:
- `GET http://localhost:3000/api/health` → `{"status":"ok","db":"connected"}`
- `docker compose logs db-init` → confirms all 7 migrations and seed applied cleanly.

### Standalone Image Build & Custom MySQL Image
```powershell
# Build Next.js image only
docker build -t tscob2g-app:latest .

# Optional: build custom pre-seeded MySQL image from SQL dump
mysqldump --default-character-set=utf8mb4 --no-tablespaces --single-transaction --routines --triggers `
  -h 127.0.0.1 -u YOUR_USER -p tscob2g_singlepage --result-file=docker/mysql/init/01-init.sql
docker build -t tscob2g-mysql:latest ./docker/mysql
```

### Available Package Scripts
| Command | Action |
| :--- | :--- |
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Build production `.next/standalone` bundle |
| `pnpm start` | Start Next.js server (`next start`; standalone uses `node server.js`) |
| `pnpm lint` | Run ESLint across repository |
| `pnpm db:generate` | Generate Prisma Client into `generated/prisma` |
| `pnpm db:migrate` | Create/apply development migration (`prisma migrate dev`) |
| `pnpm db:migrate:deploy` | Apply pending migrations safely in staging/production |
| `pnpm db:migrate:status` | Check database migration sync status |
| `pnpm db:seed` | Run `prisma/seed.mjs` (snapshot or default seed) |
| `pnpm db:export-seed` | Export all 17 live MySQL tables to `prisma/seed-snapshot.json` |
| `pnpm db:studio` | Open Prisma Studio UI |

---

## 8. CTO / Board Readiness Checklist

- [ ] **Domain & Hosting:** Production URL assigned, TLS certificate active, `COOKIE_SECURE="true"` set
- [ ] **Secrets Hygiene:** `.env.docker` created with unique `>= 32` char `JWT_SECRET` and rotated DB passwords
- [ ] **Credential Rotation:** Default seeded passwords rotated for `habibetoon`, `admin`, and B2B accounts
- [ ] **Catalog Sign-Off:** Final product SKU list, descriptions, S3 image URLs, and box grade (`NORMAL/A/B/C`) prices verified
- [ ] **Access Matrix Approved:** `owner` (13), `admin` (11), and `b2b` (9) permissions + field-level ABAC rules signed off
- [ ] **Audit & Export Tested:** `/admin/security` logging and `/api/admin/requests/export` Excel download verified by stakeholders
- [ ] **Backup & Disaster Recovery:** Automated MySQL volume backup schedule (`mysqldump` / snapshot) + retention policy defined
- [ ] **Monitoring & Rate Limit:** Health check (`/api/health`) wired to uptime alerts and reverse-proxy rate limiting enabled on `/api/auth/login`

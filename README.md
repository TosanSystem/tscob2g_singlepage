<div align="center">

# TSCO B2G — Corporate Gift Configurator & Management Platform

**Interactive RTL Persian Gift Box Configurator & Enterprise RBAC/ABAC Operations Portal**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.10.1-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![MySQL](https://img.shields.io/badge/MySQL-8.4-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Multi--Stage_Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](./Dockerfile)

[Overview](#executive-overview) •
[Product Tour](#visual-product-tour) •
[Architecture](#system-architecture--tech-stack) •
[Security & Governance](#security-authentication--rbac--abac-governance) •
[Database](#database-architecture--snapshot-portability) •
[API Reference](#api-reference) •
[Deployment](#local-setup--docker-deployment)

<br />

<img src="./docs/screenshots/04-admin-dashboard.png" alt="TSCO B2G Executive Dashboard" width="100%" />

</div>

---

## Executive Overview

**TSCO B2G** is a production-ready, full-stack web platform engineered for **TSCO** to streamline corporate (B2G/B2B) gift customization, real-time pricing, order intake, and internal fulfillment operations.

| Pillar | Experience & Capabilities |
| :--- | :--- |
| **Customer Gift Experience** (`/`, `/gift`) | Branded RTL landing page leading into an interactive 3-step configurator: box size selection (**S = 2**, **M = 3**, **L = 5** items), optional tier upgrades (**NORMAL**, **A**, **B**, **C**), live flying-product 2D open-box preview (`box-body` / `box-lid`), server-priced totals, visitor form validation, and countdown tracking confirmation. |
| **Executive & B2B Portal** (`/login`, `/admin`) | Protected operational hub featuring KPI summary counters, status distribution donut charts, real-time global search (`tracking_code`, requester, company), notifications center, and scoped views tailored to each user's role and company. |
| **Order Lifecycle & Branded Excel** (`/admin/requests`) | Full request table with search & dropdown filters (`status`, `box`), inline quick status transitions, details/edit/delete workflows, and a **website-themed multi-sheet `.xlsx` Excel export** respecting active filters and field-level permissions. |
| **Catalog & Pricing Engine** (`/admin/catalog`) | Tabbed CRUD workspace for **products** (paginated table, URL-based images, inline pricing), **categories**, and **box sizes & grade prices**, separated cleanly between catalog managers (`catalog:manage`) and price editors (`prices:manage`). |
| **Governance & Security** (`/admin/users`, `/roles`, `/security`, `/settings`) | Fine-grained **RBAC + ABAC** permission matrix across 13 system permissions, row scoping (`ALL`, `COMPANY`, `ASSIGNED`, `OWN`), per-user field read/edit overrides, and immutable security audit logs (`audit_logs`). |

---

## Visual Product Tour

### 1. Customer Experience — Corporate Entry & Interactive 2D Configurator

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Corporate Landing Entry (<code>/</code>)</strong><br />
      Clean RTL Persian hero introducing TSCO's customizable corporate gifts and guiding visitors directly into the builder.
      <br /><br />
      <img src="./docs/screenshots/01-landing.png" alt="TSCO Landing Page" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Live 2D Gift Box Configurator (<code>/gift</code>)</strong><br />
      Animated product placement inside the open 2D box, box capacity guardrails (<code>S=2</code>, <code>M=3</code>, <code>L=5</code>), grade selection (<code>A</code>, <code>B</code>, <code>C</code>), and live total pricing.
      <br /><br />
      <img src="./docs/screenshots/02-configurator.png" alt="Live 2D Gift Configurator" width="100%" />
    </td>
  </tr>
</table>

### 2. Operations — Requests Lifecycle, Branded Excel Export & Catalog Management

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Gift Requests & Excel Export (<code>/admin/requests</code>)</strong><br />
      Filterable table with inline status switching, details modal, and one-click RTL website-themed <code>.xlsx</code> workbook export for all authorized roles.
      <br /><br />
      <img src="./docs/screenshots/05-admin-requests.png" alt="Gift Requests Table and Excel Export" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Catalog, Categories & Grade Pricing (<code>/admin/catalog</code>)</strong><br />
      Paginated catalog administration supporting product CRUD, inline price updates, category management, and box tier pricing.
      <br /><br />
      <img src="./docs/screenshots/06-admin-catalog.png" alt="Catalog and Pricing Manager" width="100%" />
    </td>
  </tr>
</table>

### 3. Authentication & Security Governance

<table>
  <tr>
    <td width="38%" valign="top">
      <strong>Portal Authentication (<code>/login</code>)</strong><br />
      Rate-limited login validated with Zod &amp; React Hook Form, backed by bcryptjs and HS256 JWT <code>HttpOnly</code> sessions.
      <br /><br />
      <img src="./docs/screenshots/03-login.png" alt="TSCO Admin and B2B Login" width="100%" />
    </td>
    <td width="62%" valign="top">
      <strong>Security & Activity Audit Trail (<code>/admin/security</code>)</strong><br />
      Real-time security KPIs, severity/resource filters, CSV export, and detailed logs capturing actor identity, action, IP address, user-agent, and timestamps.
      <br /><br />
      <img src="./docs/screenshots/07-admin-security.png" alt="Security Audit Logs" width="100%" />
    </td>
  </tr>
</table>

---

## System Architecture & Tech Stack

```mermaid
flowchart LR
    Visitor["Corporate Visitor (/ and /gift)"] --> NextApp["Next.js 16 App (Standalone / Node 22)"]
    AdminUser["Owner / Admin / B2B (/login and /admin/*)"] --> NextApp
    NextApp --> Guard["Auth + RBAC/ABAC Guard (jose JWT + bcryptjs)"]
    Guard --> Routes["App Router API Handlers (/api/*)"]
    Routes --> Excel["ExcelJS Exporter (.xlsx)"]
    Routes --> Audit["Audit Logger & Notifications"]
    Routes --> Prisma["Prisma ORM 7 + MariaDB Adapter"]
    Audit --> Prisma
    Prisma --> MySQL["MySQL 8.4 (utf8mb4_unicode_ci)"]
```

| Layer | Technology | Version | Role in Platform |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router, Turbopack, `standalone`) | `16.5.1` | SSR pages, API routes, container-ready `server.js` |
| **UI Runtime** | React & React DOM | `19.3.1` | Server & interactive client components |
| **Language** | TypeScript | `^5` | End-to-end static type safety |
| **Styling & Primitives** | Tailwind CSS + shadcn/UI (`@base-ui/react`, `lucide-react`) | `4.3.3` / `4.24.1` | Custom OKLCH corporate crimson theme (`YekanBakh`), RTL layout |
| **Validation & State** | React Hook Form + Zod + Zustand + SWR | `7.93.0` / `4.6.7` / `5.1.0` / `2.5.1` | Schema-driven forms, configurator/animation state, data fetching |
| **ORM & Driver** | Prisma + `@prisma/client` + `@prisma/adapter-mariadb` | `7.10.1` | Typed relational queries, migrations, pooled MariaDB driver |
| **Database** | MySQL (`mysql:8.4`) | `8.4` | Persistent storage (`utf8mb4_unicode_ci`) |
| **Security** | `jose` + `bcryptjs` | `6.3.1` / `3.0.3` | HS256 JWT (`tsco_session`) & cost-12 password hashing |
| **Reporting** | `exceljs` | `4.4.0` | Styled multi-sheet RTL `.xlsx` export workbooks |
| **Runtime & Packaging** | Node.js (`node:22-alpine`) + `pnpm` | `22` / `12.28.0` | Multi-stage Docker runtime & lockfile-enforced builds |

---

## Security, Authentication & RBAC + ABAC Governance

### Authentication & Session Architecture
- **Password Security:** Passwords are hashed with `bcryptjs` (cost factor `12`). Non-existent user checks run against `DUMMY_PASSWORD_HASH` so login timing does not leak valid usernames.
- **Live-Verified JWT Sessions (`tsco_session`):** Signed HS256 JWT (`issuer: "tscob2g"`, `audience: "tscob2g-app"`, `8h` TTL) stored in an `httpOnly`, `sameSite: "lax"` cookie (`secure` toggled via `COOKIE_SECURE`).
- **Immediate Revocation:** Protected pages and API routes authenticate through `getAuthenticatedActor()` against live MySQL rows (`is_active`, `roles`, `role_permissions`, `user_attribute_permissions`), ensuring user deactivation or role updates take effect immediately without waiting for token expiration.
- **Brute-Force Rate Limiting:** `src/lib/auth/rate-limit.ts` throttles repeated failed attempts per `client_ip:username`, returning `429 Retry-After` and recording a `CRITICAL` security audit event (`AUTH_LOGIN_RATE_LIMITED`).

### Role-Based Access Control (RBAC) Matrix

| Permission Code | `owner` | `admin` | `b2b` | Scope & Capability |
| :--- | :---: | :---: | :---: | :--- |
| `dashboard:view` | ✅ | ✅ | ✅ | Access `/admin` analytics dashboard |
| `gift_requests:read` | ✅ | ✅ | ✅ | Read gift requests within assigned ABAC scope |
| `gift_requests:read_all` | ✅ | ✅ | ✅ | Read requests across all organizations |
| `gift_requests:update` | ✅ | ✅ | ✅ | Edit permitted request fields & transition request statuses |
| `gift_requests:delete` | ✅ | ✅ | ✅ | Delete gift request records |
| `notifications:read` | ✅ | ✅ | ✅ | Read & acknowledge in-app notifications |
| `search:use` | ✅ | ✅ | ✅ | Search tracking codes, requesters & company names |
| `catalog:manage` | ✅ | ✅ | ✅ | Create, update & delete products, categories & boxes |
| `prices:manage` | ✅ | ✅ | ✅ | Update product details/prices & box tier pricing |
| `security:view` | ✅ | ✅ | — | Access `/admin/security` audit logs & CSV export |
| `users:manage` | ✅ | ✅ | — | Create, edit & delete users and per-user ABAC overrides |
| `roles:manage` | ✅ | — | — | Create, edit & delete custom roles and permission sets |
| `settings:manage` | ✅ | — | — | Configure global application settings & default role attributes |

### Attribute-Based Access Control (ABAC) & Auditability
- **Row-Level Scoping (`users.access_scope`):** Enforces `ALL`, `COMPANY` (company + assigned requests), `ASSIGNED`, or `OWN` visibility across dashboard queries, search results, request tables, and Excel exports.
- **Field-Level Read/Edit Masking:** `role_attribute_permissions` defines defaults per role and `user_attribute_permissions` overrides them per user across 9 `gift_requests` fields (`status`, `contact_name`, `contact_job_title`, `contact_phone`, `company_name_snapshot`, `box_size_id`, `customer_notes`, `visitor_requests`, `assigned_to_user_id`). Restricted fields display as `محدودشده` on read and return `403` on mutation.
- **Safety Guardrails:** Only `owner` accounts may assign or modify an `owner` user or delete roles; self-deactivation and self-deletion are blocked; user deletion executes inside a transaction that detaches nullable FKs (`confirmed_by_user_id`, `assigned_to_user_id`, `actor_user_id`) so historical orders and audit logs remain intact.

> [!IMPORTANT]
> **Production Deployment Hardening:**
> - Always terminate TLS/HTTPS in front of the container and set `COOKIE_SECURE="true"` with a cryptographically random `JWT_SECRET` (`>= 32` characters).
> - Rotate all default seeded passwords before production launch.
> - If deploying multiple app replicas behind a load balancer, pair `/api/auth/login` with reverse-proxy/WAF rate limiting or back `src/lib/auth/rate-limit.ts` with Redis.

> [!CAUTION]
> **Secret & Data Hygiene:** Never commit `.env`, `.env.docker`, SQL dumps, or `prisma/seed-snapshot.json` (which contains real user bcrypt hashes and customer contact records) to public repositories.

---

## Database Architecture & Snapshot Portability

Managed via **Prisma 7** ([schema.prisma](file:///c:/Users/h.behdarvandi/Desktop/Projects/tscob2g/prisma/schema.prisma)) across **17 relational tables** and **7 versioned migrations** (`prisma/migrations/*`):

- **Catalog & Pricing:** `box_sizes`, `box_grades`, `product_categories`, `products`
- **Orders & Tracking:** `companies`, `gift_requests`, `gift_request_items`, `request_history`
- **Identity & Governance:** `roles`, `permissions`, `role_permissions`, `role_attribute_permissions`, `users`, `user_attribute_permissions`
- **Operations & Observability:** `app_settings`, `notifications`, `audit_logs`

### Full-Database Snapshot Portability
[seed.mjs](file:///c:/Users/h.behdarvandi/Desktop/Projects/tscob2g/prisma/seed.mjs) supports automatic two-mode seeding:
1. **Snapshot Mode (`prisma/seed-snapshot.json` present):** Idempotently restores **all 17 tables** in strict foreign-key order (exact IDs, bcrypt hashes, live catalog prices/images, requests, notifications, and audit logs).
2. **Baseline Fallback Mode (`prisma/seed-data.mjs`):** Populates initial boxes, 9 categories, 37 products, 3 system roles, 13 permissions, default ABAC rules, and baseline accounts.

To capture your current database into a portable seed snapshot before migrating servers or rebuilding Docker:
```powershell
pnpm db:export-seed
```

---

## API Reference

<details>
<summary><strong>Public & Health Endpoints</strong> (5 routes)</summary>

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Readiness & DB connectivity check (`SELECT 1` → `200` or `503`) |
| `GET` | `/api/boxes` | List box sizes (`S`, `M`, `L`) with tier pricing |
| `GET` | `/api/products` | List active products and active categories with active item counts |
| `POST` | `/api/configurations` | Submit configured gift box (server-computed pricing, tracking code, audit & notifications) |
| `GET, PATCH` | `/api/configurations/[id]` | Retrieve or update an existing configuration submission |

</details>

<details>
<summary><strong>Authentication Endpoints</strong> (2 routes)</summary>

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Validate credentials, enforce rate limiting & `dashboard:view`, set `tsco_session` cookie |
| `POST` | `/api/auth/logout` | Clear session cookie and record `AUTH_LOGOUT` audit event |

</details>

<details>
<summary><strong>Admin & B2B Portal Endpoints</strong> (15 routes)</summary>

| Method | Endpoint | Required Access |
| :--- | :--- | :--- |
| `GET` | `/api/admin/search` | `search:use` + gift-request read scope |
| `GET, PATCH` | `/api/admin/notifications` | `notifications:read` |
| `GET, PATCH, DELETE` | `/api/admin/requests/[id]` | Scoped request read / `gift_requests:update` (+ ABAC) / `gift_requests:delete` |
| `GET` | `/api/admin/requests/export` | Gift-request read access (all authorized roles; scoped themed `.xlsx` download) |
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

</details>

---

## Local Setup & Docker Deployment

### Environment Variables

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | MySQL URI (`mysql://USER:PASS@HOST:PORT/DB?allowPublicKeyRetrieval=true`) for Prisma CLI & fallback runtime config |
| `DATABASE_HOST` / `PORT` / `USER` / `PASSWORD` / `NAME` | Recommended | Discrete MariaDB pool settings consumed by `src/lib/prisma.ts` and `prisma/seed.mjs` |
| `JWT_SECRET` | Yes | Random key (`>= 32` chars) for HS256 session signing |
| `COOKIE_SECURE` | Runtime | `"true"` behind HTTPS/TLS proxy; `"false"` for local HTTP |
| `SEED_ONLY_IF_EMPTY` | Docker Init | `"true"` skips seeding if `users` has rows; `"false"` forces idempotent upsert |
| `APP_PORT` / `DB_PORT` | Compose | Published host ports (defaults: `3000` app, `3307` MySQL) |
| `MYSQL_ROOT_PASSWORD` | Compose | Root password for the containerized `mysql:8.4` service |

### 1. Local Development
```powershell
pnpm install
Copy-Item .env.docker.example .env   # Configure local MySQL & JWT_SECRET
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed
pnpm dev
```

### 2. Full Stack with Docker Compose (Recommended)
[docker-compose.yml](file:///c:/Users/h.behdarvandi/Desktop/Projects/tscob2g/docker-compose.yml) orchestrates **MySQL 8.4 (`db`)**, automatic migrations & snapshot seeding (**`db-init`**), and the **Next.js standalone server (`app`)**:

```powershell
# Optional: refresh full DB snapshot before building
pnpm db:export-seed

# Create Docker environment configuration (edit passwords & JWT_SECRET)
Copy-Item .env.docker.example .env.docker

# Build and launch all containers
docker compose --env-file .env.docker up -d --build
```

Verify health & migrations:
```powershell
docker compose ps
docker compose logs db-init
# Health check: http://localhost:3000/api/health -> {"status":"ok","db":"connected"}
```

### 3. Standalone App Image or Custom Pre-Seeded MySQL Image
```powershell
# Build Next.js image only (4-stage Dockerfile -> minimal node:22-alpine runner)
docker build -t tscob2g-app:latest .

# Optional: package live database into a custom MySQL 8.4 image
mysqldump --default-character-set=utf8mb4 --no-tablespaces --single-transaction --routines --triggers `
  -h 127.0.0.1 -u YOUR_DB_USER -p tscob2g_singlepage --result-file=docker/mysql/init/01-init.sql
docker build -t tscob2g-mysql:latest ./docker/mysql
```

---

## Repository Structure & Package Scripts

```text
├── docker/mysql/               # Optional custom MySQL 8.4 image template & init SQL directory
├── docs/screenshots/           # Captured UI screenshots used in README documentation
├── prisma/
│   ├── migrations/             # 7 versioned MySQL schema migrations
│   ├── schema.prisma           # 17-model Prisma schema
│   ├── seed.mjs                # Snapshot-aware & idempotent DB seeder
│   ├── seed-data.mjs           # Default catalog, roles & settings seed data
│   ├── seed-snapshot-schema.mjs# Topological table order & MariaDB pool helper
│   └── export-seed.mjs         # Live DB -> prisma/seed-snapshot.json exporter
├── public/                     # Static assets & box SVG overlays
├── src/
│   ├── app/                    # App Router pages (/, /gift, /login, /admin/*) & API routes
│   ├── assets/                 # YekanBakh local font & 2D box PNG layers (box-body, box-lid)
│   ├── components/             # shadcn/UI primitives, configurator, admin & auth components
│   ├── features/               # Domain types, Zod schemas, pricing logic, Zustand stores
│   └── lib/                    # Lazy Prisma singleton, auth/JWT/RBAC-ABAC, audit logger, ExcelJS builder
├── .env.docker.example         # Docker Compose environment template
├── Dockerfile                  # Multi-stage build (base -> deps -> migrator -> builder -> runner)
├── docker-compose.yml          # Full stack orchestration (db + db-init + app)
├── next.config.ts              # standalone output, serverExternalPackages: ["exceljs"]
└── prisma.config.ts            # Prisma 7 CLI configuration
```

| Script | Description |
| :--- | :--- |
| `pnpm dev` | Start Next.js development server |
| `pnpm build` | Build production `.next/standalone` bundle |
| `pnpm start` | Start Next.js server (`next start`; standalone runtime executes `node server.js`) |
| `pnpm lint` | Run ESLint across workspace |
| `pnpm db:generate` | Generate Prisma Client to `generated/prisma` |
| `pnpm db:migrate` | Create/apply development migration (`prisma migrate dev`) |
| `pnpm db:migrate:deploy` | Apply pending migrations safely in staging/production |
| `pnpm db:migrate:status` | Verify database migration status |
| `pnpm db:seed` | Run `prisma/seed.mjs` (snapshot or baseline default) |
| `pnpm db:export-seed` | Export all 17 live MySQL tables to `prisma/seed-snapshot.json` |
| `pnpm db:studio` | Open Prisma Studio GUI |

---

## Executive & Production Go-Live Checklist

- [ ] **TLS & Environment:** HTTPS enabled behind reverse proxy, `COOKIE_SECURE="true"`, unique 32+ char `JWT_SECRET` set in `.env.docker`
- [ ] **Credential Rotation:** Default seeded passwords rotated for `habibetoon`, `admin`, and B2B accounts
- [ ] **Catalog Verification:** Product SKUs, descriptions, S3 image URLs, and box grade pricing (`NORMAL`, `A`, `B`, `C`) signed off
- [ ] **Access Governance:** `owner` / `admin` / `b2b` permissions, ABAC scopes (`ALL` vs `COMPANY`), and `/admin/security` audit trail reviewed
- [ ] **Observability & Backups:** `/api/health` wired to uptime alerts, `/api/auth/login` rate-limited at proxy/WAF, and scheduled `mysql_data` backups active

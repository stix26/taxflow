# 💰 TaxFlow

> **Full-stack US tax preparation SaaS** — S Corps, C Corps, Partnerships, LLCs, and Sole Proprietorships.

TaxFlow is a modern, full-featured tax preparation platform that helps businesses and tax professionals manage business entities, compute tax returns (Forms 1120-S, 1120, 1065), generate Schedule K-1s, track depreciation and payroll, and handle multi-state apportionment — all from a single interface.

<p align="center">
  <img src="client/public/taxflow-demo.gif" alt="TaxFlow Demo" width="800">
</p>

---

## ✨ Features

| Area | Capabilities |
|------|-------------|
| 🏢 **Entity Management** | Create & manage S Corps, C Corps, Partnerships, LLCs, Sole Props with EIN, fiscal year, state info |
| 👥 **Shareholders** | Track ownership percentages, stock basis, and debt basis per entity |
| 📄 **Tax Returns** | Compute Forms **1120-S**, **1120**, **1065** with progressive corporate tax rates |
| 📋 **Schedule K-1** | Generate K-1s per shareholder with ordinary income, interest, dividends, and more |
| 📉 **Depreciation** | Support for Straight-Line, Declining Balance, MACRS, and Section 179 methods |
| 💼 **Payroll** | Record employee wages and compute employer taxes (Social Security, Medicare, FUTA) |
| 📊 **Trial Balance** | Upload CSV trial balances to power tax computations |
| 🗺️ **Multi-State** | State apportionment engine with sales, property, and payroll factors |
| 🔄 **Carryovers** | Net operating loss (NOL) tracking and carryforward management |
| 💳 **Tax Calculator** | Personal tax calculator with federal brackets, deductions, credits, and refund estimates |
| 💰 **Financial Planning** | Savings goals, budgeting suggestions, retirement planning |
| 🤖 **AI Assistant** | Built-in Q&A assistant for tax guidance and platform help |
| 🔐 **Authentication** | JWT-based auth with refresh tokens, session management, and 2FA (TOTP) |
| 👥 **Organizations** | Multi-tenant orgs with team roles (owner, admin, member, viewer) |
| 🔑 **API Keys** | Programmatic access with scoped API keys |
| 📡 **Webhooks** | Event-driven webhooks for integrations |
| 📤 **Export** | CSV/PDF export of tax data, full GDPR data export/delete |
| 📱 **Mobile** | Android APK via Capacitor |
| 📋 **Audit Logging** | Full audit trail for security and compliance |
| 📊 **Admin Dashboard** | System-wide stats, user management, audit log viewer |

## 🧱 Stack

| Layer | Tech |
|-------|------|
| 🎨 **Frontend** | React 18 · TypeScript · Vite · Tailwind CSS · Radix UI · Recharts · Framer Motion · TanStack Query |
| ⚙️ **Backend** | Node.js · Express · TypeScript · SQLite (dev) / PostgreSQL (prod) · Redis (BullMQ queue) |
| 🧮 **Tax Engine** | Dart (Shelf framework) — 1120-S, 1120, 1065, K-1s, depreciation, payroll, multi-state apportionment, basis tracking, NOL carryovers |
| 🗄️ **Database** | SQLite (development) · PostgreSQL 16 (production) |
| 📱 **Mobile** | Android APK via Capacitor |
| 🐳 **Infrastructure** | Docker Compose (PostgreSQL + Redis + App) · Render deployment ready |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** and **npm**
- **Dart SDK 3.12+** (for the tax engine)
- **Docker** (optional, for PostgreSQL/Redis)

### Local Development

```bash
# 1. Clone and install dependencies
git clone <repo-url>
cd taxflow

# 2. Server setup
cd server
npm install
cp ../.env.example .env    # Edit JWT_SECRET and other configs
npm run dev                # Starts on http://localhost:3001

# 3. Frontend setup (in another terminal)
cd client
npm install
npm run dev                # Starts on http://localhost:5173

# 4. Tax Engine setup (optional — needed for entity/return features)
cd tax-engine
dart pub get
dart run bin/server.dart   # Starts on http://localhost:8080
```

The frontend proxies `/api` to port 3001 and `/engine` to port 8080 in development mode.

### Docker (Full Stack)

```bash
docker compose up -d
# API → http://localhost:3001
# Frontend (built) → served by Express in production mode
```

---

## 🏗️ Project Structure

```
taxflow/
├── client/                  # React frontend (Vite)
│   ├── src/
│   │   ├── components/     # Shared UI components (Navbar, Sidebar, AI Assistant, etc.)
│   │   ├── pages/          # Route pages (Dashboard, Entities, Planning, Settings, etc.)
│   │   ├── context/        # Auth context
│   │   ├── store/          # Zustand stores (dashboard widget ordering)
│   │   └── utils/          # API client, PDF export utilities
│   └── android/            # Capacitor Android project
│
├── server/                  # Node.js/Express backend
│   ├── src/
│   │   ├── config/         # Server configuration, Redis client
│   │   ├── middleware/     # Auth, RBAC, audit logging
│   │   ├── models/         # Database layer, migrations (SQLite/PostgreSQL)
│   │   ├── routes/         # API route handlers
│   │   ├── queue/          # BullMQ background job processor
│   │   └── utils/          # Logger, tax bracket data
│   └── uploads/            # Document file storage
│
├── tax-engine/              # Dart tax computation engine
│   └── lib/
│       ├── api/            # HTTP server & route handlers
│       ├── database/       # PostgreSQL connection & migrations
│       ├── engine/         # Core tax logic
│       │   ├── returns/    # Form 1120-S, 1120, 1065, K-1 generator
│       │   ├── entities/   # Entity type logic (S Corp, C Corp, Partnership, Sole Prop)
│       │   ├── depreciation/ # MACRS tables & depreciation engine
│       │   ├── payroll/    # Payroll tax computation
│       │   ├── basis/      # Shareholder basis tracking
│       │   ├── carryover/  # NOL carryforward engine
│       │   ├── state/      # Multi-state apportionment
│       │   ├── qbi/        # Qualified Business Income (199A)
│       │   └── coa/        # Chart of accounts mapping
│       └── models/         # Dart data models
│
├── terraform/               # Infrastructure as code (Terraform)
├── docker-compose.yml       # Full stack Docker setup
├── render.yaml              # Render deployment config
└── .env.example             # Environment variable template
```

---

## 🔌 API Overview

### Authentication
| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/register` | Create account |
| `POST /api/auth/login` | Login with JWT + refresh token |
| `POST /api/auth/refresh` | Refresh access token |
| `POST /api/auth/logout` | Revoke refresh token |
| `GET /api/auth/me` | Get current user & organizations |

### Tax & Documents
| Endpoint | Description |
|----------|-------------|
| `GET/POST /api/tax/profile` | Manage tax profile |
| `POST /api/tax/calculate` | Compute personal tax with brackets & credits |
| `GET /api/tax/history` | Past calculation history |
| `GET/POST/DELETE /api/tax/documents` | Upload/list/download/delete documents |

### Entity Engine (proxied to Dart engine)
| Endpoint | Description |
|----------|-------------|
| `GET/POST/PUT/DELETE /engine/entities` | CRUD business entities |
| `POST /engine/entities/:id/compute` | Compute tax return |
| `GET /engine/entities/:id/returns` | List returns |
| `GET/POST /engine/entities/:id/shareholders` | Manage shareholders |
| `POST /engine/entities/:id/returns/:rid/k1s` | Generate K-1s |
| `GET/POST /engine/entities/:id/depreciation` | Depreciation assets & computation |
| `GET/POST /engine/entities/:id/payroll` | Payroll records |

### Admin & Management
| Endpoint | Description |
|----------|-------------|
| `GET /api/admin/stats` | System stats |
| `GET /api/admin/users` | User list (paginated) |
| `GET /api/admin/audit-log` | Audit events |
| `GET/POST/PUT/DELETE /api/orgs` | Organization CRUD & team management |
| `POST /api/ai/ask` | AI assistant Q&A |
| `GET/POST/DELETE /api/api-keys` | API key management |
| `GET/POST/PUT/DELETE /api/webhooks` | Webhook configuration |
| `POST /api/2fa/setup` | TOTP 2FA setup |
| `GET /api/export/user-data` | GDPR data export |

---

## 🌐 Deploy

### Render (Free Tier)

See [`render.yaml`](render.yaml) for the full deployment configuration — Express API + Dart engine + PostgreSQL on Render's free tier.

### Docker

```bash
# Build and run all services
docker compose up -d --build
```

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret key for signing JWT access tokens |
| `ENCRYPTION_KEY` | Key for sensitive data encryption |
| `DB_PROVIDER` | `sqlite` (dev) or `postgres` (prod) |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string (optional, enables queue) |
| `ENGINE_URL` | Dart engine base URL (default: `http://localhost:8080`) |

---

## 📄 License

MIT — see [LICENSE](LICENSE).

---

## 🧰 Built With

- [React](https://react.dev/) + [Vite](https://vitejs.dev/) — Frontend framework
- [Tailwind CSS](https://tailwindcss.com/) — Styling
- [Radix UI](https://radix-ui.com/) — Accessible UI primitives
- [Express](https://expressjs.com/) — Backend API framework
- [Dart](https://dart.dev/) + [Shelf](https://pub.dev/packages/shelf) — Tax computation engine
- [SQLite](https://sqlite.org/) / [PostgreSQL](https://www.postgresql.org/) — Database
- [Redis](https://redis.io/) + [BullMQ](https://bullmq.io/) — Background job queue
- [Capacitor](https://capacitorjs.com/) — Mobile Android wrapper
- [Terraform](https://www.terraform.io/) — Infrastructure provisioning

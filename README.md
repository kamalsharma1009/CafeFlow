# CafeFlow

Multi-tenant Cafe and Restaurant Management SaaS backend for the Indian market, built with **Node.js (ES Modules)**, **Express.js**, **Neon PostgreSQL**, **Prisma ORM**, and **Zod**.

## Prerequisites

- **Node.js** `v22+` (`node -v`)
- **npm** `v10+`
- A **Neon PostgreSQL** project (no local PostgreSQL server required)

## Neon Database Setup

1. Create **one** Neon project named `cafeflow`.
2. Use the **`development`** branch for local development with Yash.
3. Reserve **`production`** for live deployments only (never run `prisma migrate dev` against production).
4. Copy both connection strings from the Neon dashboard:
   - **Pooled connection string** (`-pooler` host) → `DATABASE_URL`
   - **Direct connection string** (non-pooler host) → `DIRECT_URL`

## Local Setup

```bash
cd server
npm install
cp .env.example .env
```

Edit `server/.env` and set:
- `DATABASE_URL` (Neon pooled URL)
- `DIRECT_URL` (Neon direct URL)
- `JWT_ACCESS_SECRET` (at least 32 random characters; e.g. `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`)
- `ALLOWED_ORIGINS` (comma-separated frontend URLs, e.g. `http://localhost:3000,http://localhost:5173`)

## Prisma & Migration Commands

```bash
cd server
npm run prisma:generate
npm run prisma:migrate:dev -- --name init_core_tenancy
```

## Running the Server

```bash
cd server
npm run dev      # Development with --watch
npm start        # Production start
```

Health check: `GET http://localhost:5000/api/v1/health`

## Running Tests

### Backend
```bash
cd server
npm test
```

See [TESTING.md](TESTING.md) for backend test details.

---

## Frontend Setup (`client/`)

The Phase 1 React + Vite frontend lives in `client/` and connects to the backend at `http://localhost:5000/api/v1`.

### Setup & Local Development

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

Frontend runs at `http://localhost:5173` (configured to match backend `ALLOWED_ORIGINS` for credentialed `HttpOnly` cookie refresh).

### Frontend Scripts

```bash
cd client
npm run lint      # ESLint check
npm test          # Vitest + React Testing Library unit/integration tests
npm run test:e2e  # Playwright end-to-end tests (mocked API routes)
npm run build     # Production Vite bundle
```

Additional documentation:
- [docs/FRONTEND_ARCHITECTURE.md](docs/FRONTEND_ARCHITECTURE.md)
- [docs/API_INTEGRATION.md](docs/API_INTEGRATION.md)
- [PROJECT_STATUS.md](PROJECT_STATUS.md)

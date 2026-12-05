# CafeFlow — Project Status

**Current Phase:** Phases 1–10 Backend Complete — **Code Complete, Awaiting Neon Dev Credentials for Live Migration**

## Completed in Phase 1
- [x] JavaScript ES Modules (`"type": "module"`) backend initialized in `server/`
- [x] Express.js app with `helmet`, `cors` (credentials + explicit `ALLOWED_ORIGINS`), `cookie-parser`, rate limiting, and global error handling
- [x] Zod environment & request validation (`src/config/env.js`, `src/middleware/validate.js`)
- [x] Neon-ready Prisma v6 schema (`cafes`, `branches`, `users`, `refresh_tokens`)
- [x] Atomic cafe registration, login, concurrency-safe refresh-token rotation + reuse detection, deterministic logout, `logout-all`, and `/auth/me`
- [x] Cafe profile APIs & Branch management APIs

## Completed in Phase 2
- [x] Normalized Prisma models for `categories`, `products`, `product_variants`, and `addons` with `Decimal(10, 2)` pricing, `FoodType` enum (`VEG | NON_VEG | EGG | VEGAN`), and composite `(id, cafeId)` foreign keys
- [x] Categories CRUD (`GET/POST/PATCH/DELETE /api/v1/categories`) with duplicate-name and non-empty-category delete guards
- [x] Products CRUD (`GET/POST/PATCH/DELETE /api/v1/products`) with atomic inline variant creation, pagination/search/filters, and soft-deactivation
- [x] Variants sub-routes (`POST/PATCH/DELETE /api/v1/products/:productId/variants`) with single-default enforcement
- [x] Add-ons CRUD (`GET/POST/PATCH/DELETE /api/v1/addons`) supporting both cafe-wide and product-specific add-ons
- [x] Unified POS/Menu endpoint (`GET /api/v1/menu`)
- [x] 25 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phase 3
- [x] Normalized Prisma models for `orders`, `order_items`, `order_status_history`, `payments`, and `refunds` with `Decimal(10, 2)` financials and composite `(id, cafeId)` foreign keys
- [x] Central Order Engine (`POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/:orderId`, `PATCH /api/v1/orders/:orderId/status`) with server-side DB pricing, historical item snapshots, idempotency, and state-machine transition validation
- [x] Payments & Refunds (`POST /api/v1/payments`, `POST /api/v1/payments/refunds`) supporting split payments, overpayment protection, and partial/full refunds
- [x] Razorpay & Cashfree provider adapters (`src/providers/payments/`) with raw-body HMAC-SHA256 webhook verification (`POST /api/v1/payments/webhooks/:provider`)
- [x] 34 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phase 4
- [x] Normalized Prisma models for `dining_tables` and `qr_codes`, plus `tableId` / `qrCodeId` on `orders` with composite foreign keys
- [x] Dining Tables CRUD & status management (`/api/v1/tables`)
- [x] Secure 256-bit unguessable QR tokens supporting `TABLE` and `GENERAL` QR codes, activation/deactivation, and token rotation (`/api/v1/qr`)
- [x] Public guest menu, guest checkout (via Central Order Engine), and guest order status (`/api/v1/public/qr/:token/*`)
- [x] 40 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phase 5
- [x] `socket.io` server attached to HTTP server (`src/sockets/index.js`) with JWT + `tokenVersion` handshake auth and tenant/branch room authorization
- [x] Kitchen Display System (KDS) APIs (`/api/v1/kitchen/orders` FIFO queue + `accept`, `start`, `ready`, `complete`, `reject` actions)
- [x] Real-time `order:created` and `order:status_updated` broadcasts from Central Order Engine after PostgreSQL commit
- [x] 45 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phase 6
- [x] Normalized Prisma models for `ingredients`, `recipes`, `recipe_items`, `stock_movements`, `stock_reservations`, `stock_adjustments`, and `wastage_records` (`Decimal(12, 3)` quantities)
- [x] Recipes CRUD (`/api/v1/recipes`) supporting product-level and variant-specific recipes
- [x] Inventory APIs (`/api/v1/inventory/ingredients`, `/adjustments`, `/wastage`, `/movements`) with computed `availableQty = onHandQty - reservedQty` and low-stock flags
- [x] Order lifecycle inventory hooks inside `$transaction` with Compare-And-Swap (CAS) concurrency protection: reserve on `ACCEPTED`, consume on `READY`, release on pre-prep `CANCELLED`, and record wastage on post-prep `CANCELLED`
- [x] 54 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phase 7
- [x] Normalized Prisma models for `customers`, `customer_consents`, `invoices`, and `invoice_items`, plus `customerId` on `orders`
- [x] Customers CRM & Consent APIs (`/api/v1/customers` + `PUT /api/v1/customers/:customerId/consents`)
- [x] Invoices & Indian GST Billing (`/api/v1/invoices`, `GET /api/v1/invoices/:invoiceId/pdf`) with `pdfkit` PDF generation supporting `NO_GST`, `GST_REGULAR` (CGST+SGST split), and `GST_COMPOSITION`
- [x] Dashboard Summary (`GET /api/v1/dashboard/summary`) and Sales/Top-Products Reports (`/api/v1/reports/sales`, `/api/v1/reports/top-products`)
- [x] 60 automated Vitest + Supertest tests passing (mocked Prisma)

## Completed in Phases 8, 9 & 10
- [x] Normalized Prisma models for `suppliers`, `purchase_orders`, `purchase_items`, `goods_receipts`, `expenses`, `roles`, `permissions`, `role_permissions`, `user_roles`, `employees`, `attendance`, `subscriptions`, and `audit_logs` (all 38 normalized tables complete)
- [x] Suppliers, Purchase Orders & Goods Receipts (`/api/v1/suppliers`, `/api/v1/purchases`) with atomic inward stock updates (`PURCHASE` movements)
- [x] Finance & Expenses APIs (`/api/v1/finance/expenses`)
- [x] Configurable RBAC (`requirePermission(resource, action)` with owner auto-bypass), Roles & Permissions APIs (`/api/v1/permissions`)
- [x] Employees (optional login account), Attendance & Primary Owner Protection (`/api/v1/users`)
- [x] SaaS Subscriptions & Entitlements (`/api/v1/subscriptions/current`) and immutable `audit_logs` (`src/utils/audit.js`)
- [x] 64 automated Vitest + Supertest tests passing across 18 test files (mocked Prisma)

## Pending Live Environment Setup
- [ ] Configure `server/.env` with Neon `development` branch `DATABASE_URL` and `DIRECT_URL`
- [ ] Run Prisma migrations on Neon `development`
- [ ] Verify `GET /api/v1/health` against live Neon PostgreSQL

## Upcoming Phases
- **Phase 2:** Categories, products, variants, and add-ons
- **Phase 3:** POS, central order engine, and payments (Razorpay/Cashfree)
- **Phase 4:** Dining tables, QR tokens, and customer ordering
- **Phase 5:** Socket.IO and Kitchen Display System (KDS)
- **Phase 6:** Recipes and concurrency-safe inventory engine

---

# CafeFlow Frontend — Phase 1 Status

**Current Implementation Stage:** Phase 1 Stage 7 Complete (Foundation, Routing/Layout, Auth/Refresh, Onboarding, Cafe & Branch Management, Tests & Docs)

## Completed Features (`client/`)
- [x] **Foundation & Design System:** Vite + React (JavaScript ES Modules) + Tailwind CSS with `#243D32` / `#C58B55` / `#F7F5F0` / `#292D2A` tokens, Light/Dark theme switcher, Inter font, TanStack Query, and reusable accessible UI primitives (`Button`, `Input`, `Select`, `Card`, `Badge`, `Table`, `Dialog`, `Dropdown`, `Skeleton`, `EmptyState`, `ErrorState`, `ToastContainer`).
- [x] **Routing & Responsive Owner Layout:** React Router v7 with `PublicLayout`, `OwnerLayout`, `Sidebar`, `MobileNavigation` drawer, `Header`, `BranchSwitcher`, `UserMenu`, `ProtectedRoute`, `PublicOnlyRoute`, `OwnerRoute`, Simple/Advanced mode toggle, and explicit Phase 2+ placeholder routes.
- [x] **Authentication & Single-Flight Refresh:** In-memory `accessToken` store (`tokenManager.js`), centralized Axios client with `withCredentials: true`, single-flight `POST /auth/refresh` coalescing concurrent `401` retries, network-vs-401 error separation, startup refresh restoration, `LoginPage` (RHF + Zod), `ForgotPasswordPage` (explicit unavailable notice), `logout`, and `logoutAll`.
- [x] **Cafe Registration & Onboarding:** 4-step wizard (`Business` → `Main Branch` → `Owner Account` → `Review & Submit`) calling `POST /auth/register-cafe` atomically with duplicate-submit prevention and server validation mapping.
- [x] **Cafe Profile & Branch Management:** `GET/PATCH /cafes/current` (`CafeProfilePage`), `GET/POST/PATCH /branches` and `GET /branches/:branchId` (`BranchesPage`, `BranchDetailPage`, `CreateBranchModal`, `EditBranchModal`), owner-only edit controls, and `BranchContext` synchronization.
- [x] **Frontend Documentation:** `docs/FRONTEND_ARCHITECTURE.md`, `docs/API_INTEGRATION.md`, `client/.env.example`, and updated `README.md`.

## Pending Features
- Phase 2+ operational UI modules (Dashboard Analytics, Menu, POS Billing, Orders, Tables & QR, KDS, Recipes, Inventory, Suppliers, Customers, Finance, Reports).
- Live end-to-end integration verification against the running Express server once Neon PostgreSQL `development` credentials are configured in `server/.env`.

## API Dependencies
- Requires `VITE_API_BASE_URL` (default `http://localhost:5000/api/v1`) and backend `ALLOWED_ORIGINS` including `http://localhost:5173`.
- Password reset (`POST /auth/forgot-password`) is not exposed by the backend; `/forgot-password` shows an unavailable notice.
- Session branch switching is not yet exposed by the backend; `BranchSwitcher` acts as a Phase 1 UI viewing context backed by `GET /branches`.

## Known Issues
- Live backend integration against `server/` has not been executed because `server/.env` (Neon `DATABASE_URL` / `DIRECT_URL`) and `server/node_modules` are not yet initialized.
- Automated Vitest and Playwright suites use mocked API handlers/routes and therefore verify frontend logic and contract handling rather than live database persistence.

## Test Status
- `npm run lint` (ESLint): Passing (`0` errors, `0` warnings).
- `npm test` (Vitest + React Testing Library): Passing (`8` test files, `35` tests).
- `npm run test:e2e` (Playwright): Passing (`4` E2E specs using mocked `/api/v1/**` routes).
- `npm run build` (Vite): Production build succeeding.

## Next Development Task
- Configure `server/.env` with Neon `development` credentials, run Prisma migrations, start both `server/` and `client/`, and smoke-test live registration, login, `HttpOnly` cookie refresh across reload, cafe updates, and branch creation before starting Phase 2 (Menu & Categories).

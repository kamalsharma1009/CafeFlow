# CafeFlow — Testing Guide

## Test Stack
- **Vitest** (`vitest run`)
- **Supertest** (HTTP endpoint assertions)

## Running Tests
```bash
cd server
npm test
```

## Phase 1 Test Coverage
1. `src/modules/auth/auth.test.js`
   - Health check endpoint
   - Atomic cafe registration (`$transaction`, primary owner creation, `HttpOnly` refresh cookie)
   - Rejection of client-supplied `cafeId`
   - Login flow & cookie issuance
   - Concurrency-safe refresh rotation (rejecting concurrent consumption)
   - Refresh token reuse detection (revoking all sessions + incrementing `tokenVersion`)
   - Deterministic logout via Bearer `sid` when cookie is absent
   - Immediate access-token rejection when `tokenVersion` is incremented
2. `src/modules/cafes/cafes.test.js`
   - Authenticated cafe profile retrieval
   - GSTIN format validation
   - Owner-only update enforcement
3. `src/modules/branches/branches.test.js`
   - Unauthenticated rejection (`401`)
   - Cross-tenant branch access rejection (`404`)
   - Non-owner branch creation rejection (`403`)
   - Main branch deactivation guard (`400`)

> **Note:** Phase 1 tests currently mock `prisma` so they run without live Neon credentials. Once `server/.env` is configured with your Neon `development` branch URLs, we will also run live database migration and integration verification.
4. `src/modules/categories/categories.test.js`
   - Category creation, duplicate name rejection (`409`), cross-tenant isolation (`404`), and delete guard when products exist (`409`)
5. `src/modules/products/products.test.js`
   - Atomic product + variants creation, cross-tenant `categoryId` rejection (`404`), multiple default variant rejection (`400`), negative price validation (`400`), cafe-wide add-on creation, and unified `/api/v1/menu` response
6. `src/modules/orders/orders.test.js`
   - Rejects client-supplied pricing fields (`400`)
   - Server-side DB pricing with variant + add-on + GST tax calculation
   - Idempotent order replay (`200`)
   - State-machine transition guard (`COMPLETED -> CANCELLED` rejected with `409`)
7. `src/modules/payments/payments.test.js`
   - Split/partial payment updating order to `PARTIALLY_PAID`
   - Overpayment rejection (`409`)
   - Partial refund updating order to `PARTIALLY_REFUNDED`
   - Razorpay webhook HMAC-SHA256 verification (rejects invalid `401`, settles valid `200`)
8. `src/modules/tables/tables.test.js`
   - Dining table creation in verified branch and cross-tenant 404 isolation
9. `src/modules/qr/qr.test.js`
   - Unguessable `TABLE` QR creation, inactive QR rejection (`404`), public menu retrieval, and guest checkout (`source: 'QR'`, `type: 'DINE_IN'`)
10. `src/sockets/sockets.test.js`
    - Rejects unauthenticated sockets, rejects revoked `tokenVersion`, and verifies tenant auth context & room names
11. `src/modules/kitchen/kitchen.test.js`
    - FIFO kitchen queue ordering (`createdAt: 'asc'`) and KDS `accept` transition emitting `order:status_updated`
12. `src/modules/recipes/recipes.test.js`
    - Recipe creation and duplicate ingredient rejection (`400`)
13. `src/modules/inventory/inventory.test.js`
    - `availableQty` & low-stock calculation, `DECREASE` adjustment guard (`409`), stock reservation + CAS conflict (`409`), consumption on `READY`, release on pre-prep cancellation, and post-prep cancellation wastage
14. `src/modules/customers/customers.test.js`
    - Customer creation with consents and consent preference updates
15. `src/modules/invoices/invoices.test.js`
    - `GST_REGULAR` CGST/SGST split and `PDFKit` PDF stream verification (`%PDF-`)
16. `src/modules/reports/reports.test.js`
    - Dashboard daily summary aggregation and top-products ranking
17. `src/modules/purchases/purchases.test.js`
    - Goods receipt inward stock increment and PO status transition to `RECEIVED`
18. `src/modules/users/users.test.js`
    - RBAC permission enforcement (`403`), primary-owner demotion/deactivation protection (`403`), and employee creation without login account

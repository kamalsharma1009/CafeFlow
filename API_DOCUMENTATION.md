# CafeFlow — API Documentation (Phase 1)

**Base URL:** `/api/v1`

## Standard Response Format

### Success
```json
{
  "success": true,
  "data": {},
  "message": "Success"
}
```

### Error
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "body.email", "message": "Valid email is required" }
  ]
}
```

## Frontend Integration Notes (for Yash)
- Include `credentials: 'include'` (in `fetch`) or `withCredentials: true` (in `axios`) so the `HttpOnly` refresh cookie (`cafeflow_refresh_token`) is sent to `/api/v1/auth/refresh` and `/api/v1/auth/logout`.
- Store `accessToken` in memory (not `localStorage` if avoidable) and send it as `Authorization: Bearer <accessToken>` on protected routes.
- When a protected call returns `401`, call `POST /api/v1/auth/refresh` once; if refresh fails with `401`, redirect to login.

---

## Endpoints

### 1. Health Check
- `GET /api/v1/health` (Public)

### 2. Auth
- `POST /api/v1/auth/register-cafe` (Public)
  - Body: `{ cafeName, businessCategory, operatingStructure, gstin?, taxMode?, mainBranchName?, branchPhone?, address?, city?, state?, pincode?, ownerName, email, phone?, password }`
  - Returns `201`: `{ accessToken, user, cafe, branch }` + sets `HttpOnly` refresh cookie.
- `POST /api/v1/auth/login` (Public)
  - Body: `{ email, password }`
  - Returns `200`: `{ accessToken, user, cafe, branch }` + sets `HttpOnly` refresh cookie.
- `POST /api/v1/auth/refresh` (Refresh Cookie)
  - Rotates refresh token and returns `200`: `{ accessToken, user, cafe, branch }`.
- `POST /api/v1/auth/logout` (Refresh Cookie or Bearer `sid`)
  - Revokes current session and clears refresh cookie.
- `POST /api/v1/auth/logout-all` (Bearer)
  - Revokes all sessions and increments `tokenVersion` for immediate access-token invalidation.
- `GET /api/v1/auth/me` (Bearer)
  - Returns `{ user, cafe, branch }`.

### 3. Cafes
- `GET /api/v1/cafes/current` (Bearer)
- `PATCH /api/v1/cafes/current` (Owner)
  - Body: `{ name?, businessCategory?, operatingStructure?, gstin?, taxMode?, timezone? }`

### 4. Branches
- `GET /api/v1/branches` (Bearer)
- `POST /api/v1/branches` (Owner)
  - Body: `{ name, code, phone?, address?, city?, state?, pincode? }`
- `GET /api/v1/branches/:branchId` (Bearer)
- `PATCH /api/v1/branches/:branchId` (Owner)
  - Body: `{ name?, phone?, address?, city?, state?, pincode?, isActive? }`

---

### 5. Categories (Phase 2)
- `GET /api/v1/categories?includeInactive=false` (Bearer)
- `POST /api/v1/categories` (Owner) — `{ name, description?, sortOrder?, isActive? }`
- `GET /api/v1/categories/:categoryId` (Bearer)
- `PATCH /api/v1/categories/:categoryId` (Owner)
- `DELETE /api/v1/categories/:categoryId` (Owner — fails with `409` if products exist)

### 6. Products & Variants (Phase 2)
- `GET /api/v1/products?categoryId=&foodType=&search=&isAvailable=&includeInactive=&page=1&limit=20` (Bearer)
- `POST /api/v1/products` (Owner) — `{ categoryId, name, description?, sku?, foodType?, basePrice, taxRate?, hsnSacCode?, isAvailable?, isActive?, sortOrder?, variants?: [{ name, price, isDefault?, isAvailable?, sortOrder? }] }`
- `GET /api/v1/products/:productId` (Bearer)
- `PATCH /api/v1/products/:productId` (Owner)
- `DELETE /api/v1/products/:productId` (Owner — soft-deactivates `isActive: false, isAvailable: false`)
- `POST /api/v1/products/:productId/variants` (Owner)
- `PATCH /api/v1/products/:productId/variants/:variantId` (Owner)
- `DELETE /api/v1/products/:productId/variants/:variantId` (Owner)

### 7. Add-ons & Unified Menu (Phase 2)
- `GET /api/v1/addons?productId=&includeInactive=false` (Bearer)
- `POST /api/v1/addons` (Owner) — `{ productId?, name, price, foodType?, isAvailable?, isActive? }` (`productId: null` creates a cafe-wide add-on)
- `PATCH /api/v1/addons/:addonId` (Owner)
- `DELETE /api/v1/addons/:addonId` (Owner — soft-deactivates)
- `GET /api/v1/menu` (Bearer) — returns `{ categories, globalAddons }` with active/available items for POS & menu rendering.

---

### 8. Central Orders (Phase 3)
- `GET /api/v1/orders?branchId=&status=&paymentStatus=&source=&type=&page=1&limit=20` (Bearer)
- `POST /api/v1/orders` (Bearer) — `{ branchId?, source?, type?, idempotencyKey?, customerName?, customerPhone?, notes?, items: [{ productId, variantId?, quantity, addonIds?, notes? }] }` (all prices & taxes calculated strictly on the backend)
- `GET /api/v1/orders/:orderId` (Bearer)
- `PATCH /api/v1/orders/:orderId/status` (Bearer) — `{ status: 'ACCEPTED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'REJECTED' | 'CANCELLED', reason? }`

### 9. Payments, Refunds & Webhooks (Phase 3)
- `POST /api/v1/payments` (Bearer) — `{ orderId, method: 'CASH' | 'UPI' | 'CARD' | 'ONLINE', provider?, amount, idempotencyKey?, providerPaymentId? }` (supports split payments; rejects overpayment)
- `POST /api/v1/payments/refunds` (Bearer) — `{ paymentId, amount, reason }`
- `POST /api/v1/payments/webhooks/:provider` (Public — `provider`: `razorpay` | `cashfree`; verified via HMAC-SHA256 signature on raw request body)

---

### 10. Dining Tables (Phase 4)
- `GET /api/v1/tables?branchId=&includeInactive=false` (Bearer)
- `POST /api/v1/tables` (Bearer) — `{ branchId?, tableNumber, capacity?, status? }`
- `GET /api/v1/tables/:tableId` (Bearer)
- `PATCH /api/v1/tables/:tableId` (Bearer) — `{ tableNumber?, capacity?, status?, isActive? }`
- `DELETE /api/v1/tables/:tableId` (Bearer — soft-deactivates)

### 11. QR Management & Public Guest Ordering (Phase 4)
- `GET /api/v1/qr?branchId=&type=` (Bearer)
- `POST /api/v1/qr` (Owner) — `{ branchId?, type: 'TABLE' | 'GENERAL', tableId?, label? }`
- `PATCH /api/v1/qr/:qrId` (Owner) — `{ label?, isActive? }`
- `POST /api/v1/qr/:qrId/rotate` (Owner) — generates a fresh unguessable token
- `GET /api/v1/public/qr/:token/menu` (Public) — resolves cafe/branch/table from token, updates `lastScannedAt`, returns active menu
- `POST /api/v1/public/qr/:token/orders` (Public) — guest checkout via Central Order Engine (`source: 'QR'`)
- `GET /api/v1/public/qr/:token/orders/:orderId` (Public) — guest order status tracking

---

### 12. Kitchen Display System (KDS) & Socket.IO (Phase 5)
- `GET /api/v1/kitchen/orders?branchId=&status=` (Bearer) — FIFO queue (`PENDING`, `ACCEPTED`, `PREPARING`, `READY`)
- `PATCH /api/v1/kitchen/orders/:orderId/accept` (Bearer) — `PENDING -> ACCEPTED`
- `PATCH /api/v1/kitchen/orders/:orderId/start` (Bearer) — `ACCEPTED -> PREPARING`
- `PATCH /api/v1/kitchen/orders/:orderId/ready` (Bearer) — `PREPARING -> READY`
- `PATCH /api/v1/kitchen/orders/:orderId/complete` (Bearer) — `READY -> COMPLETED`
- `PATCH /api/v1/kitchen/orders/:orderId/reject` (Bearer) — `PENDING -> REJECTED` (`{ reason? }`)

#### Socket.IO Events (for Yash)
- **Connect:** `io(API_URL, { auth: { token: accessToken }, withCredentials: true })`
- **Join Rooms (for owners/multi-branch staff):**
  - `socket.emit('join:branch', branchId, ack)`
  - `socket.emit('join:kitchen', branchId, ack)`
- **Server Broadcasts:**
  - `order:created` → `{ orderId, orderNumber, branchId, tableId, source, type, status, paymentStatus, totalAmount, items, createdAt }`
  - `order:status_updated` → `{ orderId, orderNumber, branchId, tableId, fromStatus, status, updatedAt }`

---

### 13. Recipes & Inventory Engine (Phase 6)
- `GET /api/v1/recipes?productId=&includeInactive=false` (Bearer)
- `POST /api/v1/recipes` (Owner) — `{ productId, variantId?, notes?, isActive?, items: [{ ingredientId, quantity }] }`
- `GET /api/v1/recipes/:recipeId` (Bearer)
- `PATCH /api/v1/recipes/:recipeId` (Owner)
- `GET /api/v1/inventory/ingredients?branchId=&lowStockOnly=false&includeInactive=false` (Bearer)
- `POST /api/v1/inventory/ingredients` (Bearer) — `{ branchId?, name, sku?, unit, openingStock?, reorderLevel?, costPerUnit? }`
- `POST /api/v1/inventory/adjustments` (Bearer) — `{ branchId?, ingredientId, adjustmentType: 'INCREASE' | 'DECREASE', quantity, reason }`
- `POST /api/v1/inventory/wastage` (Bearer) — `{ branchId?, ingredientId, quantity, reason }`
- `GET /api/v1/inventory/movements?branchId=&ingredientId=&page=1&limit=30` (Bearer)

---

### 14. Customers CRM & Consents (Phase 7)
- `GET /api/v1/customers?search=&page=1&limit=20` (Bearer)
- `POST /api/v1/customers` (Bearer) — `{ fullName, phone?, email?, gstin?, notes?, consents? }`
- `GET /api/v1/customers/:customerId` (Bearer)
- `PATCH /api/v1/customers/:customerId` (Bearer)
- `PUT /api/v1/customers/:customerId/consents` (Bearer) — `{ consents: [{ channel, purpose, granted, source? }] }`

### 15. Invoices & PDF Receipts (Phase 7)
- `GET /api/v1/invoices?branchId=&page=1&limit=20` (Bearer)
- `POST /api/v1/invoices` (Bearer) — `{ orderId, buyerGstin? }` (idempotent per order; applies `NO_GST`, `GST_REGULAR`, or `GST_COMPOSITION` from cafe config)
- `GET /api/v1/invoices/:invoiceId` (Bearer)
- `GET /api/v1/invoices/:invoiceId/pdf` (Bearer) — returns `application/pdf`

### 16. Dashboard & Reports (Phase 7)
- `GET /api/v1/dashboard/summary?branchId=&date=YYYY-MM-DD` (Bearer)
- `GET /api/v1/reports/sales?branchId=&from=YYYY-MM-DD&to=YYYY-MM-DD` (Bearer)
- `GET /api/v1/reports/top-products?branchId=&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=10` (Bearer)

---

### 17. Suppliers, Purchases & Finance (Phase 8)
- `GET /api/v1/suppliers` / `POST /api/v1/suppliers` / `PATCH /api/v1/suppliers/:supplierId` (`inventory` permission)
- `GET /api/v1/purchases` / `POST /api/v1/purchases` (`inventory` permission)
- `POST /api/v1/purchases/:poId/receive` (`inventory:APPROVE` — receives goods and atomically increases ingredient `onHandQty` + `PURCHASE` movement)
- `GET /api/v1/finance/expenses?branchId=&category=&from=&to=` / `POST /api/v1/finance/expenses` (`finance` permission)

### 18. Permissions, Employees, Attendance & Subscriptions (Phase 9 & 10)
- `GET /api/v1/permissions/roles` / `POST /api/v1/permissions/roles` *(Owner)*
- `PUT /api/v1/permissions/users/:userId/roles` *(Owner)*
- `GET /api/v1/users/employees` / `POST /api/v1/users/employees` (`employees` permission; `createLogin` optional)
- `PATCH /api/v1/users/:userId/status` (`employees:EDIT` — blocks demoting/deactivating primary owner)
- `POST /api/v1/users/attendance` (`employees:EDIT`)
- `GET /api/v1/subscriptions/current` / `PATCH /api/v1/subscriptions/current` *(Owner)*

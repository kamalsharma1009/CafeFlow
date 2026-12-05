# CafeFlow Frontend — Agent Implementation Guide (Phases 2–7)

This guide is for **Yash's frontend coding agent**. The backend (`server/`) has completed **Phases 1 through 7** and all APIs are ready under `http://localhost:5000/api/v1` (see [API_DOCUMENTATION.md](../API_DOCUMENTATION.md) for full details).

---

## Global Rules (Must Follow Across All Modules)

1. **Keep existing Stage 1 architecture:**
   - Use `axiosClient` (`client/src/services/api/axiosClient.js`) with `withCredentials: true` and in-memory `accessToken` (`tokenManager.js`).
   - Use **React Hook Form + Zod** for forms and map backend field errors via `errorHandler.js` / `errorNormalizer.js`.
   - Use **TanStack Query** for server state (`useQuery`, `useMutation`, `queryClient.invalidateQueries`).
   - Match the existing design system (`Button`, `Input`, `Select`, `Card`, `Badge`, `Table`, `Dialog`, `ToastContainer`, Light/Dark theme).
2. **Never send restricted fields:**
   - Backend Zod schemas use `.strict()`. **Never** send `cafeId`, `price`, `tax`, or `totalAmount` in order/mutation payloads.
   - Omit blank optional strings (`emptyToUndefined`) on `POST`, and use `emptyToNull` when clearing fields on `PATCH`.
3. **Decimal formatting:**
   - Money (`"160.00"`) and stock (`"18.000"`) fields are returned as strings from Prisma. Parse with `Number(value)` for calculations/charts and format with `₹` (`en-IN`) for display.
4. **Replace placeholders:**
   - Replace `PlaceholderModulePage.jsx` routes in `client/src/routes/AppRouter.jsx` and `client/src/constants/navigation.js` as each stage below is built.

---

## Stage 2: Menu & Catalog (Backend Phase 2)

### Enums to Add (`client/src/constants/enums.js`)
- `FOOD_TYPES`: `'VEG' | 'NON_VEG' | 'EGG' | 'VEGAN'`

### Endpoints to Integrate
- **Categories:**
  - `GET /categories?includeInactive=false` → `{ categories }`
  - `POST /categories` *(Owner)* → `{ name, description?, sortOrder?, isActive? }`
  - `PATCH /categories/:categoryId` *(Owner)*
  - `DELETE /categories/:categoryId` *(Owner — returns `409` if category has products)*
- **Products & Variants:**
  - `GET /products?categoryId=&foodType=&search=&isAvailable=&includeInactive=&page=1&limit=20` → `{ items, pagination }`
  - `POST /products` *(Owner)* → `{ categoryId, name, description?, sku?, foodType, basePrice, taxRate, hsnSacCode?, isAvailable?, sortOrder?, variants?: [{ name, price, isDefault, isAvailable, sortOrder }] }`
  - `PATCH /products/:productId` *(Owner)*
  - `DELETE /products/:productId` *(Owner — soft-deactivates)*
  - `POST /products/:productId/variants` / `PATCH /products/:productId/variants/:variantId` / `DELETE /products/:productId/variants/:variantId` *(Owner)*
- **Add-ons & Unified Menu:**
  - `GET /addons?productId=&includeInactive=false` → `{ addons }`
  - `POST /addons` *(Owner)* → `{ productId?: uuid | null, name, price, foodType, isAvailable? }` (`null` = cafe-wide add-on)
  - `PATCH /addons/:addonId` / `DELETE /addons/:addonId` *(Owner)*
  - `GET /menu` → `{ categories, globalAddons }` (use for POS & QR menu rendering)

### UI Pages to Build
1. **Categories Page:** List, create/edit modal, sort order, active toggle, safe delete error toast.
2. **Products Page:** Filterable/searchable paginated table, create/edit product form with inline variants builder (at most 1 `isDefault`), availability toggle, add-ons manager.

---

## Stage 3: POS Billing, Orders & Payments (Backend Phase 3)

### Enums to Add
- `ORDER_SOURCES`: `'POS' | 'QR' | 'ONLINE'`
- `ORDER_TYPES`: `'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'`
- `ORDER_STATUSES`: `'PENDING' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'`
- `PAYMENT_STATUSES`: `'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED'`
- `PAYMENT_METHODS`: `'CASH' | 'UPI' | 'CARD' | 'ONLINE'`

### Endpoints to Integrate
- `POST /orders` → `{ branchId?, tableId?, source: 'POS', type, idempotencyKey, customerName?, customerPhone?, notes?, items: [{ productId, variantId?, quantity, addonIds?, notes? }] }`
  - Always generate a client-side `idempotencyKey` (e.g. `crypto.randomUUID()`) per checkout attempt to prevent duplicate orders on retry.
- `GET /orders?branchId=&status=&paymentStatus=&source=&type=&page=1&limit=20` → `{ items, pagination }`
- `GET /orders/:orderId` → `{ order }` (includes `items`, `statusHistory`, `payments`, `refunds`)
- `PATCH /orders/:orderId/status` → `{ status, reason? }`
- `POST /payments` → `{ orderId, method, provider?, amount, idempotencyKey? }` (supports **split payments**; rejects overpayment with `409`)
- `POST /payments/refunds` → `{ paymentId, amount, reason }`

### UI Pages to Build
1. **POS Terminal Page:** Left: `GET /menu` category tabs + product cards + variant/addon selector modal; Right: live cart, dine-in table selector, customer info, split-payment modal (`CASH` / `UPI` / `CARD` / `RAZORPAY` / `CASHFREE`).
2. **Orders Management Page:** Filterable orders list + order detail drawer with status timeline, payment breakdown, and refund modal.

---

## Stage 4: Dining Tables & QR Ordering (Backend Phase 4)

### Endpoints to Integrate
- **Tables:** `GET /tables?branchId=`, `POST /tables`, `PATCH /tables/:tableId`, `DELETE /tables/:tableId`
  - `status`: `'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'MAINTENANCE'`
- **QR Management *(Owner)*:**
  - `GET /qr?branchId=&type=`
  - `POST /qr` → `{ branchId?, type: 'TABLE' | 'GENERAL', tableId?, label? }`
  - `PATCH /qr/:qrId` → `{ label?, isActive? }`
  - `POST /qr/:qrId/rotate` → rotates token and invalidates old QR
- **Public Guest Routes (No Auth):**
  - `GET /public/qr/:token/menu` → `{ cafe, branch, table, qrType, menu }`
  - `POST /public/qr/:token/orders` → `{ type?, idempotencyKey?, customerName?, customerPhone?, notes?, items }`
  - `GET /public/qr/:token/orders/:orderId` → guest order status tracker

### UI Pages to Build
1. **Tables & QR Management Page:** Floor/table grid with status badges, generate Table/General QR modal, printable QR preview (`${window.location.origin}/m/${qr.token}`), activate/deactivate, rotate token.
2. **Public Guest Menu (`/m/:token`):** Mobile-first menu, cart, guest checkout, and live order status page.

---

## Stage 5: Real-Time Socket.IO & Kitchen Display System (Backend Phase 5)

### Dependencies to Install in `client/`
```bash
npm install socket.io-client
```

### Socket.IO Client Integration
- Connect with `{ auth: { token: getAccessToken() }, withCredentials: true }`.
- Reconnect / update auth token when `performSingleFlightRefresh()` issues a new `accessToken`.
- For owners switching branches (`BranchContext`), emit `join:branch` and `join:kitchen` with `branchId`.
- Listen to:
  - `order:created` → invalidate `['orders']` & `['kitchen-orders']` queries (plus optional audio/toast alert).
  - `order:status_updated` → invalidate `['orders']` & `['kitchen-orders']` queries.

### KDS Endpoints (`/api/v1/kitchen`)
- `GET /kitchen/orders?branchId=&status=` (FIFO queue)
- `PATCH /kitchen/orders/:orderId/accept` *(also reserves recipe stock on backend!)*
- `PATCH /kitchen/orders/:orderId/start`
- `PATCH /kitchen/orders/:orderId/ready` *(also consumes reserved stock on backend!)*
- `PATCH /kitchen/orders/:orderId/complete`
- `PATCH /kitchen/orders/:orderId/reject` (`{ reason? }`)

### UI Page to Build
1. **Kitchen Display (KDS) Page:** Live Kanban/card board (`PENDING`, `ACCEPTED`, `PREPARING`, `READY`) with one-click action buttons and real-time Socket.IO updates.

---

## Stage 6: Recipes & Inventory (Backend Phase 6)

### Endpoints to Integrate
- **Recipes:**
  - `GET /recipes?productId=&includeInactive=false`
  - `POST /recipes` *(Owner)* → `{ productId, variantId?, notes?, items: [{ ingredientId, quantity }] }`
  - `PATCH /recipes/:recipeId` *(Owner)*
- **Inventory:**
  - `GET /inventory/ingredients?branchId=&lowStockOnly=false` → `{ ingredients }` (each has `onHandQty`, `reservedQty`, `availableQty`, `isLowStock`)
  - `POST /inventory/ingredients` → `{ branchId?, name, sku?, unit: 'GRAM'|'KG'|'ML'|'LITER'|'PIECE', openingStock?, reorderLevel?, costPerUnit? }`
  - `POST /inventory/adjustments` → `{ branchId?, ingredientId, adjustmentType: 'INCREASE'|'DECREASE', quantity, reason }`
  - `POST /inventory/wastage` → `{ branchId?, ingredientId, quantity, reason }`
  - `GET /inventory/movements?branchId=&ingredientId=&page=1&limit=30`

### UI Pages to Build
1. **Inventory Page:** Stock table showing On-Hand, Reserved, Available, and Low-Stock badges; modals for Add Ingredient, Stock Adjustment, and Record Wastage; Movements ledger tab.
2. **Recipes Page:** Product/Variant selector + ingredient quantity builder.

---

## Stage 7: Customers CRM, GST Invoices (PDF), Dashboard & Reports (Backend Phase 7)

### Endpoints to Integrate
- **Customers:**
  - `GET /customers?search=&page=1&limit=20`
  - `POST /customers` → `{ fullName, phone?, email?, gstin?, notes?, consents? }`
  - `GET /customers/:customerId` / `PATCH /customers/:customerId`
  - `PUT /customers/:customerId/consents` → `{ consents: [{ channel: 'SMS'|'WHATSAPP'|'EMAIL', purpose: 'MARKETING'|'RECEIPTS'|'LOYALTY', granted }] }`
- **Invoices & PDF:**
  - `POST /invoices` → `{ orderId, buyerGstin? }`
  - `GET /invoices?branchId=&page=1&limit=20` / `GET /invoices/:invoiceId`
  - `GET /invoices/:invoiceId/pdf` → fetch with `responseType: 'blob'` via `axiosClient` and open/download via `URL.createObjectURL(blob)`.
- **Dashboard & Reports:**
  - `GET /dashboard/summary?branchId=&date=YYYY-MM-DD`
  - `GET /reports/sales?branchId=&from=YYYY-MM-DD&to=YYYY-MM-DD`
  - `GET /reports/top-products?branchId=&from=YYYY-MM-DD&to=YYYY-MM-DD&limit=10`

### UI Pages to Build
1. **Dashboard Home:** KPI cards from `/dashboard/summary` (Total Orders, Gross Revenue, Collected Payments, Low-Stock Alert count, Active Tables).
2. **Customers Page:** Searchable CRM table + detail drawer with consent toggles (`SMS` / `WHATSAPP` / `EMAIL`).
3. **Invoices & Reports Pages:** Invoice history with "Download PDF" button, date-range sales breakdown, and top-selling products table.


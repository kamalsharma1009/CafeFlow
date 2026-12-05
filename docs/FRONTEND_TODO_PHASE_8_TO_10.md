# CafeFlow Frontend — Agent Implementation Guide (Phases 8–10)

This guide continues from [FRONTEND_TODO_PHASE_2_TO_7.md](FRONTEND_TODO_PHASE_2_TO_7.md) for **Yash's frontend coding agent**. All backend APIs for **Phases 8–10** are now live under `/api/v1` (see [API_DOCUMENTATION.md](../API_DOCUMENTATION.md)).

---

## Stage 8: Suppliers, Purchases & Finance (Backend Phase 8)

### Endpoints to Integrate
- **Suppliers (`/api/v1/suppliers`):** *(requires `inventory` permission or Owner)*
  - `GET /suppliers` → `{ suppliers }`
  - `POST /suppliers` → `{ name, contactName?, phone?, email?, gstin?, address? }`
  - `PATCH /suppliers/:supplierId` → `{ name?, contactName?, phone?, email?, gstin?, address?, isActive? }`
- **Purchase Orders & Goods Receipts (`/api/v1/purchases`):**
  - `GET /purchases?branchId=` → `{ purchaseOrders }` (includes `supplier`, `items`, `goodsReceipts`)
  - `POST /purchases` *(requires `inventory:CREATE`)* → `{ branchId?, supplierId, notes?, items: [{ ingredientId, orderedQty, unitCost }] }`
  - `POST /purchases/:poId/receive` *(requires `inventory:APPROVE`)* → `{ notes?, items: [{ ingredientId, receivedQty }] }`
    - Atomically increases ingredient `onHandQty` and records a `PURCHASE` stock movement.
- **Finance & Expenses (`/api/v1/finance`):** *(requires `finance` permission or Owner)*
  - `GET /finance/expenses?branchId=&category=&from=YYYY-MM-DD&to=YYYY-MM-DD` → `{ expenses, totalAmount }`
  - `POST /finance/expenses` → `{ branchId?, category, title, amount, expenseDate: 'YYYY-MM-DD', paymentMethod, notes? }`
    - `category`: `'RENT' | 'UTILITIES' | 'SALARY' | 'INGREDIENTS' | 'MAINTENANCE' | 'MARKETING' | 'OTHER'`
    - `paymentMethod`: `'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER'`

### UI Pages to Build
1. **Suppliers & Purchase Orders Page:** Supplier directory, Create PO form (select supplier + ingredients + unit costs), and "Receive Goods (GRN)" modal supporting partial or full delivery.
2. **Expenses & Finance Page:** Date-range & category filters, total expense KPI, and Add Expense modal.

---

## Stage 9: Roles & Permissions, Employees, Attendance & Subscriptions (Backend Phases 9–10)

### Endpoints to Integrate
- **Roles & Permissions (`/api/v1/permissions`):** *(Owner only for mutations)*
  - `GET /permissions/roles` → `{ roles }` (includes `rolePermissions` & `_count.userRoles`)
  - `POST /permissions/roles` → `{ name, description?, permissions: [{ resource, action }] }`
    - `action`: `'VIEW' | 'CREATE' | 'EDIT' | 'DELETE' | 'APPROVE'`
    - `resource` examples: `'orders'`, `'menu'`, `'inventory'`, `'finance'`, `'employees'`, `'reports'`
  - `PUT /permissions/users/:userId/roles` → `{ roleIds: [uuid] }`
- **Employees & Attendance (`/api/v1/users`):** *(requires `employees` permission or Owner)*
  - `GET /users/employees?branchId=` → `{ employees }` (includes linked `user` if `createLogin` was used)
  - `POST /users/employees` → `{ branchId?, fullName, phone?, email?, designation, salary?, joinedAt?, createLogin, password?, roleIds? }`
    - `createLogin: false` creates an employee record without a login account.
    - `createLogin: true` requires `email` and `password`.
  - `PATCH /users/:userId/status` → `{ isActive?, isOwner?, branchId? }`
    - **Note:** Backend rejects (`403`) any attempt to deactivate or demote the `isPrimaryOwner` account; disable those controls in the UI when `user.isPrimaryOwner === true`.
  - `POST /users/attendance` → `{ employeeId, date: 'YYYY-MM-DD', status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'LEAVE', notes? }`
- **Subscriptions (`/api/v1/subscriptions`):**
  - `GET /subscriptions/current` → `{ subscription: { plan, status, maxBranches, maxUsers, features } }`
  - `PATCH /subscriptions/current` *(Owner)* → `{ plan: 'FREE_TRIAL' | 'STARTER' | 'GROWTH' | 'ENTERPRISE', maxBranches?, maxUsers?, features? }`

### UI Pages to Build
1. **Employees & Attendance Page:** Staff table, Add Employee modal (with optional "Create Login Account" toggle + role multi-select), primary-owner badge (locked from deactivation), and daily attendance marker.
2. **Roles & Permissions Page:** Create/view custom roles with a `resource × [VIEW, CREATE, EDIT, DELETE, APPROVE]` permission matrix.
3. **Billing / Subscription Settings Tab:** Display current SaaS plan, branch/user limits, and feature entitlements.


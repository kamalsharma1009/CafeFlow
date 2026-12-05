# CafeFlow — Database Schema (Phase 1)

Engine: **PostgreSQL (Neon Managed)** via **Prisma ORM v6**

## Connection Architecture
- `DATABASE_URL`: Neon **pooled** connection string (used by `PrismaClient` at runtime).
- `DIRECT_URL`: Neon **direct** connection string (used by Prisma CLI for migrations).

## Tables

### `cafes`
Root tenant table.
- `id` (`UUID`, PK)
- `name` (`VARCHAR(150)`)
- `slug` (`VARCHAR(160)`, UNIQUE)
- `business_category` (`BusinessCategory`: `CAFE | RESTAURANT | CLOUD_KITCHEN | BAKERY`)
- `operating_structure` (`OperatingStructure`: `SINGLE_LOCATION | MULTI_BRANCH | CHAIN`)
- `gstin` (`VARCHAR(15)`, nullable)
- `tax_mode` (`TaxMode`: `NO_GST | GST_REGULAR | GST_COMPOSITION`)
- `currency` (`VARCHAR(3)`, default `'INR'`)
- `timezone` (`VARCHAR(50)`, default `'Asia/Kolkata'`)
- `is_active` (`BOOLEAN`, default `true`)
- `created_at`, `updated_at` (`TIMESTAMPTZ(3)`)

### `branches`
Physical locations belonging to a cafe.
- `id` (`UUID`, PK)
- `cafe_id` (`UUID`, FK -> `cafes.id`, `ON DELETE CASCADE`)
- `name` (`VARCHAR(150)`)
- `code` (`VARCHAR(30)`) — unique per cafe (`@@unique([cafeId, code])`)
- `phone`, `address`, `city`, `state`, `pincode`
- `is_main` (`BOOLEAN`, default `false`)
- `is_active` (`BOOLEAN`, default `true`)
- `created_at`, `updated_at` (`TIMESTAMPTZ(3)`)
- Composite unique key: `@@unique([id, cafeId])` for branch-to-cafe FK enforcement.

### `users`
Cafe owners and employees.
- `id` (`UUID`, PK)
- `cafe_id` (`UUID`, FK -> `cafes.id`, `ON DELETE CASCADE`)
- `branch_id` (`UUID`, nullable, composite FK `(branch_id, cafe_id)` -> `branches.(id, cafe_id)`, `ON DELETE RESTRICT`)
- `full_name` (`VARCHAR(120)`)
- `email` (`VARCHAR(255)`, globally UNIQUE)
- `phone` (`VARCHAR(20)`, nullable)
- `password_hash` (`VARCHAR(255)`)
- `is_owner` (`BOOLEAN`, default `false`)
- `is_primary_owner` (`BOOLEAN`, default `false`)
- `is_active` (`BOOLEAN`, default `true`)
- `token_version` (`INT`, default `1`)
- `last_login_at` (`TIMESTAMPTZ(3)`, nullable)
- `created_at`, `updated_at` (`TIMESTAMPTZ(3)`)

### `refresh_tokens`
Stateful session store for rotating refresh tokens.
- `id` (`UUID`, PK — also embedded as `sid` in Access JWTs)
- `user_id` (`UUID`, FK -> `users.id`, `ON DELETE CASCADE`)
- `cafe_id` (`UUID`, FK -> `cafes.id`, `ON DELETE CASCADE`)
- `token_hash` (`VARCHAR(128)`, UNIQUE — SHA-256 hash)
- `expires_at` (`TIMESTAMPTZ(3)`)
- `revoked_at` (`TIMESTAMPTZ(3)`, nullable)
- `user_agent`, `ip_address`
- `created_at` (`TIMESTAMPTZ(3)`)

---

## Phase 2 Tables (Menu & Catalog)

### `categories`
- `id` (`UUID`, PK), `cafe_id` (`UUID`, FK -> `cafes.id`)
- `name` (`VARCHAR(100)`, unique per `cafe_id`)
- `description` (`VARCHAR(300)`, nullable), `sort_order` (`INT`), `is_active` (`BOOLEAN`)
- Composite unique key: `@@unique([id, cafeId])`

### `products`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `category_id` (`UUID`, composite FK `(category_id, cafe_id)` -> `categories.(id, cafe_id)`, `ON DELETE RESTRICT`)
- `name`, `description`, `sku` (unique per `cafe_id`), `food_type` (`VEG | NON_VEG | EGG | VEGAN`)
- `base_price` (`DECIMAL(10, 2)`), `tax_rate` (`DECIMAL(5, 2)`), `hsn_sac_code` (`VARCHAR(20)`, nullable)
- `is_available`, `is_active`, `sort_order`
- Composite unique key: `@@unique([id, cafeId])`

### `product_variants`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `product_id` (`UUID`, composite FK `(product_id, cafe_id)` -> `products.(id, cafe_id)`, `ON DELETE CASCADE`)
- `name` (`VARCHAR(80)`, unique per `product_id`), `price` (`DECIMAL(10, 2)`), `is_default`, `is_available`, `sort_order`

### `addons`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `product_id` (`UUID`, nullable, composite FK `(product_id, cafe_id)` -> `products.(id, cafe_id)`, `ON DELETE CASCADE`)
- `name` (`VARCHAR(100)`), `price` (`DECIMAL(10, 2)`), `food_type`, `is_available`, `is_active`

---

## Phase 3 Tables (Orders & Payments)

### `orders`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `branch_id` (`UUID`, composite FK `(branch_id, cafe_id)` -> `branches.(id, cafe_id)`)
- `order_number` (`VARCHAR(40)`, unique per `cafe_id`), `idempotency_key` (`VARCHAR(120)`, unique per `cafe_id`)
- `source` (`POS | QR | ONLINE`), `type` (`DINE_IN | TAKEAWAY | DELIVERY`)
- `status` (`PENDING | ACCEPTED | PREPARING | READY | COMPLETED | REJECTED | CANCELLED`)
- `payment_status` (`PENDING | PARTIALLY_PAID | PAID | FAILED | REFUNDED | PARTIALLY_REFUNDED`)
- `subtotal_amount`, `discount_amount`, `tax_amount`, `total_amount`, `paid_amount` (`DECIMAL(10, 2)`)

### `order_items`
- Historical item snapshots: `product_id`, `variant_id`, `product_name`, `variant_name`, `unit_price`, `tax_rate`, `quantity`, `addons_snapshot` (`JSONB`), `addons_total`, `line_subtotal`, `line_tax`, `line_total`

### `order_status_history`
- Audit trail of order state transitions: `order_id`, `from_status`, `to_status`, `changed_by_id`, `reason`, `created_at`

### `payments` & `refunds`
- `payments`: `provider` (`CASH | UPI | CARD | RAZORPAY | CASHFREE`), `method` (`CASH | UPI | CARD | ONLINE`), `status` (`PENDING | SUCCEEDED | FAILED | REFUNDED`), `amount` (`DECIMAL(10, 2)`), `provider_order_id`, `provider_payment_id`, `idempotency_key`
- `refunds`: `payment_id`, `order_id`, `amount` (`DECIMAL(10, 2)`), `reason`, `status` (`PENDING | SUCCEEDED | FAILED`), `provider_refund_id`

---

## Phase 4 Tables (Tables & QR Codes)

### `dining_tables`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `branch_id` (`UUID`, composite FK `(branch_id, cafe_id)` -> `branches.(id, cafe_id)`)
- `table_number` (`VARCHAR(40)`, unique per `branch_id`), `capacity` (`INT`), `status` (`AVAILABLE | OCCUPIED | RESERVED | MAINTENANCE`), `is_active` (`BOOLEAN`)
- Composite unique key: `@@unique([id, branchId, cafeId])`

### `qr_codes`
- `id` (`UUID`, PK), `cafe_id` (`UUID`), `branch_id` (`UUID`), `table_id` (`UUID`, nullable, composite FK `(table_id, branch_id, cafe_id)` -> `dining_tables.(id, branch_id, cafe_id)`)
- `token` (`VARCHAR(128)`, UNIQUE — 256-bit `base64url` random token), `type` (`TABLE | GENERAL`), `label` (`VARCHAR(100)`), `is_active`, `last_scanned_at`

---

## Phase 6 Tables (Recipes & Inventory)

### `ingredients`
- Branch-scoped inventory item (`cafe_id`, `branch_id`, `name`, `unit`: `GRAM | KG | ML | LITER | PIECE`)
- `on_hand_qty`, `reserved_qty`, `reorder_level` (`DECIMAL(12, 3)`), `cost_per_unit` (`DECIMAL(10, 2)`)
- Computed `available = on_hand_qty - reserved_qty`

### `recipes` & `recipe_items`
- `recipes`: links `product_id` (and optional `variant_id`) to ingredient quantities
- `recipe_items`: `recipe_id`, `ingredient_id`, `quantity` (`DECIMAL(12, 3)`)

### `stock_reservations`, `stock_movements`, `stock_adjustments`, `wastage_records`
- `stock_reservations`: unique `(order_id, ingredient_id)` with status `RESERVED | CONSUMED | RELEASED`
- `stock_movements`: immutable audit ledger (`OPENING | PURCHASE | RESERVATION | RELEASE | CONSUMPTION | ADJUSTMENT_IN | ADJUSTMENT_OUT | WASTAGE`)
- `stock_adjustments`: manual `INCREASE | DECREASE` with mandatory `reason`
- `wastage_records`: manual or post-prep order cancellation wastage

---

## Phase 7 Tables (Customers, Consents & Invoices)

### `customers` & `customer_consents`
- `customers`: `cafe_id`, `full_name`, `phone` (unique per cafe), `email` (unique per cafe), `gstin`, `total_orders`, `total_spent`
- `customer_consents`: `customer_id`, `channel` (`SMS | WHATSAPP | EMAIL`), `purpose` (`MARKETING | RECEIPTS | LOYALTY`), `granted`, `granted_at`, `revoked_at`

### `invoices` & `invoice_items`
- `invoices`: `order_id` (unique), `invoice_number` (unique per cafe), `tax_mode` snapshot, `seller_gstin`, `buyer_gstin`, `subtotal_amount`, `cgst_amount`, `sgst_amount`, `igst_amount`, `total_tax_amount`, `total_amount`
- `invoice_items`: `description`, `hsn_sac_code`, `quantity`, `unit_price`, `tax_rate`, `cgst_amount`, `sgst_amount`, `line_total`

---

## Phases 8 & 9 Tables (Procurement, Finance, RBAC, Employees, Subscriptions & Audit)

### Procurement & Finance
- `suppliers`: `cafe_id`, `name`, `contact_name`, `phone`, `email`, `gstin`, `address`
- `purchase_orders`: `po_number`, `status` (`DRAFT | ORDERED | PARTIALLY_RECEIVED | RECEIVED | CANCELLED`), `total_amount`
- `purchase_items`: `ordered_qty`, `received_qty`, `unit_cost`, `line_total`
- `goods_receipts`: `receipt_number`, `purchase_order_id`, `received_by_id`
- `expenses`: `category` (`RENT | UTILITIES | SALARY | INGREDIENTS | MAINTENANCE | MARKETING | OTHER`), `amount`, `expense_date`, `payment_method`

### RBAC, Employees, Subscriptions & Audit
- `roles`, `permissions` (`VIEW | CREATE | EDIT | DELETE | APPROVE`), `role_permissions`, `user_roles`
- `employees` (optional `user_id`), `attendance` (`PRESENT | ABSENT | HALF_DAY | LEAVE`)
- `subscriptions`: `plan` (`FREE_TRIAL | STARTER | GROWTH | ENTERPRISE`), `status`, `max_branches`, `max_users`, `features` (`JSONB`)
- `audit_logs`: immutable security & mutation audit trail

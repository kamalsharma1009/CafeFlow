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

# CafeFlow — Known Issues & Pending Items

1. **Neon `development` Migration Not Yet Executed:**
   - `server/.env` is intentionally not created yet because Neon `DATABASE_URL` and `DIRECT_URL` credentials are still needed.
   - Once provided, run `npx prisma migrate dev --name init_core_tenancy` and add a SQL partial unique index on `users (cafe_id) WHERE is_primary_owner = true` to enforce single-primary-owner-per-cafe at the database level as well.
2. **Cookie `SameSite` Across Different Dev Ports/Domains:**
   - `localhost:3000` / `localhost:5173` -> `localhost:5000` share the same `localhost` site, so `SameSite=Lax` works in local development. If deployed on separate domains in production (e.g. `app.cafeflow.in` and `api.cafeflow.in`), set `COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true` over HTTPS.
3. **Live Neon Integration Tests:**
   - Current Vitest suite mocks `prisma` for fast offline verification. Real Neon PostgreSQL integration tests should be added/run once `development` branch credentials are configured.

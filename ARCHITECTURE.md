# CafeFlow — Backend Architecture

## Overview
CafeFlow uses a **Modular Monolith** built with **Node.js (JavaScript ES Modules)**, **Express.js**, **Neon PostgreSQL**, and **Prisma ORM**.

### Why a Modular Monolith?
- Critical operations (order creation + recipe stock reservation + payment recording) require **ACID PostgreSQL transactions**.
- Clean domain modules prevent spaghetti code while avoiding microservice deployment and distributed-transaction complexity.

## Module Layering
Every feature module under `server/src/modules/<module>/` follows:
1. **`*.routes.js`**: Route paths, rate limiters, `authenticate`, `tenantContext`, `requireOwner`, `validate`.
2. **`*.validation.js`**: Strict Zod schemas (`z.object(...).strict()`). Rejects unknown fields so client-supplied `cafeId`, `price`, `tax`, or `stock` are never accepted.
3. **`*.controller.js`**: Extracts `req.validated` and `req.auth`, calls service, returns standard JSON envelope (`sendSuccess`). Zero business logic or Prisma queries.
4. **`*.service.js`**: Business logic, Prisma queries, `$transaction` blocks, `AppError` throws.

## Authentication, Cookies, CORS & CSRF Protection
- **Access Token (JWT, 15m):** Sent via `Authorization: Bearer <token>`. Payload includes `sub` (userId), `cafeId`, `branchId`, `isOwner`, `isPrimaryOwner`, `tokenVersion`, and `sid` (RefreshToken session ID).
- **Refresh Token (Opaque, 7d):** Stored as a SHA-256 hash in `refresh_tokens` and sent as an `HttpOnly` cookie (`cafeflow_refresh_token`) scoped to `Path=/api/v1/auth`.
  - `SameSite=Lax` (or `none` + `Secure=true` if frontend is on a separate HTTPS domain).
  - `verifyAllowedOrigin` middleware checks the `Origin` header on cookie-authenticated routes (`/auth/refresh`, `/auth/logout`) against `ALLOWED_ORIGINS`.
- **CORS:** Configured with `credentials: true` and explicit `ALLOWED_ORIGINS` (never `*`).
- **Session Revocation:**
  - `POST /auth/logout`: Revokes the current session's refresh token (identified by the refresh cookie or Bearer `sid`). Does not invalidate other devices or already-issued short-lived access tokens.
  - `POST /auth/logout-all`: Revokes **all** refresh tokens for the user and increments `users.token_version`, which immediately invalidates all active access tokens on the next request.

## Tenant & Branch Isolation
- `req.auth.cafeId` is always derived from the verified user/JWT—never from request bodies or query parameters.
- All cafe-owned queries filter by `cafeId`.
- `User.(branchId, cafeId)` uses a composite foreign key to `Branch.(id, cafeId)` so PostgreSQL itself prevents assigning a branch from another cafe.

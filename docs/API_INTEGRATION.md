# CafeFlow — Frontend API Integration Guide (Phase 1)

## 1. Base Configuration & Environment

The frontend communicates with the Express backend under `/api/v1` using an origin configured in `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

See [client/.env.example](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/.env.example).

### CORS & Cookie Alignment
- Backend CORS (`server/src/app.js`) enables `credentials: true` with explicit `ALLOWED_ORIGINS` (default: `http://localhost:3000,http://localhost:5173`).
- `client/vite.config.js` pins the frontend dev server to `http://localhost:5173` (`strictPort: true`).
- Cookie-authenticated routes (`/auth/refresh`, `/auth/logout`) are checked by `verifyAllowedOrigin` on the backend.
- Axios is configured with `withCredentials: true` so the browser automatically sends the `HttpOnly` refresh cookie (`cafeflow_refresh_token`, scoped to `Path=/api/v1/auth`).

---

## 2. Standard Response & Error Envelopes

### Success Envelope
```json
{
  "success": true,
  "data": {},
  "message": "Success"
}
```

### Error Envelope
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "body.email", "message": "Valid email is required" }
  ]
}
```

[errorNormalizer.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/utils/errorNormalizer.js) normalizes all Axios rejections into a consistent structure (`status`, `message`, `errors`, `fieldErrors`, `isNetworkError`, `isUnauthorized`, `isForbidden`, `isValidationError`), stripping `body.` / `query.` / `params.` prefixes so [errorHandler.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/services/api/errorHandler.js) maps server errors directly onto React Hook Form fields.

---

## 3. Authentication & Token Lifecycle

- **In-memory access token:** [tokenManager.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/utils/tokenManager.js) holds `accessToken` strictly in JavaScript module memory (never `localStorage`, `sessionStorage`, or JS-accessible cookies).
- **Single-flight `401` refresh:** Because the backend rotates refresh tokens on every `POST /auth/refresh` and revokes all user sessions if a rotated token is reused, [axiosClient.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/services/api/axiosClient.js) guarantees only one in-flight `performSingleFlightRefresh()` promise executes at a time. Concurrent `401` responses await that shared promise, receive the new token, and retry once (`_retry = true`).
- **Retry & failure isolation:**
  - `/auth/refresh`, `/auth/login`, and `/auth/register-cafe` never trigger automatic refresh retries.
  - Network/timeout errors (`!error.response`) are surfaced as `isNetworkError: true` and never misclassified as expired sessions.
  - Only `401`/`403` responses from `/auth/refresh` clear local auth state and notify `AuthContext` once (`notifySessionExpired`).

---

## 4. Phase 1 Endpoints Integrated

### Auth ([authService.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/modules/auth/services/authService.js))
| Method & Path | Auth | Notes |
| --- | --- | --- |
| `POST /auth/login` | Public | Returns `{ accessToken, user, cafe, branch }`; sets `HttpOnly` refresh cookie |
| `POST /auth/refresh` | `HttpOnly` cookie | Rotates refresh cookie and returns `{ accessToken, user, cafe, branch }` |
| `POST /auth/logout` | Cookie or Bearer `sid` | Revokes current session; frontend clears memory + TanStack Query cache even if request fails |
| `POST /auth/logout-all` | Bearer | Increments `tokenVersion` and revokes all active sessions |
| `GET /auth/me` | Bearer | Returns `{ user, cafe, branch }` |

### Onboarding ([onboardingService.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/modules/onboarding/services/onboardingService.js))
| Method & Path | Auth | Notes |
| --- | --- | --- |
| `POST /auth/register-cafe` | Public | Atomically creates Cafe, Main Branch (`MAIN`), and Primary Owner (`201`). Blank optional fields are omitted to satisfy strict Zod schemas. Never retried automatically on timeout. |

Confirmed backend enums ([enums.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/constants/enums.js)):
- `businessCategory`: `'CAFE' | 'RESTAURANT' | 'CLOUD_KITCHEN' | 'BAKERY'`
- `operatingStructure`: `'SINGLE_LOCATION' | 'MULTI_BRANCH' | 'CHAIN'`
- `taxMode`: `'NO_GST' | 'GST_REGULAR' | 'GST_COMPOSITION'`

### Cafe Profile ([cafeService.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/modules/settings/services/cafeService.js))
| Method & Path | Auth | Notes |
| --- | --- | --- |
| `GET /cafes/current` | Bearer | Returns `{ cafe }` including `_count: { branches, users }` |
| `PATCH /cafes/current` | Owner (`isOwner`) | Updates `name`, `businessCategory`, `operatingStructure`, `gstin` (`null` to clear), `taxMode`, `timezone` |

### Branches ([branchService.js](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/modules/branches/services/branchService.js))
| Method & Path | Auth | Notes |
| --- | --- | --- |
| `GET /branches` | Bearer | Returns `{ branches: [...] }` (unpaginated) |
| `POST /branches` | Owner (`isOwner`) | Creates branch (`code` uppercase `/^[A-Z0-9_-]{2,30}$/`) |
| `GET /branches/:branchId` | Bearer | Returns `{ branch }` scoped to authenticated `cafeId` |
| `PATCH /branches/:branchId` | Owner (`isOwner`) | Updates `name`, `phone`, `address`, `city`, `state`, `pincode`, `isActive` (`isMain` branch cannot be deactivated; `code` is immutable) |

### Phase 1 Branch Switching Note
The backend currently associates each user with a single `branchId` on the JWT and does not expose a session branch-switching endpoint. Accordingly, [BranchContext.jsx](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/context/BranchContext.jsx) and [BranchSwitcher.jsx](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/layouts/OwnerLayout/BranchSwitcher.jsx) manage a local UI viewing context populated from `GET /branches` without inventing unapproved request headers or query parameters.

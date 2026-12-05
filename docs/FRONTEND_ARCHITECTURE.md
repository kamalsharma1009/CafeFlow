# CafeFlow — Frontend Architecture (Phase 1)

## 1. Overview
The CafeFlow frontend is a JavaScript (ES Modules) **React + Vite** single-page application located in `client/`, designed for Indian cafes, restaurants, cloud kitchens, and multi-branch chains.

- **Core Stack:** React 18, Vite, Tailwind CSS, React Router DOM, TanStack Query, Axios, React Hook Form, Zod, Lucide React.
- **Quality & Testing Stack:** ESLint 9, Vitest, React Testing Library, jsdom, Playwright.

---

## 2. Folder Structure

```text
client/
├── e2e/                         # Playwright E2E specs and mock API router
├── src/
│   ├── components/
│   │   ├── guards/              # ProtectedRoute, PublicOnlyRoute, OwnerRoute
│   │   └── ui/                  # Reusable accessible design-system primitives
│   ├── constants/               # Backend-confirmed enums & sidebar navigation config
│   ├── context/                 # AuthContext, BranchContext, ThemeContext, ToastContext, UiModeContext
│   ├── hooks/                   # Consumer hooks (useAuth, useBranch, useTheme, useToast, useUiMode)
│   ├── layouts/
│   │   ├── PublicLayout.jsx     # Shell for /login, /register, /forgot-password
│   │   └── OwnerLayout/         # Responsive Sidebar, MobileNavigation, Header, BranchSwitcher, UserMenu
│   ├── modules/
│   │   ├── auth/                # LoginPage, ForgotPasswordPage, authSchemas, authService
│   │   ├── onboarding/          # 4-step RegisterCafePage, StepIndicator, onboardingSchemas, onboardingService
│   │   ├── settings/            # CafeProfilePage, SettingsPage, cafeSchemas, cafeService
│   │   └── branches/            # BranchesPage, BranchDetailPage, Create/Edit modals, branchSchemas, branchService
│   ├── pages/                   # AppHomePage, PlaceholderModulePage (Phase 2+), NotFoundPage
│   ├── routes/                  # AppRouter.jsx
│   ├── services/api/            # axiosClient.js, errorHandler.js
│   ├── styles/                  # index.css (CSS variables & Tailwind layers)
│   ├── test/                    # Vitest setup (jest-dom + Node 26 storage polyfill)
│   └── utils/                   # tokenManager.js, errorNormalizer.js, formatters.js, cn.js
```

---

## 3. State Management Boundaries

1. **Server State (TanStack Query):**
   - `['cafe', 'current']` (`CafeProfilePage`)
   - `['branches']` (`BranchesPage` and `BranchContext`)
   - `['branch', branchId]` (`BranchDetailPage`)
   - Mutations invalidate affected queries and synchronize `AuthContext` (`cafe` / `branch`) when shared header state changes.
   - `logout()` and `logoutAll()` call `queryClient.clear()` to purge cached tenant data immediately.
2. **Global App State (React Context):**
   - `AuthContext`: startup refresh initialization, in-memory session hydration, login/register/logout/logoutAll actions, and startup network-error tracking.
   - `BranchContext`: current cafe, assigned branch, available branches, and local Phase 1 branch selection.
   - `UiModeContext`: Simple Mode vs. Advanced Mode toggle (defaults from `cafe.operatingStructure`).
   - `ThemeContext` & `ToastContext`: light/dark theme class toggling and accessible notifications.

---

## 4. Routing & Phase 1 Scope Enforcement

- **Public Routes (`PublicOnlyRoute`):** `/login`, `/register`, `/forgot-password` (explicitly marks password reset unavailable until backend support exists). Authenticated users are redirected to `/app` or their preserved destination.
- **Protected Routes (`ProtectedRoute`):** `/app`, `/app/cafe`, `/app/branches`, `/app/branches/:branchId`, `/app/settings`.
  - Blocks rendering while `isInitializing` is true.
  - Distinguishes temporary startup network errors (`ErrorState` with Retry) from `401` unauthenticated redirects.
- **Future Modules (`PlaceholderModulePage`):** `/app/dashboard`, `/app/menu`, `/app/pos`, `/app/orders`, `/app/tables`, `/app/customers`, `/app/reports`, `/app/inventory`, `/app/recipes`, `/app/suppliers`, `/app/finance` are clearly labeled with phase badges in the sidebar and render an explicit "not part of Phase 1" notice rather than fake data.

---

## 5. Design System & Accessibility

- Brand palette via CSS custom properties in [index.css](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/styles/index.css): Forest Green (`#243D32`), Caramel (`#C58B55`), Cream (`#F7F5F0`), Charcoal (`#292D2A`), White (`#FFFFFF`), Border (`#E8E5DE`), plus warm dark-theme tokens (`.dark`).
- Accessible primitives (`Input`, `Select`, `Dialog`, `Dropdown`, `ToastContainer`, `MobileNavigation`) support keyboard navigation, `Escape` closing, `aria-invalid`, `aria-describedby`, and `role="alert"` / `aria-live="polite"` announcements.

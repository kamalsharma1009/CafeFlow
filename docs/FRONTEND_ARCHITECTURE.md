# CafeFlow — Frontend Architecture (Phases 1–10)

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
│   │   ├── settings/            # CafeProfilePage, SettingsPage, SubscriptionSection, cafeSchemas, cafeService, subscriptionService
│   │   ├── branches/            # BranchesPage, BranchDetailPage, Create/Edit modals, branchSchemas, branchService
│   │   ├── menu/                # CategoriesPage, ProductsPage, VariantsManagerModal, AddonsTab, FoodTypeBadge
│   │   ├── orders/              # PosTerminalPage, OrdersPage, OrderDetailModal, PaymentModal, ItemOptionsModal
│   │   ├── tables/              # TablesAndQrPage, QrPreviewModal, GuestQrMenuPage (/m/:token)
│   │   ├── kitchen/             # KitchenDisplayPage (Socket.IO real-time FIFO KDS board)
│   │   ├── inventory/           # InventoryPage, RecipesPage
│   │   ├── customers/           # CustomersPage (CRM + consent matrix)
│   │   ├── reports/             # DashboardPage, ReportsPage (Sales, Top Products, GST Invoices & PDF)
│   │   ├── suppliers/           # SuppliersAndPurchasesPage, SupplierFormModal, PurchaseOrderModal, ReceiveGoodsModal
│   │   ├── finance/             # FinancePage, ExpenseFormModal
│   │   └── users/               # EmployeesPage, RolesPage, EmployeeFormModal, AttendanceModal, AssignRolesModal
│   ├── pages/                   # AppHomePage, NotFoundPage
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

## 4. Routing & Scope

- **Public Routes (`PublicOnlyRoute` & Public QR):** `/login`, `/register`, `/forgot-password` (explicitly marks password reset unavailable until backend support exists), and unauthenticated guest QR ordering `/m/:token`. Authenticated users on auth routes are redirected to `/app` or their preserved destination.
- **Protected Routes (`ProtectedRoute`):** `/app` (`AppHomePage`), `/app/dashboard`, `/app/pos`, `/app/orders`, `/app/kds`, `/app/tables`, `/app/menu`, `/app/inventory`, `/app/recipes`, `/app/customers`, `/app/reports`, `/app/suppliers`, `/app/finance`, `/app/employees`, `/app/roles`, `/app/cafe`, `/app/branches`, `/app/branches/:branchId`, `/app/settings`.
  - Blocks rendering while `isInitializing` is true.
  - Distinguishes temporary startup network errors (`ErrorState` with Retry) from `401` unauthenticated redirects.

---

## 5. Design System & Accessibility

- Brand palette via CSS custom properties in [index.css](file:///c:/Users/hp/OneDrive/Desktop/CafeFlow/client/src/styles/index.css): Forest Green (`#243D32`), Caramel (`#C58B55`), Cream (`#F7F5F0`), Charcoal (`#292D2A`), White (`#FFFFFF`), Border (`#E8E5DE`), plus warm dark-theme tokens (`.dark`).
- Accessible primitives (`Input`, `Select`, `Dialog`, `Dropdown`, `ToastContainer`, `MobileNavigation`) support keyboard navigation, `Escape` closing, `aria-invalid`, `aria-describedby`, and `role="alert"` / `aria-live="polite"` announcements.

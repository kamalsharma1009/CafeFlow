import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/guards/ProtectedRoute.jsx';
import { PublicOnlyRoute } from '../components/guards/PublicOnlyRoute.jsx';
import { OwnerLayout } from '../layouts/OwnerLayout/OwnerLayout.jsx';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { ForgotPasswordPage } from '../modules/auth/pages/ForgotPasswordPage.jsx';
import { LoginPage } from '../modules/auth/pages/LoginPage.jsx';
import { BranchDetailPage } from '../modules/branches/pages/BranchDetailPage.jsx';
import { BranchesPage } from '../modules/branches/pages/BranchesPage.jsx';
import { RegisterCafePage } from '../modules/onboarding/pages/RegisterCafePage.jsx';
import { CafeProfilePage } from '../modules/settings/pages/CafeProfilePage.jsx';
import { SettingsPage } from '../modules/settings/pages/SettingsPage.jsx';
import { AppHomePage } from '../pages/AppHomePage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';
import { PlaceholderModulePage } from '../pages/PlaceholderModulePage.jsx';

/**
 * Central application router defining public, protected, and placeholder routes.
 */
export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/app" replace />} />

      {/* Public routes: redirect away when already authenticated */}
      <Route element={<PublicOnlyRoute />}>
        <Route element={<PublicLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterCafePage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      {/* Protected owner/staff workspace routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<OwnerLayout />}>
          <Route index element={<AppHomePage />} />
          <Route path="cafe" element={<CafeProfilePage />} />
          <Route path="branches" element={<BranchesPage />} />
          <Route path="branches/:branchId" element={<BranchDetailPage />} />
          <Route path="settings" element={<SettingsPage />} />

          {/* Future Phase 2+ placeholder routes (explicitly marked unavailable) */}
          <Route
            path="dashboard"
            element={<PlaceholderModulePage title="Dashboard Analytics" phaseLabel="Phase 2" />}
          />
          <Route
            path="menu"
            element={<PlaceholderModulePage title="Menu & Categories" phaseLabel="Phase 2" />}
          />
          <Route
            path="pos"
            element={<PlaceholderModulePage title="POS Billing" phaseLabel="Phase 3" />}
          />
          <Route
            path="orders"
            element={<PlaceholderModulePage title="Orders" phaseLabel="Phase 3" />}
          />
          <Route
            path="tables"
            element={<PlaceholderModulePage title="Tables & QR Ordering" phaseLabel="Phase 4" />}
          />
          <Route
            path="inventory"
            element={<PlaceholderModulePage title="Inventory Management" phaseLabel="Phase 6" />}
          />
          <Route
            path="recipes"
            element={<PlaceholderModulePage title="Recipes & Costing" phaseLabel="Phase 6" />}
          />
          <Route
            path="suppliers"
            element={<PlaceholderModulePage title="Suppliers" phaseLabel="Planned" />}
          />
          <Route
            path="customers"
            element={<PlaceholderModulePage title="Customers" phaseLabel="Planned" />}
          />
          <Route
            path="finance"
            element={<PlaceholderModulePage title="Finance & Accounting" phaseLabel="Planned" />}
          />
          <Route
            path="reports"
            element={<PlaceholderModulePage title="Reports" phaseLabel="Planned" />}
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

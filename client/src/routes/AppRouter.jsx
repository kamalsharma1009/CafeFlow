import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/guards/ProtectedRoute.jsx';
import { PublicOnlyRoute } from '../components/guards/PublicOnlyRoute.jsx';
import { OwnerLayout } from '../layouts/OwnerLayout/OwnerLayout.jsx';
import { PublicLayout } from '../layouts/PublicLayout.jsx';
import { ForgotPasswordPage } from '../modules/auth/pages/ForgotPasswordPage.jsx';
import { LoginPage } from '../modules/auth/pages/LoginPage.jsx';
import { BranchDetailPage } from '../modules/branches/pages/BranchDetailPage.jsx';
import { BranchesPage } from '../modules/branches/pages/BranchesPage.jsx';
import { CustomersPage } from '../modules/customers/pages/CustomersPage.jsx';
import { FinancePage } from '../modules/finance/pages/FinancePage.jsx';
import { InventoryPage } from '../modules/inventory/pages/InventoryPage.jsx';
import { KitchenDisplayPage } from '../modules/kitchen/pages/KitchenDisplayPage.jsx';
import { CategoriesPage } from '../modules/menu/pages/CategoriesPage.jsx';
import { ProductsPage } from '../modules/menu/pages/ProductsPage.jsx';
import { OrdersPage } from '../modules/orders/pages/OrdersPage.jsx';
import { PosTerminalPage } from '../modules/orders/pages/PosTerminalPage.jsx';
import { RegisterCafePage } from '../modules/onboarding/pages/RegisterCafePage.jsx';
import { RecipesPage } from '../modules/recipes/pages/RecipesPage.jsx';
import { DashboardPage } from '../modules/reports/pages/DashboardPage.jsx';
import { ReportsPage } from '../modules/reports/pages/ReportsPage.jsx';
import { SuppliersAndPurchasesPage } from '../modules/suppliers/pages/SuppliersAndPurchasesPage.jsx';
import { GuestQrMenuPage } from '../modules/tables/pages/GuestQrMenuPage.jsx';
import { TablesAndQrPage } from '../modules/tables/pages/TablesAndQrPage.jsx';
import { CafeProfilePage } from '../modules/settings/pages/CafeProfilePage.jsx';
import { SettingsPage } from '../modules/settings/pages/SettingsPage.jsx';
import { EmployeesPage } from '../modules/users/pages/EmployeesPage.jsx';
import { RolesPage } from '../modules/users/pages/RolesPage.jsx';
import { AppHomePage } from '../pages/AppHomePage.jsx';
import { LandingPage } from '../modules/landing/pages/LandingPage.jsx';
import { NotFoundPage } from '../pages/NotFoundPage.jsx';

/**
 * Central application router defining public, protected, and placeholder routes.
 */
export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/m/:token" element={<GuestQrMenuPage />} />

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
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="menu" element={<ProductsPage />} />
          <Route path="pos" element={<PosTerminalPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="kitchen" element={<KitchenDisplayPage />} />
          <Route path="tables" element={<TablesAndQrPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="recipes" element={<RecipesPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="suppliers" element={<SuppliersAndPurchasesPage />} />
          <Route path="finance" element={<FinancePage />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

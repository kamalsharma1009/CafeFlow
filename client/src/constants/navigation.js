import {
  BarChart3,
  BookOpen,
  Building2,
  ChefHat,
  ClipboardList,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

/**
 * Active workspace navigation items (Phases 1–3).
 */
export const PHASE1_NAV_ITEMS = [
  {
    key: 'overview',
    label: 'Workspace Home',
    to: '/app',
    icon: LayoutDashboard,
    end: true,
  },
  {
    key: 'dashboard',
    label: 'Dashboard',
    to: '/app/dashboard',
    icon: BarChart3,
  },
  {
    key: 'pos',
    label: 'POS Billing',
    to: '/app/pos',
    icon: ShoppingBag,
  },
  {
    key: 'orders',
    label: 'Orders',
    to: '/app/orders',
    icon: ClipboardList,
  },
  {
    key: 'kitchen',
    label: 'Kitchen (KDS)',
    to: '/app/kitchen',
    icon: ChefHat,
  },
  {
    key: 'categories',
    label: 'Categories',
    to: '/app/categories',
    icon: FolderTree,
  },
  {
    key: 'menu',
    label: 'Menu & Products',
    to: '/app/menu',
    icon: UtensilsCrossed,
  },
  {
    key: 'tables',
    label: 'Tables & QR',
    to: '/app/tables',
    icon: Store,
  },
  {
    key: 'customers',
    label: 'Customers',
    to: '/app/customers',
    icon: Users,
  },
  {
    key: 'employees',
    label: 'Employees',
    to: '/app/employees',
    icon: Users,
  },
  {
    key: 'roles',
    label: 'Roles & Permissions',
    to: '/app/roles',
    icon: Shield,
  },
  {
    key: 'reports',
    label: 'Reports & Invoices',
    to: '/app/reports',
    icon: BarChart3,
  },
  {
    key: 'cafe',
    label: 'Cafe Profile',
    to: '/app/cafe',
    icon: Store,
  },
  {
    key: 'branches',
    label: 'Branches',
    to: '/app/branches',
    icon: Building2,
  },
  {
    key: 'settings',
    label: 'Settings',
    to: '/app/settings',
    icon: Settings,
  },
];

/**
 * Future modules visible in both Simple and Advanced modes (marked unavailable until implemented).
 */
export const UPCOMING_STANDARD_ITEMS = [];

/**
 * Active modules shown when Advanced Mode is enabled.
 */
export const ACTIVE_ADVANCED_ITEMS = [
  {
    key: 'inventory',
    label: 'Inventory',
    to: '/app/inventory',
    icon: Package,
  },
  {
    key: 'recipes',
    label: 'Recipes',
    to: '/app/recipes',
    icon: BookOpen,
  },
  {
    key: 'suppliers',
    label: 'Suppliers & POs',
    to: '/app/suppliers',
    icon: Truck,
  },
  {
    key: 'finance',
    label: 'Finance & Expenses',
    to: '/app/finance',
    icon: CreditCard,
  },
];

/**
 * Future modules shown when Advanced Mode is enabled.
 */
export const UPCOMING_ADVANCED_ITEMS = [];

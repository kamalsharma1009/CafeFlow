import {
  BarChart3,
  BookOpen,
  Building2,
  ChefHat,
  ClipboardList,
  Coffee,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  Package,
  QrCode,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

/**
 * Grouped domain navigation for the CafeFlow Owner & Staff Workspace.
 */
export const NAV_GROUPS = [
  {
    id: 'workspace',
    label: 'Workspace',
    items: [
      { key: 'overview', label: 'Workspace Home', to: '/app', icon: LayoutDashboard, end: true },
      { key: 'dashboard', label: 'Dashboard', to: '/app/dashboard', icon: BarChart3 },
      { key: 'pos', label: 'POS Billing', to: '/app/pos', icon: ShoppingBag },
      { key: 'orders', label: 'Orders', to: '/app/orders', icon: ClipboardList },
      { key: 'tables', label: 'Tables & QR', to: '/app/tables', icon: QrCode },
    ],
  },
  {
    id: 'catalog',
    label: 'Catalog',
    items: [
      { key: 'categories', label: 'Categories', to: '/app/categories', icon: FolderTree },
      { key: 'menu', label: 'Menu & Products', to: '/app/menu', icon: UtensilsCrossed },
    ],
  },
  {
    id: 'operations',
    label: 'Operations',
    items: [
      { key: 'kitchen', label: 'Kitchen (KDS)', to: '/app/kitchen', icon: ChefHat },
      { key: 'inventory', label: 'Inventory', to: '/app/inventory', icon: Package, advanced: true },
      { key: 'recipes', label: 'Recipes', to: '/app/recipes', icon: BookOpen, advanced: true },
      { key: 'suppliers', label: 'Suppliers & POs', to: '/app/suppliers', icon: Truck, advanced: true },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    items: [{ key: 'customers', label: 'Customers', to: '/app/customers', icon: Users }],
  },
  {
    id: 'business',
    label: 'Business',
    items: [
      { key: 'finance', label: 'Finance & Expenses', to: '/app/finance', icon: CreditCard, advanced: true },
      { key: 'reports', label: 'Reports & Invoices', to: '/app/reports', icon: BarChart3 },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    items: [
      { key: 'employees', label: 'Employees', to: '/app/employees', icon: Users },
      { key: 'roles', label: 'Roles & Permissions', to: '/app/roles', icon: Shield },
      { key: 'cafe', label: 'Cafe Profile', to: '/app/cafe', icon: Store },
      { key: 'branches', label: 'Branches', to: '/app/branches', icon: Building2 },
      { key: 'settings', label: 'Settings', to: '/app/settings', icon: Settings },
    ],
  },
];

export const ROUTE_TITLES = {
  '/app': 'Workspace Home',
  '/app/dashboard': 'Dashboard',
  '/app/pos': 'POS Terminal',
  '/app/orders': 'Order Management',
  '/app/tables': 'Tables & QR Ordering',
  '/app/categories': 'Categories',
  '/app/menu': 'Menu & Products',
  '/app/kitchen': 'Kitchen Display (KDS)',
  '/app/inventory': 'Inventory',
  '/app/recipes': 'Recipes',
  '/app/suppliers': 'Suppliers & Purchases',
  '/app/customers': 'Customers CRM',
  '/app/finance': 'Finance & Expenses',
  '/app/reports': 'Reports & GST Invoices',
  '/app/employees': 'Employees & Attendance',
  '/app/roles': 'Roles & Permissions',
  '/app/cafe': 'Cafe Profile',
  '/app/branches': 'Branches',
  '/app/settings': 'Settings',
};

export const BRAND_ICON = Coffee;

// Backwards-compatible exports
export const PHASE1_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items.filter((i) => !i.advanced));
export const ACTIVE_ADVANCED_ITEMS = NAV_GROUPS.flatMap((g) => g.items.filter((i) => i.advanced));
export const UPCOMING_STANDARD_ITEMS = [];
export const UPCOMING_ADVANCED_ITEMS = [];

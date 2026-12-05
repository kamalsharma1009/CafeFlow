import {
  BarChart3,
  BookOpen,
  Building2,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingBag,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

/**
 * Phase 1 active workspace navigation items.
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
 * Future modules visible in both Simple and Advanced modes (marked unavailable in Phase 1).
 */
export const UPCOMING_STANDARD_ITEMS = [
  {
    key: 'dashboard',
    label: 'Dashboard Analytics',
    to: '/app/dashboard',
    icon: BarChart3,
    phaseLabel: 'Phase 2',
  },
  {
    key: 'pos',
    label: 'POS Billing',
    to: '/app/pos',
    icon: ShoppingBag,
    phaseLabel: 'Phase 3',
  },
  {
    key: 'orders',
    label: 'Orders',
    to: '/app/orders',
    icon: ClipboardList,
    phaseLabel: 'Phase 3',
  },
  {
    key: 'menu',
    label: 'Menu',
    to: '/app/menu',
    icon: UtensilsCrossed,
    phaseLabel: 'Phase 2',
  },
  {
    key: 'tables',
    label: 'Tables & QR',
    to: '/app/tables',
    icon: Store,
    phaseLabel: 'Phase 4',
  },
  {
    key: 'customers',
    label: 'Customers',
    to: '/app/customers',
    icon: Users,
    phaseLabel: 'Planned',
  },
  {
    key: 'reports',
    label: 'Reports',
    to: '/app/reports',
    icon: BarChart3,
    phaseLabel: 'Planned',
  },
];

/**
 * Future modules shown when Advanced Mode is enabled.
 */
export const UPCOMING_ADVANCED_ITEMS = [
  {
    key: 'inventory',
    label: 'Inventory',
    to: '/app/inventory',
    icon: Package,
    phaseLabel: 'Phase 6',
  },
  {
    key: 'recipes',
    label: 'Recipes',
    to: '/app/recipes',
    icon: BookOpen,
    phaseLabel: 'Phase 6',
  },
  {
    key: 'suppliers',
    label: 'Suppliers',
    to: '/app/suppliers',
    icon: Truck,
    phaseLabel: 'Planned',
  },
  {
    key: 'finance',
    label: 'Finance',
    to: '/app/finance',
    icon: CreditCard,
    phaseLabel: 'Planned',
  },
];

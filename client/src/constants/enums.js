/**
 * Backend-confirmed enum definitions for CafeFlow Phase 1.
 * Values mirror server/prisma/schema.prisma and server validation schemas.
 */

/** @type {ReadonlyArray<{ value: 'CAFE' | 'RESTAURANT' | 'CLOUD_KITCHEN' | 'BAKERY', label: string, description: string }>} */
export const BUSINESS_CATEGORIES = [
  {
    value: 'CAFE',
    label: 'Cafe & Coffee Shop',
    description: 'Specialty coffee bars, tea houses, and quick-service cafes.',
  },
  {
    value: 'RESTAURANT',
    label: 'Restaurant',
    description: 'Full-service dining, casual dining, or QSR outlets.',
  },
  {
    value: 'CLOUD_KITCHEN',
    label: 'Cloud Kitchen',
    description: 'Delivery-first kitchen brands and virtual storefronts.',
  },
  {
    value: 'BAKERY',
    label: 'Bakery & Patisserie',
    description: 'Artisanal bakeries, dessert counters, and cake studios.',
  },
];

/** @type {ReadonlyArray<{ value: 'SINGLE_LOCATION' | 'MULTI_BRANCH' | 'CHAIN', label: string, description: string }>} */
export const OPERATING_STRUCTURES = [
  {
    value: 'SINGLE_LOCATION',
    label: 'Single Location',
    description: 'One flagship cafe or restaurant managed from a unified workspace.',
  },
  {
    value: 'MULTI_BRANCH',
    label: 'Multi-Branch',
    description: '2 to 10 outlets sharing menus, staff, and centralized oversight.',
  },
  {
    value: 'CHAIN',
    label: 'Restaurant Chain',
    description: 'Large multi-city or franchise brand requiring advanced controls.',
  },
];

/** @type {ReadonlyArray<{ value: 'NO_GST' | 'GST_REGULAR' | 'GST_COMPOSITION', label: string, description: string }>} */
export const TAX_MODES = [
  {
    value: 'NO_GST',
    label: 'No GST',
    description: 'Business is not GST-registered.',
  },
  {
    value: 'GST_REGULAR',
    label: 'GST Regular',
    description: 'Standard GST invoicing with item-level tax slabs.',
  },
  {
    value: 'GST_COMPOSITION',
    label: 'GST Composition',
    description: 'Composition scheme dealer (cannot charge GST separately on bills).',
  },
];

/** @type {ReadonlyArray<{ value: string, label: string }>} */
export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+05:30)' },
];

/** @type {ReadonlyArray<{ value: 'VEG' | 'NON_VEG' | 'EGG' | 'VEGAN', label: string }>} */
export const FOOD_TYPES = [
  { value: 'VEG', label: 'Veg' },
  { value: 'NON_VEG', label: 'Non-Veg' },
  { value: 'EGG', label: 'Egg' },
  { value: 'VEGAN', label: 'Vegan' },
];

export const ORDER_SOURCES = [
  { value: 'POS', label: 'POS' },
  { value: 'QR', label: 'QR Menu' },
  { value: 'ONLINE', label: 'Online' },
];

export const ORDER_TYPES = [
  { value: 'DINE_IN', label: 'Dine-In' },
  { value: 'TAKEAWAY', label: 'Takeaway' },
  { value: 'DELIVERY', label: 'Delivery' },
];

export const ORDER_STATUSES = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'ACCEPTED', label: 'Accepted' },
  { value: 'PREPARING', label: 'Preparing' },
  { value: 'READY', label: 'Ready' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const PAYMENT_STATUSES = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REFUNDED', label: 'Refunded' },
  { value: 'PARTIALLY_REFUNDED', label: 'Partially Refunded' },
];

export const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'ONLINE', label: 'Online Gateway' },
];

export const PAYMENT_PROVIDERS = [
  { value: 'CASH', label: 'Cash Drawer' },
  { value: 'UPI', label: 'UPI Direct' },
  { value: 'CARD', label: 'Card Terminal' },
  { value: 'RAZORPAY', label: 'Razorpay' },
  { value: 'CASHFREE', label: 'Cashfree' },
];

export const ALLOWED_ORDER_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export const TABLE_STATUSES = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OCCUPIED', label: 'Occupied' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
];

export const QR_TYPES = [
  { value: 'TABLE', label: 'Table QR (Dine-In)' },
  { value: 'GENERAL', label: 'General Counter QR' },
];

export const INGREDIENT_UNITS = [
  { value: 'GRAM', label: 'Grams (g)' },
  { value: 'KG', label: 'Kilograms (kg)' },
  { value: 'ML', label: 'Milliliters (ml)' },
  { value: 'LITER', label: 'Liters (L)' },
  { value: 'PIECE', label: 'Pieces (pcs)' },
];

export const STOCK_ADJUSTMENT_TYPES = [
  { value: 'INCREASE', label: 'Increase Stock (+)' },
  { value: 'DECREASE', label: 'Decrease Stock (-)' },
];

export const EXPENSE_CATEGORIES = [
  { value: 'RENT', label: 'Rent' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'SALARY', label: 'Salary & Payroll' },
  { value: 'INGREDIENTS', label: 'Ingredients & Supplies' },
  { value: 'MAINTENANCE', label: 'Maintenance & Repairs' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'OTHER', label: 'Other' },
];

export const EXPENSE_PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'UPI', label: 'UPI' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
];

export const PERMISSION_ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE', 'APPROVE'];

export const PERMISSION_RESOURCES = [
  'orders',
  'menu',
  'inventory',
  'finance',
  'employees',
  'reports',
];

export const ATTENDANCE_STATUSES = [
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'HALF_DAY', label: 'Half Day' },
  { value: 'LEAVE', label: 'Leave' },
];

export const SUBSCRIPTION_PLANS = [
  { value: 'FREE_TRIAL', label: 'Free Trial' },
  { value: 'STARTER', label: 'Starter' },
  { value: 'GROWTH', label: 'Growth' },
  { value: 'ENTERPRISE', label: 'Enterprise' },
];

/**
 * Helper to look up a human-readable label for a backend enum value.
 * @param {ReadonlyArray<{ value: string, label: string }>} options
 * @param {string | null | undefined} value
 * @returns {string}
 */
export function getEnumLabel(options, value) {
  if (!value) return '—';
  const match = options.find((item) => item.value === value);
  return match ? match.label : value;
}

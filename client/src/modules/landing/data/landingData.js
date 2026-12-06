import {
  BarChart3,
  BookOpen,
  Building2,
  ChefHat,
  ClipboardList,
  Coffee,
  CreditCard,
  Croissant,
  Flame,
  LayoutDashboard,
  Package,
  QrCode,
  Receipt,
  ShoppingBag,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

export const SHOWCASE_MODULES = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    title: 'Real-Time Hospitality Command Center',
    description:
      'Monitor daily orders, gross revenue, collected payments, active tables, and low-stock ingredient alerts from one unified view.',
    highlights: ['Daily order & payment breakdown', 'Low-stock threshold alerts', 'Branch-scoped filtering'],
  },
  {
    id: 'pos',
    label: 'Point of Sale',
    icon: ShoppingBag,
    title: 'High-Speed Counter POS & Split Billing',
    description:
      'Tap category cards, customize variants and add-ons, assign dining tables, and settle via Cash, UPI, Card, or Online split payments.',
    highlights: ['Server-authoritative GST calculation', 'Idempotent checkout protection', 'Instant PDF receipt generation'],
  },
  {
    id: 'orders',
    label: 'Order Management',
    icon: ClipboardList,
    title: 'Centralized Multi-Channel Order Engine',
    description:
      'Unify POS, Table QR, and Online orders with full status history, historical item snapshots, and partial or full refunds.',
    highlights: ['PENDING → ACCEPTED → PREPARING → READY', 'Complete status audit trail', 'Razorpay & Cashfree webhooks'],
  },
  {
    id: 'menu',
    label: 'Menu Management',
    icon: UtensilsCrossed,
    title: 'Flexible Categories, Variants & Add-ons',
    description:
      'Configure Veg, Non-Veg, Egg, and Vegan badges, HSN/SAC tax rates, size variants, and global or product-specific add-ons.',
    highlights: ['Inline variant pricing', 'Instant item availability toggle', 'Shared across POS and QR menu'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Package,
    title: 'Concurrency-Safe Recipe Stock Engine',
    description:
      'Track On-Hand, Reserved, and Available stock down to grams and milliliters with immutable stock movement ledgers.',
    highlights: ['Automatic reservation on accept', 'Atomic deduction on ready', 'Adjustments, wastage & PO inward'],
  },
  {
    id: 'kds',
    label: 'Kitchen Display System',
    icon: ChefHat,
    title: 'High-Contrast Real-Time Kitchen Board',
    description:
      'Stream incoming orders FIFO over Socket.IO to a dark operational display with elapsed timers and one-tap stage updates.',
    highlights: ['Authorized Socket.IO rooms', 'Configurable sound alerts', 'Pre-prep & post-prep cancel handling'],
  },
];

export const TRADITIONAL_PAIN_POINTS = [
  'Disconnected billing tools that do not talk to kitchen or stock',
  'Manual stock tracking leading to unexpected ingredient runouts',
  'Confusing paper tickets and missed customizations during rush hour',
  'Fragmented business information across branches and spreadsheets',
  'Repetitive administrative work reconciling GST and daily cash',
];

export const CAFEFLOW_SOLUTIONS = [
  'Connected POS, Table QR, and Online ordering in one engine',
  'Automatic recipe-based stock reservation and atomic deduction',
  'Live Socket.IO kitchen tickets with clear status progression',
  'Centralized multi-branch visibility with strict tenant isolation',
  'Automated CGST/SGST PDF invoices, expenses, and sales reports',
];

export const PLATFORM_FEATURES = [
  {
    num: '01',
    icon: CreditCard,
    title: 'Smart POS & Billing',
    description: 'Fast 3-zone counter billing with split Cash, UPI, Card, Razorpay, and Cashfree settlement.',
    span: 'lg:col-span-2',
    interactiveTag: 'Split Payments & GST Ready',
  },
  {
    num: '02',
    icon: ClipboardList,
    title: 'Order Management',
    description: 'One central order engine for POS, QR, and Online with full state history and refunds.',
    span: 'lg:col-span-1',
  },
  {
    num: '03',
    icon: QrCode,
    title: 'Digital QR Ordering',
    description: '256-bit unguessable table & general QR tokens with instant rotation and guest checkout.',
    span: 'lg:col-span-1',
  },
  {
    num: '04',
    icon: ChefHat,
    title: 'Kitchen Display System',
    description: 'Dark high-contrast FIFO KDS synchronized in real time via Socket.IO WebSockets.',
    span: 'lg:col-span-2',
    interactiveTag: 'Real-Time Socket.IO Sync',
  },
  {
    num: '05',
    icon: UtensilsCrossed,
    title: 'Menu & Product Management',
    description: 'Categories, size variants, add-ons, food-type indicators, and HSN/SAC tax rules.',
    span: 'lg:col-span-1',
  },
  {
    num: '06',
    icon: Package,
    title: 'Inventory Management',
    description: 'On-hand, reserved, and available stock tracking with low-stock alerts and movement ledgers.',
    span: 'lg:col-span-1',
  },
  {
    num: '07',
    icon: BookOpen,
    title: 'Recipe & Ingredient Tracking',
    description: 'Map exact ingredient quantities per product or variant to prevent overselling.',
    span: 'lg:col-span-1',
  },
  {
    num: '08',
    icon: Users,
    title: 'Customer Management',
    description: 'Auto-synced POS & QR customer profiles, order spend history, and channel consent records.',
    span: 'lg:col-span-1',
  },
  {
    num: '09',
    icon: Receipt,
    title: 'Finance & Expenses',
    description: 'Track rent, utilities, salaries, and procurement expenses alongside PDF GST invoices.',
    span: 'lg:col-span-1',
  },
  {
    num: '10',
    icon: Building2,
    title: 'Multi-Branch Management',
    description: 'Operate independent outlets or regional chains under one isolated tenant account.',
    span: 'lg:col-span-1',
  },
  {
    num: '11',
    icon: BarChart3,
    title: 'Business Analytics',
    description: 'Daily summaries, channel breakdowns, payment method totals, and top-selling items.',
    span: 'lg:col-span-1',
  },
  {
    num: '12',
    icon: Truck,
    title: 'Employee & Procurement',
    description: 'Role-based permissions, attendance tracking, suppliers, purchase orders, and goods receipts.',
    span: 'lg:col-span-1',
  },
];

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Customer discovers the menu',
    detail: 'Guests scan a table QR or walk up to the counter to browse live items, variants, and add-ons.',
    badge: 'Menu & QR',
  },
  {
    step: '02',
    title: 'Customer places an order',
    detail: 'Backend validates item availability, computes exact GST, and creates an idempotent order record.',
    badge: 'Central Order Engine',
  },
  {
    step: '03',
    title: 'Order reaches POS and kitchen',
    detail: 'Socket.IO broadcasts the ticket immediately to the authorized branch and kitchen rooms.',
    badge: 'Socket.IO Live',
  },
  {
    step: '04',
    title: 'Kitchen prepares the order',
    detail: 'Accepting the order reserves recipe ingredients atomically so concurrent counters never oversell.',
    badge: 'Stock Reserved',
  },
  {
    step: '05',
    title: 'Order is completed',
    detail: 'Marking Ready deducts reserved stock from on-hand balances and notifies the counter.',
    badge: 'KDS Ready',
  },
  {
    step: '06',
    title: 'Inventory reflects consumption',
    detail: 'Every gram and milliliter is logged in the immutable stock movement ledger.',
    badge: 'Audit Ledger',
  },
  {
    step: '07',
    title: 'Owner sees business performance',
    detail: 'Dashboard KPIs, sales reports, and GST PDF invoices update immediately from PostgreSQL.',
    badge: 'Analytics & GST',
  },
];

export const AUDIENCE_FORMATS = [
  {
    icon: Coffee,
    title: 'Independent Cafes',
    description: 'Fast espresso-bar POS, recipe tracking for beans & milk, and effortless table QR menus.',
    accent: 'bg-[#243D32] text-[#F7F4ED]',
  },
  {
    icon: UtensilsCrossed,
    title: 'Restaurants',
    description: 'Dine-in table status, kitchen display queues, split bills, and GST-compliant tax invoices.',
    accent: 'bg-[#29231F] text-[#F7F4ED]',
  },
  {
    icon: Flame,
    title: 'Cloud Kitchens',
    description: 'High-throughput FIFO kitchen screens, ingredient wastage tracking, and supplier POs.',
    accent: 'bg-[#795B46] text-[#F7F4ED]',
  },
  {
    icon: Croissant,
    title: 'Bakeries',
    description: 'Variant pricing, batch ingredient adjustments, and quick takeaway counter checkout.',
    accent: 'bg-[#C58B55] text-[#29231F]',
  },
  {
    icon: Store,
    title: 'Multi-Branch Businesses',
    description: 'Manage multiple outlets with branch-isolated stock, tables, and unified reporting.',
    accent: 'bg-[#DCE8DA] text-[#243D32]',
  },
  {
    icon: Building2,
    title: 'Restaurant Chains',
    description: 'Centralized menu catalog, configurable RBAC roles, and primary-owner governance.',
    accent: 'bg-[#F1EDE4] text-[#29231F]',
  },
];

export const SIMPLE_MODE_FEATURES = [
  'Dashboard summary',
  'POS Billing terminal',
  'Order management & refunds',
  'Menu, Categories & Tables',
  'Essential cafe & branch settings',
];

export const ADVANCED_MODE_FEATURES = [
  'Recipe-based Inventory engine',
  'Ingredients, adjustments & wastage',
  'Suppliers, Purchase Orders & GRN',
  'Finance & Expense tracking',
  'Sales & Top-Product analytics',
  'Employees, Attendance & RBAC roles',
  'Multi-branch operational oversight',
];

export const SUBSCRIPTION_TIERS = [
  { key: 'FREE_TRIAL', name: 'Free Trial', note: 'Explore the complete CafeFlow workspace' },
  { key: 'STARTER', name: 'Starter', note: 'Ideal for single-location cafes & bakeries' },
  { key: 'GROWTH', name: 'Growth', note: 'Built for busy restaurants & multi-branch teams' },
  { key: 'ENTERPRISE', name: 'Enterprise', note: 'Configured for chains & high-volume brands' },
];

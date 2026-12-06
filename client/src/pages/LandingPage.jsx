import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  Coffee,
  CreditCard,
  FileText,
  Layers,
  Minus,
  Package,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { cn } from '../utils/cn.js';

const DEMO_MENU = [
  {
    id: 'cap',
    name: 'Artisan Cappuccino',
    category: 'Espresso Bar',
    foodType: 'VEG',
    variants: [
      { label: 'Regular', price: 160 },
      { label: 'Large', price: 210 },
    ],
    recipe: [
      { ingredient: 'Coffee Beans', qty: 18, unit: 'g' },
      { ingredient: 'Steamed Milk', qty: 180, unit: 'ml' },
    ],
  },
  {
    id: 'burger',
    name: 'Aloo Tikki Burger',
    category: 'Kitchen',
    foodType: 'VEG',
    variants: [
      { label: 'Classic', price: 89 },
      { label: 'Cheese Melt', price: 129 },
    ],
    recipe: [
      { ingredient: 'Brioche Bun', qty: 1, unit: 'pc' },
      { ingredient: 'Aloo Patty', qty: 1, unit: 'pc' },
    ],
  },
  {
    id: 'coldbrew',
    name: 'Hazelnut Cold Brew',
    category: 'Cold Bar',
    foodType: 'VEGAN',
    variants: [
      { label: '300ml', price: 190 },
      { label: '450ml', price: 240 },
    ],
    recipe: [
      { ingredient: 'Coffee Beans', qty: 24, unit: 'g' },
    ],
  },
];

const INITIAL_STOCK = {
  'Coffee Beans': { onHand: 1000, reserved: 36, unit: 'g' },
  'Steamed Milk': { onHand: 5000, reserved: 360, unit: 'ml' },
  'Brioche Bun': { onHand: 48, reserved: 2, unit: 'pc' },
  'Aloo Patty': { onHand: 45, reserved: 2, unit: 'pc' },
};

const INITIAL_KDS_ORDERS = [
  {
    id: 'ORD-1042',
    table: 'Table T-04 (QR)',
    items: '2x Artisan Cappuccino (Regular)',
    status: 'PREPARING',
    time: '3m ago',
  },
  {
    id: 'ORD-1043',
    table: 'POS Counter',
    items: '1x Aloo Tikki Burger (Cheese Melt)',
    status: 'PENDING',
    time: 'Just now',
  },
];

const FEATURES = [
  {
    icon: Zap,
    title: 'Unified POS, QR & Online Orders',
    description:
      'Every channel runs through one central order engine with server-verified pricing, GST calculation, and idempotent checkout.',
  },
  {
    icon: Package,
    title: 'Recipe-Based Stock Engine',
    description:
      'Accepting an order reserves exact grams and milliliters. Completing preparation deducts stock atomically—zero overselling.',
  },
  {
    icon: ChefHat,
    title: 'Real-Time Socket.IO Kitchen (KDS)',
    description:
      'Instant FIFO kitchen tickets over WebSockets. Tap Accept, Start, or Ready and sync every counter and guest screen live.',
  },
  {
    icon: QrCode,
    title: 'Smart Table & General QR',
    description:
      'Generate unguessable 256-bit QR tokens per table or counter. Rotate or deactivate printed QRs anytime with one click.',
  },
  {
    icon: FileText,
    title: 'Indian GST & PDFKit Invoices',
    description:
      'Supports No-GST, Composition, and Regular GST with automatic CGST + SGST splits and instant printable PDF receipts.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Branch & Granular RBAC',
    description:
      'Manage single cafes or multi-city chains with branch isolation, configurable staff roles, and immutable audit logs.',
  },
];

const PRICING_PLANS = [
  {
    name: 'Starter',
    monthly: 999,
    annual: 799,
    tagline: 'For single-location cafes & bakeries',
    highlights: [
      '1 Branch & up to 5 staff logins',
      'POS Billing + Table QR Ordering',
      'Real-time Kitchen Display (KDS)',
      'GST & Bill-of-Supply PDF Invoices',
    ],
    cta: 'Start 14-Day Free Trial',
    featured: false,
  },
  {
    name: 'Growth',
    monthly: 2499,
    annual: 1999,
    tagline: 'For busy restaurants & multi-outlet brands',
    highlights: [
      'Up to 5 Branches & 25 staff logins',
      'Recipe-based Ingredient & Stock Engine',
      'Suppliers, Purchase Orders & GRN',
      'Customer CRM, Consents & Sales Reports',
    ],
    cta: 'Start 14-Day Free Trial',
    featured: true,
  },
  {
    name: 'Chain',
    monthly: 5999,
    annual: 4999,
    tagline: 'For large chains & cloud kitchen networks',
    highlights: [
      'Unlimited Branches & Custom RBAC Roles',
      'Centralized Menu & Branch Analytics',
      'Razorpay & Cashfree Split Payments',
      'Priority Onboarding & Audit Logs',
    ],
    cta: 'Launch Your Chain',
    featured: false,
  },
];

/**
 * Interactive CafeFlow SaaS Landing Page.
 */
export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('pos');
  const [annualBilling, setAnnualBilling] = useState(true);

  // Interactive Sandbox State
  const [selectedVariants, setSelectedVariants] = useState({
    cap: 0,
    burger: 0,
    coldbrew: 0,
  });
  const [cart, setCart] = useState([{ id: 'cap', name: 'Artisan Cappuccino', variant: 'Regular', price: 160, qty: 1 }]);
  const [kdsOrders, setKdsOrders] = useState(INITIAL_KDS_ORDERS);
  const [stock, setStock] = useState(INITIAL_STOCK);
  const [orderNotice, setOrderNotice] = useState('');

  const addToDemoCart = (item) => {
    const vIdx = selectedVariants[item.id] ?? 0;
    const variant = item.variants[vIdx];
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id && c.variant === variant.label);
      if (existing) {
        return prev.map((c) =>
          c.id === item.id && c.variant === variant.label ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { id: item.id, name: item.name, variant: variant.label, price: variant.price, qty: 1 }];
    });
    setOrderNotice('');
  };

  const updateCartQty = (idx, delta) => {
    setCart((prev) =>
      prev
        .map((c, i) => (i === idx ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartSubtotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);
  const cartGst = Math.round(cartSubtotal * 0.05);
  const cartTotal = cartSubtotal + cartGst;

  const placeDemoOrder = () => {
    if (cart.length === 0) return;

    const summary = cart.map((c) => `${c.qty}x ${c.name} (${c.variant})`).join(', ');
    const newId = `ORD-${1044 + kdsOrders.length}`;

    // Reserve recipe ingredients in demo stock
    setStock((prev) => {
      const next = { ...prev };
      for (const cartItem of cart) {
        const menuItem = DEMO_MENU.find((m) => m.id === cartItem.id);
        if (!menuItem) continue;
        for (const r of menuItem.recipe) {
          if (next[r.ingredient]) {
            next[r.ingredient] = {
              ...next[r.ingredient],
              reserved: next[r.ingredient].reserved + r.qty * cartItem.qty,
            };
          }
        }
      }
      return next;
    });

    setKdsOrders((prev) => [
      { id: newId, table: 'POS Counter', items: summary, status: 'PENDING', time: 'Just now' },
      ...prev,
    ]);
    setCart([]);
    setOrderNotice(`${newId} sent to Kitchen & stock reserved!`);
    setActiveTab('kds');
  };

  const advanceKdsOrder = (orderId) => {
    setKdsOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (o.status === 'PENDING') return { ...o, status: 'PREPARING' };
        if (o.status === 'PREPARING') return { ...o, status: 'READY' };
        return o;
      })
    );
  };

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      {/* Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">CafeFlow</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-text-secondary md:flex">
            <a href="#demo" className="hover:text-text-primary transition-colors">
              Live Demo
            </a>
            <a href="#features" className="hover:text-text-primary transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-text-primary transition-colors">
              How It Works
            </a>
            <a href="#pricing" className="hover:text-text-primary transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                to="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground hover:bg-brand-hover transition-colors"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden rounded-lg px-3.5 py-2 text-sm font-medium text-text-secondary hover:bg-subtle hover:text-text-primary sm:inline-flex"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand-hover transition-colors"
                >
                  Start Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-accent/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3.5 py-1 text-xs font-semibold text-accent-hover dark:text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Indian Cafes, Restaurants &amp; Cloud Kitchens
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-text-primary sm:text-5xl lg:text-6xl">
              Run your cafe, kitchen &amp; inventory in{' '}
              <span className="text-brand dark:text-accent">one seamless flow.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
              Unify counter POS, table QR ordering, real-time Socket.IO kitchen displays,
              recipe-level stock deduction, and GST PDF invoicing—without spreadsheets or
              overselling.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to={isAuthenticated ? '/app' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 text-sm font-semibold text-brand-foreground shadow-popover hover:bg-brand-hover transition-all"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Launch Your Cafe Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-6 py-3.5 text-sm font-semibold text-text-primary hover:bg-subtle transition-colors"
              >
                <Zap className="h-4 w-4 text-accent" />
                Try Interactive Demo
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium text-text-muted">
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" /> GST Regular &amp; Composition Ready
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" /> Razorpay &amp; Cashfree Split Pay
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" /> Multi-Branch &amp; RBAC
              </span>
            </div>
          </div>

          {/* Interactive Live Sandbox */}
          <div id="demo" className="mx-auto mt-14 max-w-5xl">
            <div className="overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-popover">
              {/* Mock Window Header + Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-subtle/60 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-danger/70" />
                  <span className="h-3 w-3 rounded-full bg-warning/70" />
                  <span className="h-3 w-3 rounded-full bg-success/70" />
                  <span className="ml-2 text-xs font-semibold text-text-secondary">
                    Interactive CafeFlow Sandbox
                  </span>
                </div>

                <div className="flex rounded-lg border border-border bg-surface p-1">
                  {[
                    { id: 'pos', label: '1. POS & Stock', icon: CreditCard },
                    { id: 'kds', label: `2. Kitchen (${kdsOrders.length})`, icon: ChefHat },
                    { id: 'qr', label: '3. Table QR', icon: QrCode },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors',
                          activeTab === tab.id
                            ? 'bg-brand text-brand-foreground'
                            : 'text-text-secondary hover:text-text-primary'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {orderNotice && (
                <div className="flex items-center justify-between border-b border-success/20 bg-success-soft px-6 py-2 text-xs font-medium text-success-foreground">
                  <span>{orderNotice}</span>
                  <button
                    type="button"
                    onClick={() => setOrderNotice('')}
                    className="underline hover:no-underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Tab 1: Interactive POS + Live Recipe Stock */}
              {activeTab === 'pos' && (
                <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-text-primary">
                        Tap items to build an order
                      </h3>
                      <span className="text-xs text-text-muted">Live GST + Recipe Sync</span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {DEMO_MENU.map((item) => {
                        const vIdx = selectedVariants[item.id] ?? 0;
                        const activeVariant = item.variants[vIdx];
                        return (
                          <div
                            key={item.id}
                            className="flex flex-col justify-between rounded-xl border border-border bg-canvas/50 p-3.5"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-medium text-text-muted">
                                  {item.category}
                                </span>
                                <span className="rounded bg-success-soft px-1.5 py-0.5 text-[10px] font-bold text-success-foreground">
                                  {item.foodType}
                                </span>
                              </div>
                              <p className="mt-1 font-semibold text-text-primary">{item.name}</p>
                              <div className="mt-2 flex gap-1.5">
                                {item.variants.map((v, i) => (
                                  <button
                                    key={v.label}
                                    type="button"
                                    onClick={() =>
                                      setSelectedVariants((prev) => ({ ...prev, [item.id]: i }))
                                    }
                                    className={cn(
                                      'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                                      vIdx === i
                                        ? 'border-brand bg-brand-soft text-brand dark:text-text-primary'
                                        : 'border-border bg-surface text-text-secondary'
                                    )}
                                  >
                                    {v.label} · ₹{v.price}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => addToDemoCart(item)}
                              className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-brand/90 px-3 py-1.5 text-xs font-semibold text-brand-foreground hover:bg-brand transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add ₹{activeVariant.price}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Live Stock Reservation Bars */}
                    <div className="rounded-xl border border-border bg-canvas/50 p-3.5">
                      <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-text-muted">
                        Live Ingredient Stock (Available = On-Hand − Reserved)
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {Object.entries(stock).map(([name, s]) => {
                          const available = s.onHand - s.reserved;
                          const pct = Math.max(0, Math.min(100, (available / s.onHand) * 100));
                          return (
                            <div key={name} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="font-medium text-text-primary">{name}</span>
                                <span className="text-text-secondary">
                                  {available}
                                  {s.unit} avail ({s.reserved}
                                  {s.unit} res)
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                                <div
                                  className="h-full rounded-full bg-brand transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Mini POS Cart */}
                  <div className="flex flex-col justify-between rounded-xl border border-border bg-canvas/60 p-4 lg:col-span-5">
                    <div>
                      <h3 className="text-sm font-bold text-text-primary">Current Ticket</h3>
                      {cart.length === 0 ? (
                        <p className="mt-6 text-center text-xs text-text-muted">
                          Cart is empty. Tap any menu item on the left.
                        </p>
                      ) : (
                        <ul className="mt-3 divide-y divide-border">
                          {cart.map((c, idx) => (
                            <li
                              key={`${c.id}-${c.variant}`}
                              className="flex items-center justify-between py-2.5 text-xs"
                            >
                              <div>
                                <p className="font-semibold text-text-primary">{c.name}</p>
                                <p className="text-text-muted">
                                  {c.variant} · ₹{c.price}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(idx, -1)}
                                  className="rounded border border-border bg-surface p-1 hover:bg-subtle"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="w-4 text-center font-semibold">{c.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(idx, 1)}
                                  className="rounded border border-border bg-surface p-1 hover:bg-subtle"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-4 border-t border-border pt-3 text-xs">
                      <div className="flex justify-between text-text-secondary">
                        <span>Subtotal</span>
                        <span>₹{cartSubtotal.toFixed(2)}</span>
                      </div>
                      <div className="mt-1 flex justify-between text-text-secondary">
                        <span>CGST (2.5%) + SGST (2.5%)</span>
                        <span>₹{cartGst.toFixed(2)}</span>
                      </div>
                      <div className="mt-2 flex justify-between text-sm font-bold text-text-primary">
                        <span>Grand Total</span>
                        <span>₹{cartTotal.toFixed(2)}</span>
                      </div>

                      <button
                        type="button"
                        disabled={cart.length === 0}
                        onClick={placeDemoOrder}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-accent-foreground shadow-sm hover:bg-accent-hover disabled:opacity-50 transition-colors"
                      >
                        Send to Kitchen &amp; Reserve Stock
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Live Kitchen Display (KDS) */}
              {activeTab === 'kds' && (
                <div className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-text-primary">
                        Kitchen Display Queue (FIFO)
                      </h3>
                      <p className="text-xs text-text-muted">
                        Click the action button on any ticket to advance its live status.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('pos')}
                      className="text-xs font-semibold text-brand hover:underline dark:text-accent"
                    >
                      + Create another POS order
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {kdsOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex flex-col justify-between rounded-xl border border-border bg-canvas/50 p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-text-primary">{order.id}</span>
                            <span
                              className={cn(
                                'rounded-full px-2 py-0.5 text-[10px] font-bold',
                                order.status === 'PENDING' && 'bg-warning-soft text-warning-foreground',
                                order.status === 'PREPARING' && 'bg-info-soft text-info-foreground',
                                order.status === 'READY' && 'bg-success-soft text-success-foreground'
                              )}
                            >
                              {order.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-text-muted">
                            {order.table} · {order.time}
                          </p>
                          <p className="mt-2.5 text-xs font-semibold text-text-primary">
                            {order.items}
                          </p>
                        </div>

                        {order.status !== 'READY' ? (
                          <button
                            type="button"
                            onClick={() => advanceKdsOrder(order.id)}
                            className="mt-4 w-full rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground hover:bg-brand-hover transition-colors"
                          >
                            {order.status === 'PENDING' ? 'Accept & Start Prep' : 'Mark Ready'}
                          </button>
                        ) : (
                          <div className="mt-4 rounded-lg bg-success-soft py-1.5 text-center text-xs font-semibold text-success-foreground">
                            Ready for Pickup / Table
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 3: Guest Table QR Preview */}
              {activeTab === 'qr' && (
                <div className="grid items-center gap-6 p-5 sm:p-6 md:grid-cols-12">
                  <div className="space-y-3 md:col-span-7">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand dark:text-text-primary">
                      <QrCode className="h-3.5 w-3.5" /> Zero-App Guest Checkout
                    </span>
                    <h3 className="text-lg font-bold text-text-primary">
                      Scan, Customize &amp; Order from the Table
                    </h3>
                    <p className="text-sm text-text-secondary">
                      Each table gets a 256-bit unguessable token. Guests browse your live menu,
                      pick variants and add-ons, and send orders straight to the KDS—no app
                      download or login needed.
                    </p>
                    <ul className="space-y-2 text-xs text-text-secondary">
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-success" />
                        Server resolves cafe, branch &amp; table strictly from QR token
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-success" />
                        One-click QR rotation invalidates lost or tampered table stickers
                      </li>
                    </ul>
                  </div>

                  <div className="mx-auto w-full max-w-xs rounded-2xl border-4 border-border-strong bg-canvas p-4 shadow-card md:col-span-5">
                    <div className="flex items-center justify-between border-b border-border pb-2.5">
                      <div>
                        <p className="text-xs font-bold text-text-primary">Brew &amp; Co · Main</p>
                        <p className="text-[11px] text-text-muted">Table T-04 · Dine-In</p>
                      </div>
                      <span className="rounded bg-success-soft px-2 py-0.5 text-[10px] font-bold text-success-foreground">
                        LIVE MENU
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {DEMO_MENU.slice(0, 2).map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between rounded-lg border border-border bg-surface p-2.5"
                        >
                          <div>
                            <p className="text-xs font-semibold text-text-primary">{m.name}</p>
                            <p className="text-[11px] text-text-muted">
                              From ₹{m.variants[0].price}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addToDemoCart(m);
                              setActiveTab('pos');
                            }}
                            className="rounded-md bg-brand px-2.5 py-1 text-[11px] font-semibold text-brand-foreground"
                          >
                            + Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="border-b border-border bg-subtle/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              From Table Tap to Tax Invoice in Seconds
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Every state transition is ACID-safe in PostgreSQL and broadcast in real time.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                icon: Store,
                title: 'Order Placed',
                desc: 'POS, Table QR, or Online orders validate items and compute GST strictly on the server.',
              },
              {
                step: '02',
                icon: Layers,
                title: 'Stock Reserved',
                desc: 'Accepting the ticket reserves exact recipe quantities so two counters never oversell.',
              },
              {
                step: '03',
                icon: ChefHat,
                title: 'Prepared on KDS',
                desc: 'Kitchen staff mark Ready; reserved ingredients are deducted from on-hand stock.',
              },
              {
                step: '04',
                icon: BarChart3,
                title: 'Paid & Invoiced',
                desc: 'Accept split Cash/UPI/Card payments and download a GST-compliant PDFKit invoice.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-border bg-surface p-5 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand dark:text-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-extrabold text-text-muted">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-text-primary">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-b border-border py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Everything a Modern Hospitality Team Needs
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Built on one multi-tenant architecture—start simple and unlock advanced operations as
              you grow.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-border bg-surface p-6 shadow-card transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent-hover dark:text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-text-primary">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                    {f.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-b border-border bg-subtle/30 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Simple, Transparent Indian Pricing
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Start with a 14-day free trial. No credit card required.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-border bg-surface p-1">
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  !annualBilling
                    ? 'bg-brand text-brand-foreground'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                className={cn(
                  'rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  annualBilling
                    ? 'bg-brand text-brand-foreground'
                    : 'text-text-secondary hover:text-text-primary'
                )}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {PRICING_PLANS.map((plan) => {
              const price = annualBilling ? plan.annual : plan.monthly;
              return (
                <div
                  key={plan.name}
                  className={cn(
                    'flex flex-col justify-between rounded-2xl border bg-surface p-6 shadow-card',
                    plan.featured ? 'border-brand ring-2 ring-brand/20' : 'border-border'
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-text-primary">{plan.name}</h3>
                      {plan.featured && (
                        <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent-hover dark:text-accent">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-text-secondary">{plan.tagline}</p>

                    <div className="mt-5 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-text-primary">₹{price}</span>
                      <span className="text-xs text-text-muted">/ month</span>
                    </div>

                    <ul className="mt-6 space-y-2.5 text-sm text-text-secondary">
                      {plan.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={isAuthenticated ? '/app' : '/register'}
                    className={cn(
                      'mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors',
                      plan.featured
                        ? 'bg-brand text-brand-foreground hover:bg-brand-hover'
                        : 'border border-border-strong bg-canvas text-text-primary hover:bg-subtle'
                    )}
                  >
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-surface py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Coffee className="h-4 w-4 text-brand dark:text-accent" />
            <span className="text-sm font-bold text-text-primary">CafeFlow</span>
            <span className="text-xs text-text-muted">· Built for Indian Hospitality</span>
          </div>
          <div className="flex items-center gap-6 text-xs text-text-secondary">
            <Link to="/login" className="hover:text-text-primary">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-text-primary">
              Register Cafe
            </Link>
            <a href="#demo" className="hover:text-text-primary">
              Interactive Demo
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

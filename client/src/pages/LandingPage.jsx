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
    recipe: [{ ingredient: 'Coffee Beans', qty: 24, unit: 'g' }],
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
 * Editorial CafeFlow Hospitality SaaS Landing Page (References 2 & 4).
 */
export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('pos');
  const [annualBilling, setAnnualBilling] = useState(true);

  const [selectedVariants, setSelectedVariants] = useState({
    cap: 0,
    burger: 0,
    coldbrew: 0,
  });
  const [cart, setCart] = useState([
    { id: 'cap', name: 'Artisan Cappuccino', variant: 'Regular', price: 160, qty: 1 },
  ]);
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
      return [
        ...prev,
        { id: item.id, name: item.name, variant: variant.label, price: variant.price, qty: 1 },
      ];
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
      {/* Clean Cream Editorial Navigation (Reference 4) */}
      <header className="sticky top-0 z-40 border-b border-border bg-ivory/95 text-text-primary backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-foreground shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight text-text-primary">
              CafeFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-text-secondary md:flex">
            <a href="#demo" className="hover:text-text-primary transition-colors">
              Live Sandbox
            </a>
            <a href="#features" className="hover:text-text-primary transition-colors">
              Platform
            </a>
            <a href="#workflow" className="hover:text-text-primary transition-colors">
              Workflow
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
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Dark Espresso Hero (References 2 & 4) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#18100B] via-[#281A12] to-[#4A2E1B] text-[#F7F5F0]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="relative z-10 space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C58B55]/40 bg-[#C58B55]/15 px-3.5 py-1 text-xs font-semibold text-[#E8C19A]">
              <Sparkles className="h-3.5 w-3.5" />
              Hospitality Operating System for India
            </div>

            <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Run Your Cafe. <br />
              <span className="italic text-[#D9A066]">Not the Chaos.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#D8D0C6] sm:text-lg">
              One connected platform for counter POS, table QR ordering, real-time Socket.IO
              kitchen displays, recipe-level stock deduction, and GST PDF invoicing.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={isAuthenticated ? '/app' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#C58B55] px-6 py-3.5 text-sm font-bold text-[#18100B] shadow-popover hover:bg-[#D69B66] transition-all"
              >
                {isAuthenticated ? 'Open Workspace' : 'Get Started Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/10 transition-colors"
              >
                <Zap className="h-4 w-4 text-[#D9A066]" />
                Explore Live Demo
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#C8BFB4]">
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#4AA372]" /> GST Regular &amp; Composition
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#4AA372]" /> Razorpay &amp; Cashfree Split Pay
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-[#4AA372]" /> Multi-Branch Ready
              </span>
            </div>
          </div>

          {/* Hero Coffee Splash Photography */}
          <div className="relative lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#20140E] shadow-2xl">
              <img
                src="/images/hero-coffee.jpg"
                alt="Espresso cup with dynamic coffee splash"
                className="h-[320px] w-full object-cover sm:h-[400px] lg:h-[440px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18100B]/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#18100B]/80 px-4 py-3 backdrop-blur-md">
                <div>
                  <p className="text-xs font-semibold text-[#D9A066]">Live POS → KDS → Inventory</p>
                  <p className="text-xs text-[#E8E5DE]">
                    Every cup deducts exact grams &amp; ml atomically
                  </p>
                </div>
                <span className="rounded-lg bg-[#243D32] px-2.5 py-1 text-[11px] font-bold text-white">
                  14-Day Free Trial
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Matcha/Storefront Split Showcase (Reference 3 & 4) */}
      <section className="border-b border-border bg-ivory py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card lg:col-span-5">
            <img
              src="/images/cafe-showcase.jpg"
              alt="Artisan iced matcha and flat white presentation"
              className="h-72 w-full object-cover sm:h-80"
            />
          </div>
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand dark:text-text-primary">
              Crafted for Hospitality
            </span>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
              Designed for speed behind the counter and delight at the table.
            </h2>
            <p className="text-base leading-relaxed text-text-secondary">
              Whether you run a neighborhood specialty coffee bar, a bustling bakery, or a
              multi-city restaurant chain, CafeFlow adapts to your workflow—without forcing a
              generic admin template onto your team or guests.
            </p>
            <div className="grid gap-3 pt-2 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-sm font-bold text-text-primary">Counter POS</p>
                <p className="mt-1 text-xs text-text-secondary">
                  3-zone ordering &amp; split payments
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-sm font-bold text-text-primary">Table QR Menu</p>
                <p className="mt-1 text-xs text-text-secondary">
                  Zero-app mobile guest checkout
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3.5">
                <p className="text-sm font-bold text-text-primary">Dark KDS Board</p>
                <p className="mt-1 text-xs text-text-secondary">
                  Live Socket.IO kitchen tickets
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Sandbox */}
      <section id="demo" className="scroll-mt-20 border-b border-border py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-brand dark:text-accent">
              Interactive Product Sandbox
            </span>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-text-primary">
              Test the Live POS → KDS → Stock Flow
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Tap items below, send a ticket to the kitchen, and watch recipe stock update live.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-popover">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-subtle/60 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-danger/70" />
                <span className="h-3 w-3 rounded-full bg-warning/70" />
                <span className="h-3 w-3 rounded-full bg-success/70" />
                <span className="ml-2 text-xs font-semibold text-text-secondary">
                  CafeFlow Command Center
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
                          className="flex flex-col justify-between rounded-xl border border-border bg-ivory p-3.5"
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
                            className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground hover:bg-brand-hover transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add ₹{activeVariant.price}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-border bg-ivory p-3.5">
                    <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-text-muted">
                      Live Ingredient Stock (Available = On-Hand − Reserved)
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {Object.entries(stock).map(([name, s]) => {
                        const available = s.onHand - s.reserved;
                        const pct = Math.max(0, Math.min(100, (available / s.onHand) * 100));
                        return (
                          <div key={name} className="space-y-1">
                            <div className="flex justify-between text-xs tabular-nums">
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

                <div className="flex flex-col justify-between rounded-xl border border-border bg-ivory p-4 lg:col-span-5">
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
                              <span className="w-4 text-center font-semibold tabular-nums">
                                {c.qty}
                              </span>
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

                  <div className="mt-4 border-t border-border pt-3 text-xs tabular-nums">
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

            {activeTab === 'kds' && (
              <div className="bg-[#151A17] p-5 text-[#F4F2ED] sm:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Kitchen Display Queue (FIFO)</h3>
                    <p className="text-xs text-[#B8B6AE]">
                      Click any ticket button to advance its live status.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('pos')}
                    className="text-xs font-semibold text-[#D69B66] hover:underline"
                  >
                    + Create another POS order
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {kdsOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-col justify-between rounded-xl border border-[#2E3732] bg-[#222925] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-white">{order.id}</span>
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
                        <p className="mt-1 text-xs font-medium text-[#C58B55]">
                          {order.table} · {order.time}
                        </p>
                        <p className="mt-2.5 text-xs font-semibold text-white">{order.items}</p>
                      </div>

                      {order.status !== 'READY' ? (
                        <button
                          type="button"
                          onClick={() => advanceKdsOrder(order.id)}
                          className="mt-4 w-full rounded-lg bg-[#243D32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#193126] transition-colors"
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
                    pick variants and add-ons, and send orders straight to the KDS—no app download
                    or login needed.
                  </p>
                </div>

                <div className="mx-auto w-full max-w-xs rounded-2xl border-4 border-border-strong bg-ivory p-4 shadow-card md:col-span-5">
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
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="scroll-mt-20 border-b border-border bg-subtle/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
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
                    <span className="text-xs font-extrabold tabular-nums text-text-muted">
                      {item.step}
                    </span>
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
      <section id="features" className="scroll-mt-20 border-b border-border py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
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
      <section id="pricing" className="scroll-mt-20 border-b border-border bg-ivory py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-serif text-3xl font-bold tracking-tight">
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
                      <span className="text-3xl font-extrabold tabular-nums text-text-primary">
                        ₹{price}
                      </span>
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
                        : 'border border-border-strong bg-ivory text-text-primary hover:bg-subtle'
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

      {/* Dark Espresso Footer (Reference 4) */}
      <footer className="bg-[#1B130E] py-10 text-[#D8D0C6]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Coffee className="h-4 w-4 text-[#C58B55]" />
            <span className="font-serif text-base font-bold text-white">CafeFlow</span>
            <span className="text-xs text-[#9E958B]">· Built for Indian Hospitality</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <Link to="/login" className="hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-white">
              Register Cafe
            </Link>
            <a href="#demo" className="hover:text-white">
              Interactive Demo
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

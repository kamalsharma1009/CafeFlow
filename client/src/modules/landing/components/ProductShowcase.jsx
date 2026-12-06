import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, ChefHat, Coffee, Package, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../../utils/cn.js';
import { SHOWCASE_MODULES } from '../data/landingData.js';

function ModulePreviewFrame({ moduleId }) {
  if (moduleId === 'pos') {
    return (
      <div className="grid gap-3 sm:grid-cols-12">
        <div className="space-y-2.5 sm:col-span-7">
          <div className="flex gap-2">
            <span className="rounded-lg bg-[#243D32] px-3 py-1 text-[11px] font-semibold text-white">
              Espresso Bar
            </span>
            <span className="rounded-lg border border-[#E7E1D7] bg-white px-3 py-1 text-[11px] font-medium text-[#795B46] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#B8B6AE]">
              Kitchen
            </span>
            <span className="rounded-lg border border-[#E7E1D7] bg-white px-3 py-1 text-[11px] font-medium text-[#795B46] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#B8B6AE]">
              Bakery
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {['Cappuccino', 'Aloo Tikki Burger', 'Iced Matcha', 'Butter Croissant'].map((item) => (
              <div
                key={item}
                className="flex items-center justify-between rounded-xl border border-[#E7E1D7] bg-white p-3 dark:border-[#2B332E] dark:bg-[#1B211E]"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F1EDE4] text-[#243D32] dark:bg-[#242C27] dark:text-[#8EE0BC]">
                    <Coffee className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-semibold text-[#29231F] dark:text-[#F4F2ED]">{item}</span>
                </div>
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#243D32] text-xs font-bold text-white">
                  +
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-xl border border-[#E7E1D7] bg-white p-3.5 dark:border-[#2B332E] dark:bg-[#1B211E] sm:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-[#E7E1D7] pb-2 dark:border-[#2B332E]">
              <span className="text-xs font-bold text-[#29231F] dark:text-[#F4F2ED]">Order Ticket</span>
              <span className="rounded bg-[#DCE8DA] px-1.5 py-0.5 text-[10px] font-semibold text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                Dine-In
              </span>
            </div>
            <div className="mt-2.5 space-y-2 text-xs text-[#5C564F] dark:text-[#B8B6AE]">
              <div className="flex justify-between">
                <span>1× Cappuccino (Regular)</span>
                <span className="font-semibold text-[#29231F] dark:text-[#F4F2ED]">Variant</span>
              </div>
              <div className="flex justify-between">
                <span>1× Aloo Tikki Burger</span>
                <span className="font-semibold text-[#29231F] dark:text-[#F4F2ED]">+ Cheese</span>
              </div>
            </div>
          </div>
          <div className="mt-4 rounded-lg bg-[#243D32] py-2 text-center text-xs font-semibold text-white">
            Place Order &amp; Collect Payment
          </div>
        </div>
      </div>
    );
  }

  if (moduleId === 'kds') {
    return (
      <div className="grid gap-3 rounded-xl bg-[#191F1C] p-4 text-[#F4F2ED] sm:grid-cols-3">
        {[
          { status: 'PENDING', label: 'New Ticket', border: 'border-t-[#D49A3D]', action: 'Accept' },
          { status: 'PREPARING', label: 'In Kitchen', border: 'border-t-[#C58B55]', action: 'Mark Ready' },
          { status: 'READY', label: 'Ready to Serve', border: 'border-t-[#16865A]', action: 'Complete' },
        ].map((col) => (
          <div
            key={col.status}
            className={cn('rounded-xl border border-[#2E3732] border-t-4 bg-[#222925] p-3', col.border)}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white">{col.label}</span>
              <ChefHat className="h-3.5 w-3.5 text-[#C58B55]" />
            </div>
            <p className="mt-2 text-xs text-[#B8B6AE]">Real-time Socket.IO queue</p>
            <div className="mt-3 rounded-lg bg-[#243D32] py-1.5 text-center text-[11px] font-semibold text-white">
              {col.action}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (moduleId === 'inventory') {
    return (
      <div className="space-y-2.5 rounded-xl border border-[#E7E1D7] bg-white p-4 dark:border-[#2B332E] dark:bg-[#1B211E]">
        <div className="flex items-center justify-between border-b border-[#E7E1D7] pb-2 text-xs font-bold text-[#29231F] dark:border-[#2B332E] dark:text-[#F4F2ED]">
          <span className="inline-flex items-center gap-1.5">
            <Package className="h-4 w-4 text-[#243D32] dark:text-[#8EE0BC]" /> Recipe-Linked Ingredients
          </span>
          <span className="text-[11px] font-medium text-[#817B73] dark:text-[#B8B6AE]">Available = On-Hand − Reserved</span>
        </div>
        {[
          { name: 'Coffee Beans (g)', width: '78%', tag: 'Healthy' },
          { name: 'Fresh Milk (ml)', width: '62%', tag: 'Reserved' },
          { name: 'Brioche Buns (pc)', width: '24%', tag: 'Low Stock' },
        ].map((row) => (
          <div key={row.name} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-[#29231F] dark:text-[#F4F2ED]">{row.name}</span>
              <span className="text-[11px] text-[#795B46] dark:text-[#D69B66]">{row.tag}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#F1EDE4] dark:bg-[#242C27]">
              <div className="h-full rounded-full bg-[#243D32] dark:bg-[#39614F]" style={{ width: row.width }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[
        { label: 'Order Lifecycle', desc: 'PENDING → ACCEPTED → PREPARING → READY → COMPLETED' },
        { label: 'Tenant Isolation', desc: 'Branch-scoped queries & server-authoritative totals' },
        { label: 'Indian GST & PDF', desc: 'NO_GST, GST_REGULAR & GST_COMPOSITION support' },
      ].map((card) => (
        <div key={card.label} className="rounded-xl border border-[#E7E1D7] bg-white p-4 dark:border-[#2B332E] dark:bg-[#1B211E]">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCE8DA] text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
            <ShoppingBag className="h-3.5 w-3.5" />
          </span>
          <p className="mt-3 text-sm font-bold text-[#29231F] dark:text-[#F4F2ED]">{card.label}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#5C564F] dark:text-[#B8B6AE]">{card.desc}</p>
        </div>
      ))}
    </div>
  );
}

/**
 * Interactive Tab-Based Product Showcase Section (Section 6).
 */
export function ProductShowcase() {
  const [activeId, setActiveId] = useState(SHOWCASE_MODULES[0].id);
  const activeModule =
    SHOWCASE_MODULES.find((m) => m.id === activeId) || SHOWCASE_MODULES[0];

  return (
    <section id="showcase" className="scroll-mt-20 border-b border-[#E7E1D7] bg-[#F1EDE4] py-20 dark:border-[#2B332E] dark:bg-[#161B18]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-manrope text-xs font-bold uppercase tracking-[0.14em] text-[#795B46] dark:text-[#D69B66]">
            The Platform
          </p>
          <h2 className="mt-2 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl">
            Everything your business needs. Finally, in one place.
          </h2>
          <p className="mt-3 font-manrope text-base text-[#5C564F] dark:text-[#B8B6AE]">
            Stop switching between disconnected tools. Run your entire hospitality operation through
            one connected platform.
          </p>
        </div>

        {/* Module Selector Tabs */}
        <div
          role="tablist"
          aria-label="CafeFlow product modules"
          className="mt-10 flex flex-wrap justify-center gap-2"
        >
          {SHOWCASE_MODULES.map((mod) => {
            const Icon = mod.icon;
            const isActive = mod.id === activeId;
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(mod.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 font-manrope text-xs font-bold transition-all sm:text-sm',
                  isActive
                    ? 'border-[#243D32] bg-[#243D32] text-[#F7F4ED] shadow-card dark:border-[#39614F] dark:bg-[#39614F]'
                    : 'border-[#E7E1D7] bg-white text-[#29231F] hover:border-[#C58B55] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#F4F2ED] dark:hover:border-[#D69B66]'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {mod.label}
              </button>
            );
          })}
        </div>

        {/* Animated Module Preview Stage */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-[#E7E1D7] bg-[#F7F4ED] p-5 shadow-popover dark:border-[#2B332E] dark:bg-[#121614] sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid items-center gap-8 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-4">
                <span className="inline-block rounded-full bg-[#DCE8DA] px-3 py-1 font-manrope text-[11px] font-bold uppercase tracking-wider text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                  {activeModule.label}
                </span>
                <h3 className="font-fraunces text-2xl font-semibold text-[#29231F] dark:text-[#F4F2ED]">
                  {activeModule.title}
                </h3>
                <p className="font-manrope text-sm leading-relaxed text-[#5C564F] dark:text-[#B8B6AE]">
                  {activeModule.description}
                </p>
                <ul className="space-y-2 pt-1">
                  {activeModule.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2 font-manrope text-xs font-semibold text-[#29231F] dark:text-[#F4F2ED]"
                    >
                      <Check className="h-4 w-4 shrink-0 text-[#16865A] dark:text-[#2BA675]" aria-hidden="true" />
                      {h}
                    </li>
                  ))}
                </ul>
                <div className="pt-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 font-manrope text-xs font-bold text-[#243D32] hover:underline dark:text-[#8EE0BC]"
                  >
                    Try {activeModule.label} in your workspace <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-8">
                <ModulePreviewFrame moduleId={activeModule.id} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

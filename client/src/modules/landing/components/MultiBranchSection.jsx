import { ArrowRight, Building2, GitBranch, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SUBSCRIPTION_TIERS } from '../data/landingData.js';

const BRANCH_NODES = [
  { name: 'Indiranagar Flagship', status: 'Live · POS + KDS', orders: '142 today' },
  { name: 'Koramangala Express', status: 'Live · QR + Counter', orders: '98 today' },
  { name: 'Central Bakery Kitchen', status: 'Live · Stock Hub', orders: '38 transfers' },
];

/**
 * Section 12: Multi-branch scale visualization + real subscription tier overview (#plans).
 */
export function MultiBranchSection() {
  return (
    <section
      id="plans"
      className="border-b border-[#E7E1D7] bg-[#F7F4ED] py-20 dark:border-[#2B332E] dark:bg-[#121614] lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          {/* Left Narrative */}
          <div className="lg:col-span-6">
            <span className="font-manrope text-xs font-bold uppercase tracking-[0.18em] text-[#795B46] dark:text-[#D69B66]">
              Scale Without Chaos
            </span>
            <h2 className="mt-3 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              One business. Multiple locations. Complete visibility.
            </h2>
            <p className="mt-4 font-manrope text-base leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
              Every CafeFlow workspace enforces strict tenant and branch isolation.
              Manage branch-specific menus, stock, tables, and staff while reviewing
              consolidated revenue from one executive view.
            </p>

            {/* Subscription Tiers from Backend Model */}
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {SUBSCRIPTION_TIERS.map((tier) => (
                <div
                  key={tier.key}
                  className="rounded-2xl border border-[#E7E1D7] bg-white p-4 shadow-card dark:border-[#2B332E] dark:bg-[#1B211E]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-manrope text-sm font-bold text-[#29231F] dark:text-[#F4F2ED]">
                      {tier.name}
                    </span>
                    <span className="rounded-full bg-[#F7F4ED] px-2 py-0.5 font-manrope text-[10px] font-bold uppercase tracking-wider text-[#795B46] dark:bg-[#242C27] dark:text-[#D69B66]">
                      Plan Tier
                    </span>
                  </div>
                  <p className="mt-1.5 font-manrope text-xs leading-relaxed text-[#817B73] dark:text-[#B8B6AE]">
                    {tier.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#243D32] px-5 py-3 font-manrope text-sm font-semibold text-[#F7F4ED] shadow-sm transition-colors hover:bg-[#193126] dark:bg-[#39614F] dark:hover:bg-[#477862]"
              >
                Start Free Trial
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span className="inline-flex items-center gap-1.5 font-manrope text-xs font-medium text-[#817B73] dark:text-[#B8B6AE]">
                <ShieldCheck className="h-4 w-4 text-[#243D32] dark:text-[#8EE0BC]" aria-hidden="true" />
                Configurable branch &amp; RBAC limits per plan
              </span>
            </div>
          </div>

          {/* Right Connected Branch Hub Visual */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#E7E1D7] bg-white p-6 shadow-elevated dark:border-[#2B332E] dark:bg-[#1B211E] sm:p-8">
              <div className="flex items-center justify-between border-b border-[#E7E1D7] pb-4 dark:border-[#2B332E]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#243D32] text-[#F7F4ED] dark:bg-[#39614F]">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-manrope text-sm font-bold text-[#29231F] dark:text-[#F4F2ED]">
                      Primary Owner Hub
                    </p>
                    <p className="font-manrope text-xs text-[#817B73] dark:text-[#B8B6AE]">
                      Multi-branch tenant isolation &amp; unified reports
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-[#DCE8DA] px-3 py-1 font-manrope text-xs font-bold text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                  Active Network
                </span>
              </div>

              <div className="mt-6 space-y-3">
                {BRANCH_NODES.map((node) => (
                  <div
                    key={node.name}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E1D7] bg-[#F7F4ED]/65 p-4 dark:border-[#2B332E] dark:bg-[#161B18]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#795B46] shadow-sm dark:bg-[#242C27] dark:text-[#D69B66]">
                        <GitBranch className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-manrope text-sm font-bold text-[#29231F] dark:text-[#F4F2ED]">
                          {node.name}
                        </p>
                        <p className="font-manrope text-xs text-[#817B73] dark:text-[#B8B6AE]">
                          {node.status}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg bg-white px-2.5 py-1 font-manrope text-xs font-semibold text-[#243D32] shadow-sm dark:bg-[#242C27] dark:text-[#8EE0BC]">
                      {node.orders}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { motion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import { WORKFLOW_STEPS } from '../data/landingData.js';

/**
 * Section 9: Scroll-driven hospitality workflow storytelling.
 */
export function WorkflowStory() {
  return (
    <section
      id="workflow"
      className="border-b border-[#E7E1D7] bg-[#F1EDE4]/55 py-20 dark:border-[#2B332E] dark:bg-[#161B18] lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Sticky left editorial header */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <span className="font-manrope text-xs font-bold uppercase tracking-[0.18em] text-[#795B46] dark:text-[#D69B66]">
              Connected Flow
            </span>
            <h2 className="mt-3 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              From the first order to the final report.
            </h2>
            <p className="mt-4 max-w-md font-manrope text-base leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
              Every tap at the counter or scan at the table triggers an atomic,
              real-time chain across your kitchen, inventory ledger, and financial reporting.
            </p>

            <div className="mt-8 hidden rounded-2xl border border-[#E7E1D7] bg-white p-5 shadow-card dark:border-[#2B332E] dark:bg-[#1B211E] lg:block">
              <div className="flex items-center justify-between">
                <span className="font-manrope text-xs font-bold uppercase tracking-wider text-[#817B73] dark:text-[#8E8D86]">
                  Architecture Guarantee
                </span>
                <span className="rounded-full bg-[#DCE8DA] px-2.5 py-0.5 font-manrope text-[11px] font-bold text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                  ACID + Socket.IO
                </span>
              </div>
              <p className="mt-2 font-manrope text-sm leading-relaxed text-[#29231F] dark:text-[#F4F2ED]">
                Idempotent order creation, branch-scoped WebSocket rooms, and
                immutable stock movements ensure zero lost tickets and zero overselling.
              </p>
            </div>
          </div>

          {/* Right 7-step timeline */}
          <div className="relative space-y-4 lg:col-span-7">
            <div
              className="absolute bottom-6 left-7 top-6 hidden w-px bg-[#E7E1D7] dark:bg-[#2B332E] sm:block"
              aria-hidden="true"
            />

            {WORKFLOW_STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.4, delay: idx * 0.04 }}
                className="relative flex gap-4 rounded-2xl border border-[#E7E1D7] bg-white p-5 shadow-card transition-all duration-200 hover:border-[#C58B55]/50 hover:shadow-elevated dark:border-[#2B332E] dark:bg-[#1B211E] dark:hover:border-[#D69B66]/60 sm:gap-6 sm:p-6"
              >
                <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#243D32] font-manrope text-sm font-extrabold text-[#F7F4ED] shadow-sm dark:bg-[#39614F]">
                  {item.step}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-manrope text-base font-bold text-[#29231F] dark:text-[#F4F2ED] sm:text-lg">
                      {item.title}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F4ED] px-2.5 py-0.5 font-manrope text-[11px] font-semibold text-[#795B46] ring-1 ring-[#E7E1D7] dark:bg-[#242C27] dark:text-[#D69B66] dark:ring-[#3C4640]">
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 font-manrope text-sm leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
                    {item.detail}
                  </p>
                </div>

                <ArrowDownRight
                  className="hidden h-4 w-4 shrink-0 text-[#A8B5A0] sm:block"
                  aria-hidden="true"
                />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

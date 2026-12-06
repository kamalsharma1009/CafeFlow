import { motion } from 'framer-motion';
import { cn } from '../../../utils/cn.js';
import { PLATFORM_FEATURES } from '../data/landingData.js';

/**
 * Editorial Bento Grid of all 12 CafeFlow modules (Section 8).
 */
export function FeaturesGrid() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-[#E7E1D7] bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-manrope text-xs font-bold uppercase tracking-[0.14em] text-[#795B46]">
            Complete Capabilities
          </p>
          <h2 className="mt-2 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] sm:text-4xl">
            Every moving part. One connected platform.
          </h2>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLATFORM_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.num}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.25) }}
                className={cn(
                  'group flex flex-col justify-between rounded-2xl border border-[#E7E1D7] bg-[#F7F4ED]/65 p-6 transition-all hover:-translate-y-0.5 hover:border-[#C58B55] hover:bg-white hover:shadow-card',
                  feat.span
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCE8DA] text-[#243D32] transition-colors group-hover:bg-[#243D32] group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-manrope text-xs font-extrabold tabular-nums text-[#817B73]">
                      {feat.num}
                    </span>
                  </div>

                  <h3 className="mt-4 font-manrope text-base font-bold text-[#29231F]">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 font-manrope text-sm leading-relaxed text-[#5C564F]">
                    {feat.description}
                  </p>
                </div>

                {feat.interactiveTag && (
                  <div className="mt-4 pt-3 border-t border-[#E7E1D7]">
                    <span className="inline-block rounded-md bg-[#F7EDE2] px-2.5 py-1 font-manrope text-[11px] font-bold text-[#795B46]">
                      {feat.interactiveTag}
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

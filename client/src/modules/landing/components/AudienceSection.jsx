import { motion } from 'framer-motion';
import { AUDIENCE_FORMATS } from '../data/landingData.js';

/**
 * Section 10: Who CafeFlow is built for (6 hospitality formats + editorial photography).
 */
export function AudienceSection() {
  return (
    <section
      id="solutions"
      className="border-b border-[#E7E1D7] bg-[#F7F4ED] py-20 dark:border-[#2B332E] dark:bg-[#121614] lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <span className="font-manrope text-xs font-bold uppercase tracking-[0.18em] text-[#795B46] dark:text-[#D69B66]">
              Built for Hospitality
            </span>
            <h2 className="mt-3 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
              Built for every kind of food business.
            </h2>
            <p className="mt-4 max-w-xl font-manrope text-base leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
              Whether you pour single-origin espresso at a neighborhood bar or
              manage multiple bustling kitchens across cities, CafeFlow adapts to your format.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#E7E1D7] bg-white p-2 shadow-card dark:border-[#2B332E] dark:bg-[#1B211E]">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl">
                <img
                  src="/images/cafe-showcase.jpg"
                  alt="Specialty coffee and matcha crafted for modern cafes"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#29231F]/65 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                  <span className="font-manrope text-xs font-semibold">
                    Crafted for speed behind the counter &amp; warmth at the table
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCE_FORMATS.map((format, idx) => {
            const Icon = format.icon;
            return (
              <motion.article
                key={format.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="group rounded-2xl border border-[#E7E1D7] bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C58B55]/50 hover:shadow-elevated dark:border-[#2B332E] dark:bg-[#1B211E] dark:hover:border-[#D69B66]/60"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${format.accent} shadow-sm`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-manrope text-lg font-bold text-[#29231F] dark:text-[#F4F2ED]">
                  {format.title}
                </h3>
                <p className="mt-2 font-manrope text-sm leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
                  {format.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

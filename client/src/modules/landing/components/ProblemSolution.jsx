import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { CAFEFLOW_SOLUTIONS, TRADITIONAL_PAIN_POINTS } from '../data/landingData.js';

/**
 * Problem vs Solution Editorial Comparison Section (Section 7).
 */
export function ProblemSolution() {
  return (
    <section className="border-b border-[#E7E1D7] bg-[#F7F4ED] py-20 dark:border-[#2B332E] dark:bg-[#121614]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl">
            Running a food business is complicated. Managing it shouldn&apos;t be.
          </h2>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Traditional Way */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="rounded-3xl border border-[#E7E1D7] bg-[#F1EDE4] p-7 dark:border-[#2B332E] dark:bg-[#1B211E] sm:p-8"
          >
            <span className="inline-block rounded-full border border-[#D4CFC5] bg-white px-3 py-1 font-manrope text-[11px] font-bold uppercase tracking-wider text-[#817B73] dark:border-[#3C4640] dark:bg-[#242C27] dark:text-[#B8B6AE]">
              The traditional way
            </span>
            <h3 className="mt-4 font-fraunces text-2xl font-semibold text-[#29231F] dark:text-[#F4F2ED]">
              Fragmented tools &amp; manual guesswork
            </h3>
            <ul className="mt-6 space-y-3.5">
              {TRADITIONAL_PAIN_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 font-manrope text-sm text-[#5C564F] dark:text-[#B8B6AE]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FCECEB] text-[#D65C52] dark:bg-[#371F1D] dark:text-[#F6ACA6]">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* The CafeFlow Way */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="rounded-3xl border border-[#243D32] bg-[#243D32] p-7 text-[#F7F4ED] shadow-popover sm:p-8"
          >
            <span className="inline-block rounded-full bg-[#C58B55] px-3 py-1 font-manrope text-[11px] font-bold uppercase tracking-wider text-[#29231F]">
              The CafeFlow way
            </span>
            <h3 className="mt-4 font-fraunces text-2xl font-semibold text-white">
              One connected operational flow
            </h3>
            <ul className="mt-6 space-y-3.5">
              {CAFEFLOW_SOLUTIONS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 font-manrope text-sm text-[#E7E1D7]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16865A] text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

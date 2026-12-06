import { useState } from 'react';
import { Check, Layers, Sparkles } from 'lucide-react';
import {
  ADVANCED_MODE_FEATURES,
  SIMPLE_MODE_FEATURES,
} from '../data/landingData.js';
import { cn } from '../../../utils/cn.js';

/**
 * Section 11: Interactive Simple Mode vs Advanced Mode comparison.
 */
export function OperatingModes() {
  const [selectedMode, setSelectedMode] = useState('SIMPLE');

  return (
    <section className="border-b border-[#E7E1D7] bg-[#F1EDE4]/45 py-20 dark:border-[#2B332E] dark:bg-[#161B18] lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="font-manrope text-xs font-bold uppercase tracking-[0.18em] text-[#795B46] dark:text-[#D69B66]">
            Adaptive Workspace
          </span>
          <h2 className="mt-3 font-fraunces text-3xl font-semibold tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-4xl">
            Start simple. Unlock power as you grow.
          </h2>
          <p className="mt-4 font-manrope text-base text-[#795B46] dark:text-[#B8B6AE]">
            Switch between focused daily counter operations and full-scale
            inventory, procurement, and finance controls in one click inside your workspace.
          </p>

          {/* Interactive mode switcher */}
          <div className="mt-7 inline-flex rounded-xl border border-[#E7E1D7] bg-white p-1 shadow-sm dark:border-[#2B332E] dark:bg-[#1B211E]">
            <button
              type="button"
              onClick={() => setSelectedMode('SIMPLE')}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 font-manrope text-sm font-semibold transition-all',
                selectedMode === 'SIMPLE'
                  ? 'bg-[#243D32] text-[#F7F4ED] shadow-sm dark:bg-[#39614F]'
                  : 'text-[#795B46] hover:text-[#29231F] dark:text-[#B8B6AE] dark:hover:text-[#F4F2ED]'
              )}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Simple Mode
            </button>
            <button
              type="button"
              onClick={() => setSelectedMode('ADVANCED')}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg px-4 py-2 font-manrope text-sm font-semibold transition-all',
                selectedMode === 'ADVANCED'
                  ? 'bg-[#29231F] text-[#F7F4ED] shadow-sm dark:bg-[#C58B55] dark:text-[#181A18]'
                  : 'text-[#795B46] hover:text-[#29231F] dark:text-[#B8B6AE] dark:hover:text-[#F4F2ED]'
              )}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              Advanced Mode
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Simple Mode Card */}
          <div
            onClick={() => setSelectedMode('SIMPLE')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedMode('SIMPLE');
              }
            }}
            className={cn(
              'cursor-pointer rounded-3xl border p-8 transition-all duration-200',
              selectedMode === 'SIMPLE'
                ? 'border-[#243D32] bg-white shadow-elevated ring-2 ring-[#243D32]/15 dark:border-[#39614F] dark:bg-[#1B211E] dark:ring-[#39614F]/30'
                : 'border-[#E7E1D7] bg-white/75 hover:bg-white dark:border-[#2B332E] dark:bg-[#1B211E]/75 dark:hover:bg-[#1B211E]'
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#DCE8DA] px-3 py-1 font-manrope text-xs font-bold text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                  Default for New Cafes
                </span>
                <h3 className="mt-3 font-fraunces text-2xl font-semibold text-[#29231F] dark:text-[#F4F2ED]">
                  Simple Mode
                </h3>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#243D32] text-[#F7F4ED] dark:bg-[#39614F]">
                <Sparkles className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>

            <p className="mt-3 font-manrope text-sm leading-relaxed text-[#795B46] dark:text-[#B8B6AE]">
              Designed for owners and cashiers who want a clutter-free interface
              focused on billing speed, orders, menus, and tables.
            </p>

            <ul className="mt-6 space-y-3 border-t border-[#E7E1D7] pt-6 dark:border-[#2B332E]">
              {SIMPLE_MODE_FEATURES.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 font-manrope text-sm font-medium text-[#29231F] dark:text-[#F4F2ED]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#DCE8DA] text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Advanced Mode Card */}
          <div
            onClick={() => setSelectedMode('ADVANCED')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedMode('ADVANCED');
              }
            }}
            className={cn(
              'cursor-pointer rounded-3xl border p-8 transition-all duration-200',
              selectedMode === 'ADVANCED'
                ? 'border-[#C58B55] bg-[#29231F] text-[#F7F4ED] shadow-elevated ring-2 ring-[#C58B55]/30'
                : 'border-[#E7E1D7] bg-[#29231F]/95 text-[#F7F4ED] hover:bg-[#29231F]'
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="rounded-full bg-[#C58B55]/20 px-3 py-1 font-manrope text-xs font-bold text-[#E6D6C4]">
                  Full Operational Suite
                </span>
                <h3 className="mt-3 font-fraunces text-2xl font-semibold text-white">
                  Advanced Mode
                </h3>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C58B55] text-[#29231F]">
                <Layers className="h-6 w-6" aria-hidden="true" />
              </div>
            </div>

            <p className="mt-3 font-manrope text-sm leading-relaxed text-[#E7E1D7]/80">
              Unlocks everything in Simple Mode plus deep recipe costing, supplier
              procurement, staff attendance, RBAC roles, and financial analytics.
            </p>

            <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
              {ADVANCED_MODE_FEATURES.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3 font-manrope text-sm font-medium text-[#F7F4ED]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C58B55]/25 text-[#E6D6C4]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

import { ArrowRight, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';

/**
 * Section 13: Dark editorial Final Call-to-Action section.
 */
export function FinalCTA() {
  const { isAuthenticated } = useAuth();

  return (
    <section className="relative overflow-hidden bg-[#243D32] py-20 text-[#F7F4ED] lg:py-24">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#C58B55]/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#A8B5A0]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <span className="font-manrope text-xs font-bold uppercase tracking-[0.2em] text-[#C58B55]">
          Ready When You Are
        </span>
        <h2 className="mt-4 font-fraunces text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.1]">
          Your next chapter in hospitality starts here.
        </h2>
        <p className="mx-auto mt-5 max-w-2xl font-manrope text-base leading-relaxed text-[#E7E1D7]/80 sm:text-lg">
          Set up your cafe, customize your menu and QR tables, and bring your
          counter, kitchen, and inventory into one calm, reliable flow.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            to={isAuthenticated ? '/app' : '/register'}
            className="inline-flex items-center gap-2 rounded-xl bg-[#C58B55] px-7 py-3.5 font-manrope text-sm font-bold text-[#29231F] shadow-sm transition-all hover:bg-[#d39a65]"
          >
            {isAuthenticated ? 'Open Workspace' : 'Start Free'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <a
            href="#showcase"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-7 py-3.5 font-manrope text-sm font-semibold text-white transition-all hover:bg-white/15"
          >
            <PlayCircle className="h-4 w-4 text-[#C58B55]" aria-hidden="true" />
            Explore Product
          </a>
        </div>
      </div>
    </section>
  );
}

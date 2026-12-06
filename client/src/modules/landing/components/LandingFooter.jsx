import { Coffee } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Section 14: Clean hospitality SaaS footer with verified routes & anchors only.
 */
export function LandingFooter() {
  return (
    <footer className="border-t border-[#E7E1D7] bg-[#29231F] text-[#E7E1D7]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#243D32] text-[#F7F4ED]">
                <Coffee className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-manrope text-lg font-extrabold tracking-tight text-white">
                CafeFlow
              </span>
            </Link>
            <p className="mt-4 max-w-xs font-manrope text-sm leading-relaxed text-[#E7E1D7]/70">
              The Operating System for Hospitality. Designed for modern Indian
              cafes, bakeries, restaurants, and cloud kitchens.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="font-manrope text-xs font-bold uppercase tracking-widest text-[#C58B55]">
              Product
            </h3>
            <ul className="mt-4 space-y-2.5 font-manrope text-sm text-[#E7E1D7]/80">
              <li>
                <a href="#showcase" className="transition-colors hover:text-white">
                  Interactive Showcase
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-white">
                  12 Core Modules
                </a>
              </li>
              <li>
                <a href="#workflow" className="transition-colors hover:text-white">
                  Connected Flow
                </a>
              </li>
            </ul>
          </div>

          {/* Solutions */}
          <div>
            <h3 className="font-manrope text-xs font-bold uppercase tracking-widest text-[#C58B55]">
              Solutions
            </h3>
            <ul className="mt-4 space-y-2.5 font-manrope text-sm text-[#E7E1D7]/80">
              <li>
                <a href="#solutions" className="transition-colors hover:text-white">
                  Cafes &amp; Bakeries
                </a>
              </li>
              <li>
                <a href="#solutions" className="transition-colors hover:text-white">
                  Restaurants &amp; Cloud Kitchens
                </a>
              </li>
              <li>
                <a href="#plans" className="transition-colors hover:text-white">
                  Multi-Branch &amp; Plans
                </a>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="font-manrope text-xs font-bold uppercase tracking-widest text-[#C58B55]">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 font-manrope text-sm text-[#E7E1D7]/80">
              <li>
                <Link to="/register" className="transition-colors hover:text-white">
                  Register Cafe
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition-colors hover:text-white">
                  Owner &amp; Staff Login
                </Link>
              </li>
              <li>
                <Link to="/app" className="transition-colors hover:text-white">
                  Open Workspace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#E7E1D7]/60 sm:flex-row">
          <p className="font-manrope">
            &copy; {new Date().getFullYear()} CafeFlow. Hospitality Operations Platform.
          </p>
          <p className="font-manrope">
            POS &middot; QR Ordering &middot; KDS &middot; Recipes &middot; GST Invoicing
          </p>
        </div>
      </div>
    </footer>
  );
}

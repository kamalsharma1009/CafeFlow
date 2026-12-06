import { useEffect, useState } from 'react';
import { ArrowRight, Coffee, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../../../components/ui/ThemeToggle.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { cn } from '../../../utils/cn.js';

const NAV_LINKS = [
  { label: 'Product', href: '#showcase' },
  { label: 'Features', href: '#features' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Plans', href: '#plans' },
];

/**
 * Sticky editorial navigation bar with mobile drawer.
 */
export function LandingNavbar() {
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-200',
        scrolled
          ? 'border-b border-[#E7E1D7] bg-[#F7F4ED]/90 shadow-card backdrop-blur-md dark:border-[#2B332E] dark:bg-[#121614]/90'
          : 'border-b border-transparent bg-[#F7F4ED]/75 backdrop-blur-sm dark:bg-[#121614]/75'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#243D32] text-[#F7F4ED] shadow-sm">
            <Coffee className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-manrope text-lg font-extrabold tracking-tight text-[#29231F] dark:text-[#F4F2ED]">
            CafeFlow
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 font-manrope text-sm font-semibold text-[#795B46] dark:text-[#B8B6AE] md:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-[#243D32] dark:hover:text-[#D69B66]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
            <Link
              to="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-[#243D32] px-4 py-2 font-manrope text-sm font-semibold text-[#F7F4ED] shadow-sm transition-colors hover:bg-[#193126]"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl px-3.5 py-2 font-manrope text-sm font-semibold text-[#29231F] transition-colors hover:bg-[#F1EDE4] dark:text-[#F4F2ED] dark:hover:bg-[#242C27]"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#243D32] px-4 py-2 font-manrope text-sm font-semibold text-[#F7F4ED] shadow-sm transition-colors hover:bg-[#193126]"
              >
                Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          )}
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to={isAuthenticated ? '/app' : '/register'}
              className="rounded-lg bg-[#243D32] px-3 py-1.5 font-manrope text-xs font-semibold text-[#F7F4ED]"
            >
              {isAuthenticated ? 'Workspace' : 'Get Started'}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E7E1D7] bg-white text-[#29231F] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#F4F2ED]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E7E1D7] bg-[#F7F4ED] px-4 pb-5 pt-3 dark:border-[#2B332E] dark:bg-[#161B18] md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 font-manrope text-sm font-semibold text-[#29231F] hover:bg-[#F1EDE4] dark:text-[#F4F2ED] dark:hover:bg-[#242C27]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-[#E7E1D7] pt-4 dark:border-[#2B332E]">
            {isAuthenticated ? (
              <Link
                to="/app"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#243D32] px-4 py-2.5 font-manrope text-sm font-semibold text-[#F7F4ED]"
              >
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl border border-[#E7E1D7] bg-white px-4 py-2.5 font-manrope text-sm font-semibold text-[#29231F] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#F4F2ED]"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#243D32] px-4 py-2.5 font-manrope text-sm font-semibold text-[#F7F4ED]"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

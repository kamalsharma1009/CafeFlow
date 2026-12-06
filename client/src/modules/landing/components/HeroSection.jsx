import { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, ChefHat, Package, QrCode, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../hooks/useAuth.js';
import { useScenePreferences } from '../hooks/useReducedMotion.js';

const Hero3DScene = lazy(() => import('./Hero3DScene.jsx'));

function HeroStaticFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-3xl border border-[#E7E1D7] bg-[#29231F] shadow-popover">
      <img
        src="/images/hero-coffee.jpg"
        alt="CafeFlow espresso cup and hospitality platform"
        className="h-full w-full object-cover opacity-90"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#29231F]/80 via-transparent to-transparent" />
      <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/15 bg-[#29231F]/85 p-3.5 text-[#F7F4ED] backdrop-blur-md">
        <p className="font-manrope text-xs font-bold text-[#C58B55]">
          POS · Kitchen Display · Recipe Stock
        </p>
        <p className="mt-0.5 font-manrope text-xs text-[#E7E1D7]">
          Unified hospitality operations in real time
        </p>
      </div>
    </div>
  );
}

/**
 * Full-screen Editorial Hero Section with lazy-loaded 3D hospitality centerpiece.
 */
export function HeroSection() {
  const { isAuthenticated } = useAuth();
  const { shouldRender3D } = useScenePreferences();

  return (
    <section className="relative overflow-hidden border-b border-[#E7E1D7] bg-[#F7F4ED] dark:border-[#2B332E] dark:bg-[#121614]">
      {/* Subtle Warm Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-[34rem] w-[34rem] rounded-full bg-[#C58B55]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#A8B5A0]/20 blur-3xl"
      />

      <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
        {/* Left: Editorial Copy & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="space-y-6 lg:col-span-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E7E1D7] bg-[#F1EDE4] px-3.5 py-1.5 font-manrope text-[11px] font-bold uppercase tracking-[0.14em] text-[#795B46] dark:border-[#2B332E] dark:bg-[#1B211E] dark:text-[#D69B66]">
            <Sparkles className="h-3.5 w-3.5 text-[#C58B55]" aria-hidden="true" />
            The Operating System for Hospitality
          </div>

          <h1 className="font-manrope text-4xl font-extrabold leading-[1.08] tracking-tight text-[#29231F] dark:text-[#F4F2ED] sm:text-5xl lg:text-6xl">
            Your entire cafe.{' '}
            <span className="block font-fraunces font-semibold italic text-[#243D32] dark:text-[#8EE0BC]">
              One beautiful flow.
            </span>
          </h1>

          <p className="max-w-xl font-manrope text-base leading-relaxed text-[#5C564F] dark:text-[#B8B6AE] sm:text-lg">
            From the first order to the final bill, manage your cafe, restaurant and entire food
            business from one intelligent platform.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <a
              href="#showcase"
              className="inline-flex items-center gap-2 rounded-xl bg-[#243D32] px-6 py-3.5 font-manrope text-sm font-bold text-[#F7F4ED] shadow-card transition-all hover:bg-[#193126] dark:bg-[#39614F] dark:hover:bg-[#477862]"
            >
              Explore CafeFlow
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              to={isAuthenticated ? '/app' : '/register'}
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4CFC5] bg-white px-6 py-3.5 font-manrope text-sm font-bold text-[#29231F] transition-colors hover:bg-[#F1EDE4] dark:border-[#3C4640] dark:bg-[#1B211E] dark:text-[#F4F2ED] dark:hover:bg-[#242C27]"
            >
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
            </Link>
          </div>

          <p className="font-manrope text-xs font-medium text-[#817B73] dark:text-[#8E8D86]">
            Built for independent cafes, growing restaurants and ambitious food businesses.
          </p>
        </motion.div>

        {/* Right: 3D Hospitality Composition + Floating Ecosystem Cards */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1, ease: 'easeOut' }}
          className="relative lg:col-span-6"
        >
          <div className="relative h-[340px] w-full rounded-3xl border border-[#E7E1D7] bg-gradient-to-br from-[#F1EDE4] via-[#F7F4ED] to-[#DCE8DA]/45 shadow-popover dark:border-[#2B332E] dark:from-[#1B211E] dark:via-[#161B18] dark:to-[#20332A]/60 sm:h-[430px] lg:h-[490px]">
            {shouldRender3D ? (
              <Suspense fallback={<HeroStaticFallback />}>
                <Hero3DScene />
              </Suspense>
            ) : (
              <HeroStaticFallback />
            )}

            {/* Floating Ecosystem UI Callouts (Desktop/Tablet) */}
            <div className="pointer-events-none hidden sm:block">
              <div className="absolute left-4 top-4 flex items-center gap-2.5 rounded-xl border border-[#E7E1D7] bg-white/95 px-3 py-2 shadow-card backdrop-blur-sm dark:border-[#2B332E] dark:bg-[#1B211E]/95">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DCE8DA] text-[#243D32] dark:bg-[#20332A] dark:text-[#8EE0BC]">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div className="font-manrope">
                  <p className="text-[11px] font-bold text-[#29231F] dark:text-[#F4F2ED]">Central Order Engine</p>
                  <p className="text-[10px] text-[#817B73] dark:text-[#B8B6AE]">POS · QR · Online Unified</p>
                </div>
              </div>

              <div className="absolute right-4 top-4 flex items-center gap-2.5 rounded-xl border border-[#E7E1D7] bg-white/95 px-3 py-2 shadow-card backdrop-blur-sm dark:border-[#2B332E] dark:bg-[#1B211E]/95">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F7EDE2] text-[#C58B55] dark:bg-[#33261B] dark:text-[#D69B66]">
                  <ChefHat className="h-4 w-4" />
                </span>
                <div className="font-manrope">
                  <p className="text-[11px] font-bold text-[#29231F] dark:text-[#F4F2ED]">Kitchen Display</p>
                  <p className="text-[10px] text-[#817B73] dark:text-[#B8B6AE]">Live Socket.IO Sync</p>
                </div>
              </div>

              <div className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-xl border border-[#E7E1D7] bg-white/95 px-3 py-2 shadow-card backdrop-blur-sm dark:border-[#2B332E] dark:bg-[#1B211E]/95">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#243D32] text-white dark:bg-[#39614F]">
                  <Package className="h-4 w-4" />
                </span>
                <div className="font-manrope">
                  <p className="text-[11px] font-bold text-[#29231F] dark:text-[#F4F2ED]">Recipe Stock</p>
                  <p className="text-[10px] text-[#817B73] dark:text-[#B8B6AE]">18g Beans Reserved</p>
                </div>
              </div>

              <div className="absolute bottom-4 right-4 flex items-center gap-2.5 rounded-xl border border-[#E7E1D7] bg-white/95 px-3 py-2 shadow-card backdrop-blur-sm dark:border-[#2B332E] dark:bg-[#1B211E]/95">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F1EDE4] text-[#795B46] dark:bg-[#242C27] dark:text-[#D69B66]">
                  <QrCode className="h-4 w-4" />
                </span>
                <div className="font-manrope">
                  <p className="text-[11px] font-bold text-[#29231F] dark:text-[#F4F2ED]">Table QR</p>
                  <p className="text-[10px] text-[#817B73] dark:text-[#B8B6AE]">Zero-App Guest Order</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

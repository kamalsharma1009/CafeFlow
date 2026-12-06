import { MotionConfig } from 'framer-motion';
import { AudienceSection } from '../components/AudienceSection.jsx';
import { FeaturesGrid } from '../components/FeaturesGrid.jsx';
import { FinalCTA } from '../components/FinalCTA.jsx';
import { HeroSection } from '../components/HeroSection.jsx';
import { LandingFooter } from '../components/LandingFooter.jsx';
import { LandingNavbar } from '../components/LandingNavbar.jsx';
import { MultiBranchSection } from '../components/MultiBranchSection.jsx';
import { OperatingModes } from '../components/OperatingModes.jsx';
import { ProblemSolution } from '../components/ProblemSolution.jsx';
import { ProductShowcase } from '../components/ProductShowcase.jsx';
import { WorkflowStory } from '../components/WorkflowStory.jsx';

/**
 * CafeFlow immersive 3D & editorial SaaS landing page.
 */
export function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F7F4ED] text-[#29231F] transition-colors duration-200 selection:bg-[#C58B55]/25 selection:text-[#29231F] dark:bg-[#121614] dark:text-[#F4F2ED] dark:selection:text-[#F4F2ED]">
        <LandingNavbar />
        <main>
          <HeroSection />
          <ProductShowcase />
          <ProblemSolution />
          <FeaturesGrid />
          <WorkflowStory />
          <AudienceSection />
          <OperatingModes />
          <MultiBranchSection />
          <FinalCTA />
        </main>
        <LandingFooter />
      </div>
    </MotionConfig>
  );
}

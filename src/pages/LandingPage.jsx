import { useState, lazy, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Hero from "../components/landing/Hero";
import Features from "../components/landing/Features";
import HowItWorks from "../components/landing/HowItWorks";
import Universities from "../components/landing/Universities";
import Scholarships from "../components/landing/Scholarships";
import DashboardPreview from "../components/landing/DashboardPreview";
import Testimonials from "../components/landing/Testimonials";
import Pricing from "../components/landing/Pricing";
import FAQ from "../components/landing/FAQ";
import FinalCTA from "../components/landing/FinalCTA";
import GlobalEducationBackground from "../components/landing/GlobalEducationBackground";
import { useTheme } from "../context/ThemeContext";

const GlobalJourneyIntro = lazy(() => import("../components/intro/GlobalJourneyIntro"));

function LandingPage() {
  const { isLight } = useTheme();
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return sessionStorage.getItem("admify_intro_seen") !== "true";
    } catch {
      return false;
    }
  });

  const handleIntroComplete = () => {
    try {
      sessionStorage.setItem("admify_intro_seen", "true");
      window.dispatchEvent(new Event("admify_intro_finished"));
    } catch {
      // Storage unavailable
    }
    setShowIntro(false);
  };

  return (
    <>
      <div data-keep-dark="true">
        <AnimatePresence>
          {showIntro && (
            <Suspense fallback={<div className="fixed inset-0 bg-[#020614] z-[9999]" />}>
              <GlobalJourneyIntro onComplete={handleIntroComplete} />
            </Suspense>
          )}
        </AnimatePresence>
      </div>

      <div className={`min-h-screen font-sans relative transition-colors duration-300 ${
        isLight
          ? "bg-[#EBEDF0] text-slate-900 selection:bg-cyan-500/20 selection:text-slate-900"
          : "bg-[#050B1F] text-slate-200 selection:bg-cyan-500/30 selection:text-cyan-200"
      }`}>
        <Navbar />
        {/* Subtle Live Global Education Network Background */}
        <GlobalEducationBackground />

        <main className="relative z-10">
          <Hero />
          <Features />
          <HowItWorks />
          <Universities />
          <Scholarships />
          <DashboardPreview />
          <Testimonials />
          <Pricing />
          <FAQ />
          <FinalCTA />
        </main>
        <Footer />
      </div>
    </>
  );
}

export default LandingPage;

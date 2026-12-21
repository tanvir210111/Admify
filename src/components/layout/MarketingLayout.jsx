import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";

// Scroll to top helper
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function MarketingLayout() {
  const location = useLocation();
  const { isLight } = useTheme();

  return (
    <div className={`min-h-screen font-sans flex flex-col relative overflow-x-hidden ${
      isLight
        ? "bg-[#E6EEF8] text-slate-900 selection:bg-blue-500/20 selection:text-blue-900"
        : "bg-slate-950 text-slate-200 selection:bg-primary-500/30 selection:text-primary-200"
    }`}>
      <ScrollToTop />

      {/* Background ambient effects (GPU radial washes, zero blur filter lag) */}
      <div
        className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(50% 45% at 15% 10%, rgba(186, 230, 253, 0.42) 0%, transparent 70%), radial-gradient(45% 45% at 85% 40%, rgba(199, 210, 254, 0.3) 0%, transparent 70%)"
            : "radial-gradient(50% 50% at 10% 10%, rgba(124, 58, 237, 0.1) 0%, transparent 70%), radial-gradient(45% 50% at 85% 45%, rgba(30, 58, 138, 0.12) 0%, transparent 70%)",
        }}
      />

      <Navbar />

      {/* Main Content Area with Page Transitions */}
      <main className="flex-grow pt-24 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
    </div>
  );
}

export default MarketingLayout;

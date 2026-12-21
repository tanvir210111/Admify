import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, Globe2 } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function FinalCTA() {
  const { isLight } = useTheme();
  return (
    <section className={`py-24 md:py-32 relative z-10 overflow-hidden border-t ${
      isLight
        ? "bg-white border-slate-200"
        : "bg-[#050B1F] border-slate-800/80"
    }`}>
      {/* Background Horizon Wash (zero heavy Gaussian blur) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(60% 60% at 50% 95%, rgba(186, 230, 253, 0.55) 0%, transparent 70%), radial-gradient(45% 40% at 50% 35%, rgba(199, 210, 254, 0.35) 0%, transparent 70%)"
            : "radial-gradient(60% 60% at 50% 95%, rgba(6, 182, 212, 0.12) 0%, transparent 70%), radial-gradient(45% 40% at 50% 35%, rgba(147, 51, 234, 0.1) 0%, transparent 70%)",
        }}
      />

      <div className="container mx-auto px-6 relative z-10 text-center max-w-4xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-xs font-bold tracking-widest uppercase ${
            isLight
              ? "bg-sky-50 border-sky-200 text-blue-700"
              : "bg-[#0B1228] border-cyan-400/35 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.2)]"
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>Your Dream Has No Borders</span>
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          className={`text-4xl sm:text-5xl md:text-6xl font-black mb-6 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
        >
          Your Global Future{" "}
          <span className={`bg-gradient-to-r bg-clip-text text-transparent ${isLight ? "from-sky-600 via-blue-600 to-indigo-600" : "from-cyan-300 via-sky-300 to-blue-400"}`}>
            Starts Here.
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className={`text-base sm:text-lg md:text-xl font-normal max-w-2xl mx-auto mb-10 leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
        >
          Explore your options, find your best-fit universities, and build your path to studying abroad with AI-driven clarity.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <Link to="/register" className="w-full sm:w-auto">
            <button className={`w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl text-white font-bold text-base md:text-lg hover:-translate-y-0.5 transition-all cursor-pointer ${
              isLight
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_10px_24px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_14px_28px_-6px_rgba(37,99,235,0.55)]"
                : "bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:shadow-[0_0_35px_rgba(6,182,212,0.6)]"
            }`}>
              <span>Get AI Recommendations</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>

          <Link to="/university-search" className="w-full sm:w-auto">
            <button className={`w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl border font-semibold text-base md:text-lg transition-[transform,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5 cursor-pointer ${
              isLight
                ? "bg-white border-slate-300 hover:border-blue-400 text-slate-800 hover:bg-slate-50 shadow-sm"
                : "bg-[#0B1228] border-slate-700/80 hover:border-cyan-400/40 text-white hover:bg-slate-800/60"
            }`}>
              <Compass className={`w-5 h-5 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
              <span>Explore Universities</span>
            </button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

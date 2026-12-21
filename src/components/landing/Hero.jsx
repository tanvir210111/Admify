import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Sparkles,
  Globe2,
  GraduationCap,
  Building2,
  Plane,
  Compass,
} from "lucide-react";
import AnimatedCounter from "../ui/AnimatedCounter";
import { useTheme } from "../../context/ThemeContext";

const TRUST_UNIVERSITIES = [
  { code: "US", name: "Stanford University", style: "font-serif font-bold tracking-wide" },
  { code: "UK", name: "University of Oxford", style: "font-serif font-bold tracking-wide" },
  { code: "CH", name: "ETH Zürich", style: "font-sans font-bold tracking-wide" },
  { code: "CA", name: "University of Toronto", style: "font-sans font-bold tracking-wide" },
  { code: "US", name: "MIT", style: "font-sans font-black tracking-tight" },
  { code: "DE", name: "TU Munich", style: "font-sans font-bold tracking-wide" },
  { code: "IT", name: "Politecnico di Milano", style: "font-serif font-bold tracking-wide" },
  { code: "AU", name: "University of Melbourne", style: "font-sans font-bold tracking-wide" },
  { code: "JP", name: "University of Tokyo", style: "font-serif font-bold tracking-wide" },
];

function Hero() {
  const { isLight } = useTheme();
  return (
    <>
      <section className="relative pt-32 pb-20 md:pt-44 md:pb-28 overflow-hidden z-10">
        <div className="container mx-auto px-6 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">
            {/* ── Left Column: Headline, Value Proposition, CTAs, and Stats ── */}
            <div className="flex-1 text-center lg:text-left">
              {/* Badge: AI-POWERED GLOBAL STUDY GUIDANCE */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className={`inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border mb-6 text-xs sm:text-sm font-bold ${
                  isLight
                    ? "bg-[#E2EBF5] border-blue-300/80 shadow-xs"
                    : "bg-[#0B1228] border-cyan-400/35 shadow-[0_0_20px_rgba(6,182,212,0.18)]"
                }`}
              >
                <span className="flex relative h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLight ? "bg-blue-500" : "bg-cyan-400"}`} />
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isLight ? "bg-blue-600" : "bg-cyan-400"}`} />
                </span>
                <span className={`tracking-[0.2em] uppercase text-[11px] sm:text-xs ${isLight ? "text-blue-700" : "text-cyan-300"}`}>
                  AI-Powered Global Study Guidance
                </span>
              </motion.div>

              {/* Main Headline: Your Global Education Journey Starts Here. */}
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1 }}
                className={`text-4xl sm:text-5xl md:text-6xl lg:text-[64px] font-black tracking-tight leading-[1.12] mb-6 ${isLight ? "text-slate-900" : "text-white"}`}
              >
                <span>Your Global Education </span>
                <span className={`bg-gradient-to-r bg-clip-text text-transparent block sm:inline ${
                  isLight
                    ? "from-sky-600 via-blue-600 to-indigo-600"
                    : "from-cyan-300 via-blue-400 to-purple-400"
                }`}>
                  Journey Starts Here.
                </span>
              </motion.h1>

              {/* Supporting Text */}
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.2 }}
                className={`text-base sm:text-lg md:text-xl max-w-2xl mb-8 mx-auto lg:mx-0 leading-relaxed font-normal ${isLight ? "text-slate-600" : "text-slate-300"}`}
              >
                Discover the right country, university, scholarship, and admission path with AI-powered guidance built around your profile.
              </motion.p>

              {/* CTAs */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.3 }}
                className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-5"
              >
                <Link to="/register" className="w-full sm:w-auto">
                  <button className={`w-full sm:w-auto flex justify-center items-center gap-2.5 px-8 py-4 rounded-xl text-white font-bold text-base md:text-lg hover:-translate-y-0.5 transition-[transform,box-shadow] duration-200 ease-out cursor-pointer ${
                    isLight
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_10px_24px_-6px_rgba(37,99,235,0.45)] hover:shadow-[0_14px_28px_-6px_rgba(37,99,235,0.55)]"
                      : "bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 shadow-[0_0_25px_rgba(6,182,212,0.4)] hover:shadow-[0_0_35px_rgba(6,182,212,0.6)]"
                  }`}>
                    <span>Get AI Recommendations</span>
                    <ArrowRight className="w-5 h-5 text-white" />
                  </button>
                </Link>
                <Link to="/university-search" className="w-full sm:w-auto">
                  <button className={`w-full sm:w-auto flex justify-center items-center gap-2 px-8 py-4 rounded-xl border font-semibold text-base md:text-lg transition-[transform,background-color,border-color] duration-200 ease-out hover:-translate-y-0.5 cursor-pointer ${
                    isLight
                      ? "bg-[#F3F7FC] border-slate-300 hover:border-blue-500 text-slate-800 hover:bg-blue-50 shadow-sm"
                      : "bg-[#0B1228] border-slate-700/70 hover:border-cyan-400/40 text-white hover:bg-slate-800/60"
                  }`}>
                    <Compass className={`w-5 h-5 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
                    <span>Explore Universities</span>
                  </button>
                </Link>
              </motion.div>

              {/* Supporting Micro-Line */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.45, duration: 0.6 }}
                className={`text-xs sm:text-sm font-semibold tracking-wider flex items-center justify-center lg:justify-start gap-2 mb-10 ${isLight ? "text-slate-500" : "text-slate-400/90"}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full inline-block ${isLight ? "bg-blue-600" : "bg-cyan-400"}`} />
                <span>Profile-based</span>
                <span className={isLight ? "text-slate-300" : "text-slate-600"}>•</span>
                <span>AI-powered</span>
                <span className={isLight ? "text-slate-300" : "text-slate-600"}>•</span>
                <span>Global</span>
              </motion.p>

              {/* Statistics Counter */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.4 }}
                className={`pt-8 border-t flex flex-wrap gap-6 sm:gap-10 md:gap-12 justify-center lg:justify-start ${isLight ? "border-slate-300/80" : "border-slate-800/80"}`}
              >
                <div className="flex items-center gap-3.5 group cursor-default">
                  <div className={`p-3 rounded-xl border transition-colors ${isLight ? "bg-blue-50 border-blue-200 shadow-xs group-hover:border-blue-400" : "bg-[#0B1228] border-cyan-500/25 group-hover:border-cyan-400/60 shadow-lg"}`}>
                    <GraduationCap className={`w-6 h-6 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
                  </div>
                  <div>
                    <h4 className={`text-2xl sm:text-3xl font-black leading-none tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                      <AnimatedCounter to={50} suffix="K+" />
                    </h4>
                    <p className={`text-xs sm:text-sm mt-1 font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>Students Guided</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 group cursor-default">
                  <div className={`p-3 rounded-xl border transition-colors ${isLight ? "bg-sky-50 border-sky-200 shadow-xs group-hover:border-sky-400" : "bg-[#0B1228] border-blue-500/25 group-hover:border-blue-400/60 shadow-lg"}`}>
                    <Building2 className={`w-6 h-6 ${isLight ? "text-sky-600" : "text-blue-400"}`} />
                  </div>
                  <div>
                    <h4 className={`text-2xl sm:text-3xl font-black leading-none tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                      <AnimatedCounter to={10} suffix="K+" />
                    </h4>
                    <p className={`text-xs sm:text-sm mt-1 font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>Universities Cataloged</p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 group cursor-default">
                  <div className={`p-3 rounded-xl border transition-colors ${isLight ? "bg-indigo-50 border-indigo-200 shadow-xs group-hover:border-indigo-400" : "bg-[#0B1228] border-purple-500/25 group-hover:border-purple-400/60 shadow-lg"}`}>
                    <Globe2 className={`w-6 h-6 ${isLight ? "text-indigo-600" : "text-purple-400"}`} />
                  </div>
                  <div>
                    <h4 className={`text-2xl sm:text-3xl font-black leading-none tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                      <AnimatedCounter to={45} suffix="+" />
                    </h4>
                    <p className={`text-xs sm:text-sm mt-1 font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>Study Destinations</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* ── Right Column: Authentic Admify AI Study Match Preview ── */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 w-full max-w-lg relative mt-6 lg:mt-0"
            >
              {/* Card Container */}
              <div className={`relative rounded-3xl p-6 sm:p-7 border ${
                isLight
                  ? "bg-[#F2F6FB] border-slate-300 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.18)]"
                  : "bg-[#0B1228] border-cyan-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
              }`}>
                {/* Header: AI Study Match & Live Pulse */}
                <div className={`flex items-center justify-between pb-5 border-b mb-5 ${isLight ? "border-slate-200" : "border-slate-800/80"}`}>
                  <div className="flex items-center gap-3">
                    {isLight ? (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
                        <Sparkles className="w-5 h-5 text-white" />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center p-0.5 shadow-md shadow-cyan-500/30">
                        <div className="w-full h-full rounded-[10px] bg-[#070b1a] flex items-center justify-center">
                          <Sparkles className="w-5 h-5 text-cyan-400" />
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className={`font-black text-base tracking-wide uppercase ${isLight ? "text-slate-900" : "text-white"}`}>AI Study Match</h3>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          isLight
                            ? "bg-sky-50 border-sky-200 text-blue-700"
                            : "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"
                        }`}>
                          LIVE
                        </span>
                      </div>
                      <p className={`text-xs flex items-center gap-1.5 mt-0.5 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${isLight ? "bg-emerald-500" : "bg-green-400"}`} />
                        <span>Analyzing student profile...</span>
                      </p>
                    </div>
                  </div>

                  {/* Top Match Rate */}
                  <div className={`px-3.5 py-1.5 rounded-full border font-extrabold text-sm tracking-wide ${
                    isLight
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                  }`}>
                    92% Match
                  </div>
                </div>

                {/* Profile Data Snapshot Chips */}
                <div className="mb-5">
                  <div className={`flex items-center justify-between text-xs mb-2 font-semibold ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                    <span className="uppercase tracking-wider">Candidate Profile</span>
                    <span className={`text-[11px] font-semibold ${isLight ? "text-blue-600" : "text-cyan-400"}`}>Verified Parameters</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between ${isLight ? "bg-[#E2EBF5] border-slate-300/80" : "bg-[#070e22] border-slate-800"}`}>
                      <span className={isLight ? "text-slate-700 font-medium" : "text-slate-400"}>Target Field</span>
                      <span className={`font-bold ${isLight ? "text-slate-950" : "text-white"}`}>Comp Science</span>
                    </div>
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between ${isLight ? "bg-[#E2EBF5] border-slate-300/80" : "bg-[#070e22] border-slate-800"}`}>
                      <span className={isLight ? "text-slate-700 font-medium" : "text-slate-400"}>CGPA Score</span>
                      <span className={`font-bold ${isLight ? "text-blue-800" : "text-cyan-300"}`}>3.42 / 4.0</span>
                    </div>
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between ${isLight ? "bg-[#E2EBF5] border-slate-300/80" : "bg-[#070e22] border-slate-800"}`}>
                      <span className={isLight ? "text-slate-700 font-medium" : "text-slate-400"}>IELTS Band</span>
                      <span className={`font-bold ${isLight ? "text-slate-950" : "text-white"}`}>7.0 Overall</span>
                    </div>
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between ${isLight ? "bg-[#E2EBF5] border-slate-300/80" : "bg-[#070e22] border-slate-800"}`}>
                      <span className={isLight ? "text-slate-700 font-medium" : "text-slate-400"}>Max Budget</span>
                      <span className={`font-bold ${isLight ? "text-emerald-800" : "text-emerald-400"}`}>$25,000 / yr</span>
                    </div>
                  </div>
                </div>

                {/* Recommended Destinations */}
                <div className={`mb-5 p-4 rounded-2xl border ${isLight ? "bg-[#E2EBF5] border-slate-300/80" : "bg-[#070e22] border-cyan-500/20"}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-wider block mb-2.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    Recommended Destinations & Programs
                  </span>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🇬🇧</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>United Kingdom</p>
                          <p className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>University of Manchester • MSc AI</p>
                        </div>
                      </div>
                      <span className={`font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>94% Fit</span>
                    </div>

                    <div className={`flex items-center justify-between text-xs pt-2 border-t ${isLight ? "border-slate-200" : "border-slate-800/80"}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-base">🇩🇪</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Germany</p>
                          <p className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>TU Munich • Informatics (Tuition-free)</p>
                        </div>
                      </div>
                      <span className={`font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>91% Fit</span>
                    </div>

                    <div className={`flex items-center justify-between text-xs pt-2 border-t ${isLight ? "border-slate-200" : "border-slate-800/80"}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-base">🇨🇦</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Canada</p>
                          <p className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>University of Waterloo • Co-op CS</p>
                        </div>
                      </div>
                      <span className={`font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>89% Fit</span>
                    </div>
                  </div>
                </div>

                {/* Action CTA inside Preview */}
                <Link to="/register" className="block">
                  <button className={`w-full py-3 rounded-xl text-white font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isLight
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-md hover:shadow-lg"
                      : "bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)]"
                  }`}>
                    <Plane className="w-4 h-4" />
                    <span>Generate Personalized Admission Roadmap</span>
                  </button>
                </Link>

                <p className="text-center text-[10px] text-slate-500 mt-3 font-medium">
                  Sample Live Profile Analysis • Powered by Admify Engine
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Trust / University Discovery Strip (Seamless Right -> Left Loop) ── */}
      <section className={`py-10 border-y relative z-10 overflow-hidden ${isLight ? "border-slate-300 bg-[#E2EBF5]" : "border-slate-800/70 bg-[#07142D]"}`}>
        <div className="container mx-auto px-6 text-center">
          <p className={`text-xs font-extrabold mb-7 uppercase tracking-[0.25em] ${isLight ? "text-blue-700" : "text-cyan-400/90"}`}>
            Explore Universities Around the World
          </p>
        </div>

        <div
          className="admify-marquee-wrapper relative w-full overflow-hidden select-none"
          style={{
            WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
            maskImage: "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          }}
        >
          <div className="admify-marquee-rtl">
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1}
                className={`flex items-center shrink-0 gap-10 sm:gap-14 md:gap-16 pr-10 sm:pr-14 md:pr-16 ${
                  isLight ? "text-slate-800" : "text-slate-300"
                }`}
              >
                {TRUST_UNIVERSITIES.map((uni, idx) => (
                  <div
                    key={`${dupIndex}-${idx}`}
                    className={`flex items-center gap-2.5 text-base sm:text-lg md:text-xl whitespace-nowrap opacity-85 hover:opacity-100 transition-opacity cursor-default ${uni.style} ${
                      isLight ? "hover:text-slate-950" : "hover:text-white"
                    }`}
                  >
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-sans font-extrabold tracking-wider border ${
                        isLight
                          ? "bg-[#D1DFEF] border-slate-300 text-blue-800"
                          : "bg-cyan-500/15 border-cyan-500/30 text-cyan-300"
                      }`}
                    >
                      {uni.code}
                    </span>
                    <span>{uni.name}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Hero;

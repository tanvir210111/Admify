import React from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Sparkles,
  Building2,
  Award,
  FileCheck,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Plane,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

function DashboardPreview() {
  const { isLight } = useTheme();
  return (
    <section className={`py-24 md:py-32 relative z-10 overflow-hidden ${isLight ? "bg-[#F4F7FB]" : "bg-[#050B1F]"}`}>
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-xs sm:text-sm font-bold tracking-widest uppercase ${
              isLight
                ? "bg-white border-sky-200 text-blue-700 shadow-sm"
                : "bg-[#0B1228] border-cyan-500/30 text-cyan-300"
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Student Workspace
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className={`text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-black mb-6 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
          >
            Everything in{" "}
            <span className={`bg-gradient-to-r bg-clip-text text-transparent ${isLight ? "from-sky-600 via-blue-600 to-indigo-600" : "from-cyan-400 via-blue-400 to-purple-400"}`}>
              One Place
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className={`text-base sm:text-lg md:text-xl font-normal leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
          >
            Manage your global study journey from profile building to application tracking.
          </motion.p>
        </div>

        {/* ── Realistic Admify Student Dashboard Mockup ── */}
        <motion.div
          initial={{ opacity: 0, y: 35 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative max-w-5xl mx-auto"
        >
          {/* Subtle Ambient Backlight */}
          <div className={`absolute -inset-2 rounded-[2.5rem] blur-2xl pointer-events-none bg-gradient-to-r ${
            isLight
              ? "from-sky-200/50 via-blue-100/40 to-indigo-200/50"
              : "from-cyan-500/15 via-blue-500/15 to-purple-500/15"
          }`} />

          {/* Dashboard Container Frame */}
          <div className={`relative rounded-2xl md:rounded-[2rem] border overflow-hidden ${
            isLight
              ? "border-slate-200 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)]"
              : "border-slate-700/80 bg-[#0B1228] shadow-2xl"
          }`}>
            {/* Top Window Chrome */}
            <div className={`h-11 border-b flex items-center justify-between px-5 ${
              isLight ? "bg-slate-50 border-slate-200" : "bg-[#070e22] border-slate-800"
            }`}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
              </div>

              <div className={`px-4 py-1 rounded-md border text-[11px] font-mono flex items-center gap-2 ${
                isLight
                  ? "bg-white border-slate-200 text-slate-600"
                  : "bg-[#050B1F] border-slate-800 text-slate-400"
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>admify.world/student/journey</span>
              </div>

              <div className={`text-[11px] font-bold flex items-center gap-1.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                <span>Dhaka</span>
                <span>✈</span>
                <span className={isLight ? "text-blue-600" : "text-cyan-300"}>Fall 2027 Intake</span>
              </div>
            </div>

            {/* Dashboard Inner Body */}
            <div className="flex flex-col md:flex-row min-h-[440px] md:min-h-[500px]">
              {/* Left Student Sidebar */}
              <div className={`hidden md:flex w-60 border-r p-5 flex-col justify-between ${
                isLight ? "border-slate-200 bg-slate-50/70" : "border-slate-800/80 bg-[#070e22]/90"
              }`}>
                <div className="space-y-6">
                  {/* Brand Header */}
                  <div className={`flex items-center gap-2.5 pb-4 border-b ${isLight ? "border-slate-200" : "border-slate-800"}`}>
                    <img src={isLight ? "/logo-mark-light.png" : "/logo-mark.png"} alt="Admify" className="w-7 h-7 object-contain" />
                    <div>
                      <p className={`font-bold text-sm leading-tight ${isLight ? "text-slate-900" : "text-white"}`}>Admify Student</p>
                      <p className={`text-[10px] font-medium ${isLight ? "text-blue-600" : "text-cyan-400"}`}>Verified Applicant</p>
                    </div>
                  </div>

                  {/* Nav links */}
                  <nav className="space-y-1.5 text-xs font-semibold">
                    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border ${
                      isLight
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : "bg-cyan-500/15 text-cyan-300 border-cyan-400/30"
                    }`}>
                      <LayoutDashboard className="w-4 h-4" />
                      <span>My Journey</span>
                    </div>
                    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}>
                      <Sparkles className="w-4 h-4" />
                      <span>AI Recommendations</span>
                    </div>
                    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}>
                      <Building2 className="w-4 h-4" />
                      <span>Universities (14)</span>
                    </div>
                    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}>
                      <Award className="w-4 h-4" />
                      <span>Scholarships ($45K)</span>
                    </div>
                    <div className={`flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors ${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-400 hover:text-white"}`}>
                      <FileCheck className="w-4 h-4" />
                      <span>Applications (3)</span>
                    </div>
                  </nav>
                </div>

                {/* Bottom Wallet / Credits indicator */}
                <div className={`p-3 rounded-xl border text-xs ${
                  isLight ? "bg-white border-slate-200" : "bg-[#050B1F] border-slate-800"
                }`}>
                  <div className={`flex items-center justify-between mb-1 ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                    <span>AI Credits</span>
                    <span className={`font-bold ${isLight ? "text-blue-600" : "text-cyan-300"}`}>120 pts</span>
                  </div>
                  <div className={`w-full rounded-full h-1.5 overflow-hidden ${isLight ? "bg-slate-200" : "bg-slate-800"}`}>
                    <div className={`h-full w-3/4 rounded-full bg-gradient-to-r ${isLight ? "from-blue-600 to-indigo-600" : "from-cyan-400 to-blue-500"}`} />
                  </div>
                </div>
              </div>

              {/* Main Workspace Panel */}
              <div className={`flex-1 p-5 md:p-8 overflow-hidden ${isLight ? "bg-white" : "bg-[#0B1228]"}`}>
                {/* 4 KPI Milestone Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
                  <div className={`p-3.5 md:p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#070e22] border-slate-800"}`}>
                    <span className={`text-[11px] uppercase tracking-wider font-semibold block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      Profile Strength
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-xl md:text-2xl font-extrabold ${isLight ? "text-blue-600" : "text-cyan-300"}`}>88%</span>
                      <span className={`text-[10px] font-bold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>Excellent</span>
                    </div>
                  </div>

                  <div className={`p-3.5 md:p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#070e22] border-slate-800"}`}>
                    <span className={`text-[11px] uppercase tracking-wider font-semibold block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      Matched Unis
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-xl md:text-2xl font-extrabold ${isLight ? "text-slate-900" : "text-white"}`}>14</span>
                      <span className={`text-[10px] font-medium ${isLight ? "text-blue-600" : "text-cyan-400"}`}>3 Countries</span>
                    </div>
                  </div>

                  <div className={`p-3.5 md:p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#070e22] border-slate-800"}`}>
                    <span className={`text-[11px] uppercase tracking-wider font-semibold block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      Active Apps
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-xl md:text-2xl font-extrabold ${isLight ? "text-slate-900" : "text-white"}`}>3</span>
                      <span className={`text-[10px] font-medium ${isLight ? "text-amber-600" : "text-yellow-400"}`}>In Progress</span>
                    </div>
                  </div>

                  <div className={`p-3.5 md:p-4 rounded-2xl border ${isLight ? "bg-slate-50 border-slate-200" : "bg-[#070e22] border-slate-800"}`}>
                    <span className={`text-[11px] uppercase tracking-wider font-semibold block mb-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                      Matched Grants
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className={`text-xl md:text-2xl font-extrabold ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>$45K</span>
                      <span className={`text-[10px] font-medium ${isLight ? "text-slate-500" : "text-slate-400"}`}>Eligible</span>
                    </div>
                  </div>
                </div>

                {/* Live Student Application Tracker */}
                <div className={`p-4 md:p-6 rounded-2xl border ${isLight ? "bg-slate-50/70 border-slate-200" : "bg-[#070e22] border-slate-800"}`}>
                  <div className={`flex items-center justify-between pb-3.5 border-b mb-3.5 ${isLight ? "border-slate-200" : "border-slate-800/80"}`}>
                    <div className="flex items-center gap-2">
                      <Plane className={`w-4 h-4 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
                      <h4 className={`text-sm font-bold uppercase tracking-wider ${isLight ? "text-slate-900" : "text-white"}`}>
                        Live Application Journey
                      </h4>
                    </div>
                    <span className={`text-xs font-semibold cursor-pointer hover:underline flex items-center gap-1 ${isLight ? "text-blue-600" : "text-cyan-400"}`}>
                      <span>View All</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="space-y-3">
                    {/* App 1 */}
                    <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${isLight ? "bg-white border-slate-200" : "bg-[#0B1228] border-slate-800"}`}>
                      <div className="flex items-center gap-3">
                        <span className="text-base">🇺🇸</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>Stanford University</p>
                          <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>M.S. Computer Science • Fall 2027</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 rounded-full border font-bold text-[10px] ${isLight ? "bg-sky-50 border-sky-200 text-blue-700" : "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"}`}>
                          94% Match
                        </span>
                        <span className={`px-2.5 py-1 rounded-full border font-medium text-[10px] flex items-center gap-1 ${isLight ? "bg-amber-50 border-amber-200 text-amber-700" : "bg-yellow-500/15 border-yellow-500/30 text-yellow-300"}`}>
                          <Clock className="w-3 h-3" /> Document Review
                        </span>
                      </div>
                    </div>

                    {/* App 2 */}
                    <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${isLight ? "bg-white border-slate-200" : "bg-[#0B1228] border-slate-800"}`}>
                      <div className="flex items-center gap-3">
                        <span className="text-base">🇬🇧</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>University of Oxford</p>
                          <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>MSc Advanced CS • Fall 2027</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 rounded-full border font-bold text-[10px] ${isLight ? "bg-sky-50 border-sky-200 text-blue-700" : "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"}`}>
                          91% Match
                        </span>
                        <span className={`px-2.5 py-1 rounded-full border font-medium text-[10px] flex items-center gap-1 ${isLight ? "bg-blue-50 border-blue-200 text-blue-700" : "bg-blue-500/15 border-blue-500/30 text-blue-300"}`}>
                          <CheckCircle2 className="w-3 h-3" /> Ready to Submit
                        </span>
                      </div>
                    </div>

                    {/* App 3 */}
                    <div className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${isLight ? "bg-white border-slate-200" : "bg-[#0B1228] border-slate-800"}`}>
                      <div className="flex items-center gap-3">
                        <span className="text-base">🇨🇦</span>
                        <div>
                          <p className={`font-bold ${isLight ? "text-slate-900" : "text-white"}`}>University of Toronto</p>
                          <p className={`text-[11px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>Master of Applied Computing • Fall 2027</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-1 rounded-full border font-bold text-[10px] ${isLight ? "bg-sky-50 border-sky-200 text-blue-700" : "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"}`}>
                          95% Match
                        </span>
                        <span className={`px-2.5 py-1 rounded-full border font-bold text-[10px] flex items-center gap-1 ${isLight ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"}`}>
                          <CheckCircle2 className="w-3 h-3" /> Offer Received
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default DashboardPreview;

import { motion } from "framer-motion";
import {
  Globe2,
  Coins,
  ShieldCheck,
  Award,
  FileCheck,
  Building2,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const features = [
  {
    icon: Globe2,
    title: "Direct $0-Fee Applications (৳0 Agency Split)",
    desc: "Apply directly to 23+ zero-application-fee universities using your 20 Free Welcome Credits—with zero hidden agency commission or lock-in.",
    color: "from-cyan-500 to-blue-500",
    lightColor: "from-sky-500 to-blue-600",
    badge: "Zero Bias",
  },
  {
    icon: Coins,
    title: "Local BDT Fee Clearance (No Int'l Card)",
    desc: "Pay official institutional application fees ($75–$125) locally via bKash, Nagad, Rocket, or Bank TrxID and let Admin clear university payments cleanly.",
    color: "from-emerald-500 to-teal-400",
    lightColor: "from-emerald-500 to-teal-600",
    badge: "BDT Settlement",
  },
  {
    icon: Building2,
    title: "Hybrid UniRep & Counselor Routing",
    desc: "Applications route directly to verified University Representatives—or an assigned Counselor submits externally with a live portal tracking reference.",
    color: "from-blue-500 to-indigo-500",
    lightColor: "from-blue-600 to-indigo-600",
    badge: "No Dead-Ends",
  },
  {
    icon: ShieldCheck,
    title: "Multi-Party Document Vault & Verification",
    desc: "Dynamic university-specific file uploads reviewed by Counselors, Admins, and UniReps (with built-in AI pre-checks) plus one-click re-upload support.",
    color: "from-purple-500 to-violet-500",
    lightColor: "from-indigo-500 to-violet-600",
    badge: "Audit Verified",
  },
  {
    icon: Award,
    title: "Official Offer PDF & Visa Checklist",
    desc: "Receive authentic Offer Letter PDFs directly in your dashboard, accept your offer with one click, and unlock a country-specific Visa Checklist.",
    color: "from-amber-500 to-orange-400",
    lightColor: "from-amber-500 to-orange-500",
    badge: "Offer to Visa",
  },
  {
    icon: FileCheck,
    title: "5-Role Real-Time Portal & Micro-Credits",
    desc: "Connects Students, Admin, Agencies, Counselors, and Universities over live Socket.io chat with transparent pay-per-action credits (1 CR = ৳100).",
    color: "from-sky-500 to-cyan-400",
    lightColor: "from-sky-500 to-blue-500",
    badge: "Zero Subscriptions",
  },
];

function Features() {
  const { isLight } = useTheme();
  return (
    <section id="features" className={`py-24 md:py-32 relative z-10 ${isLight ? "bg-white" : "bg-[#050B1F]"}`}>
      <div className="container mx-auto px-6 relative">
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-xs sm:text-sm font-bold tracking-widest uppercase ${
              isLight
                ? "bg-white border-sky-200 text-blue-700 shadow-sm"
                : "bg-[#0B1228] border-cyan-400/30 text-cyan-300"
            }`}
          >
            <span className={`w-2 h-2 rounded-full animate-pulse ${isLight ? "bg-blue-600" : "bg-cyan-400"}`} />
            Platform Execution Advantage
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className={`text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-black mb-6 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
          >
            Built to Execute Admissions,{" "}
            <span className={`bg-gradient-to-r bg-clip-text text-transparent ${isLight ? "from-sky-600 via-blue-600 to-indigo-600" : "from-cyan-400 via-blue-400 to-purple-400"}`}>
              Not Just Give Advice
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className={`text-base sm:text-lg md:text-xl font-normal leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
          >
            Free chatbots stop at generic text. Admify runs the real financial, verification, university routing, and visa infrastructure in one auditable workflow.
          </motion.p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 relative z-10">
          {features.map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className={`group relative p-7 md:p-8 rounded-3xl border transition-[transform,border-color,box-shadow] duration-200 ease-out flex flex-col justify-between ${
                isLight
                  ? "bg-white border-slate-200 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.08)] hover:border-cyan-400 hover:shadow-[0_14px_32px_-8px_rgba(6,182,212,0.16)]"
                  : "bg-[#0B1228] border-slate-800/80 hover:border-cyan-400/40 shadow-xl"
              }`}
            >
              <div>
                {/* Header with Icon and Badge */}
                <div className="flex items-center justify-between mb-6">
                  {isLight ? (
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.lightColor} shadow-sm flex items-center justify-center group-hover:scale-105 transition-transform duration-300`}
                    >
                      <feature.icon className="w-6 h-6 text-white" />
                    </div>
                  ) : (
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.color} p-[1.5px] shadow-lg shadow-cyan-500/10 group-hover:scale-105 transition-transform duration-300`}
                    >
                      <div className="w-full h-full rounded-[14px] bg-[#070e22] flex items-center justify-center">
                        <feature.icon className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  )}
                  <span className={`px-3 py-1 rounded-full border text-[11px] font-bold transition-colors ${
                    isLight
                      ? "bg-slate-100 border-slate-200 text-slate-600 group-hover:text-blue-700 group-hover:bg-blue-50 group-hover:border-blue-200"
                      : "bg-[#070e22] border-slate-800 text-slate-400 group-hover:text-cyan-300 group-hover:border-cyan-500/30"
                  }`}>
                    {feature.badge}
                  </span>
                </div>

                <h3 className={`text-xl font-bold mb-3 tracking-tight transition-colors ${
                  isLight ? "text-slate-900 group-hover:text-blue-700" : "text-white group-hover:text-cyan-300"
                }`}>
                  {feature.title}
                </h3>

                <p className={`leading-relaxed font-normal text-sm md:text-base ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                  {feature.desc}
                </p>
              </div>

              {/* Bottom Subtle Indicator */}
              <div className={`mt-6 pt-4 border-t flex items-center justify-between text-xs transition-colors font-semibold ${
                isLight ? "border-slate-100 text-slate-500 group-hover:text-blue-600" : "border-slate-800/60 text-slate-500 group-hover:text-cyan-400"
              }`}>
                <span>Explore Feature</span>
                <span className="transform group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Features;

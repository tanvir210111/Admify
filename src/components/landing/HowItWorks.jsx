import { motion } from "framer-motion";
import { UserCheck, ShieldCheck, Building2, Award, Plane } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const steps = [
  {
    step: "01",
    title: "Select Path & Upload Docs",
    desc: "Choose Direct Apply (20 CR on $0-fee universities) or optional Agency support and upload required credentials.",
    icon: UserCheck,
  },
  {
    step: "02",
    title: "Clear Fees & Verify",
    desc: "Settle paid institutional fees locally in BDT if required while Counselors & Admins verify every document cleanly.",
    icon: ShieldCheck,
  },
  {
    step: "03",
    title: "UniRep or External Apply",
    desc: "Case routes directly to the university's Admify Representative—or a Counselor applies externally with portal Ref.",
    icon: Building2,
  },
  {
    step: "04",
    title: "Offer Letter & Visa Checklist",
    desc: "Receive your verified Offer Letter PDF, accept your admission in one click, and complete your country Visa Checklist.",
    icon: Award,
  },
];

function HowItWorks() {
  const { isLight } = useTheme();
  return (
    <section className={`py-24 md:py-32 relative z-10 border-y ${
      isLight
        ? "bg-slate-50/70 border-slate-200"
        : "bg-[#07142D] border-slate-800/80"
    }`}>
      <div className="container mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16 md:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border mb-6 text-xs sm:text-sm font-bold tracking-widest uppercase ${
              isLight
                ? "bg-blue-50 border-blue-200 text-blue-700"
                : "bg-[#0B1228] border-blue-400/30 text-blue-300"
            }`}
          >
            <Plane className={`w-3.5 h-3.5 ${isLight ? "text-blue-600" : "text-blue-400"}`} />
            Clear 4-Step Pathway
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`text-3xl sm:text-4xl md:text-5xl lg:text-[52px] font-black mb-6 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
          >
            How Admify Works
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className={`text-base sm:text-lg md:text-xl font-normal leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
          >
            A connected, transparent process designed to eliminate guesswork and guide you from initial inquiry to campus arrival.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-6 relative max-w-7xl mx-auto">
          {/* Animated Connecting Flight Route Line (Desktop only) */}
          <div className="hidden md:block absolute top-[52px] left-[12%] w-[76%] h-[2px] z-0">
            <div className={`w-full h-full border-t-2 border-dashed ${isLight ? "border-blue-200" : "border-cyan-500/30"}`} />
            <motion.div
              initial={{ width: "0%" }}
              whileInView={{ width: "100%" }}
              viewport={{ once: true }}
              transition={{ duration: 1.8, ease: "easeInOut" }}
              className={`h-full bg-gradient-to-r ${isLight ? "from-sky-500 via-blue-600 to-indigo-600" : "from-cyan-400 via-blue-500 to-purple-500 shadow-[0_0_8px_rgba(34,211,238,0.7)]"}`}
            />
          </div>

          {steps.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 text-center group flex flex-col items-center"
            >
              {/* Node Badge with Step number */}
              <div className={`w-24 h-24 rounded-3xl border-2 flex flex-col items-center justify-center mb-6 relative transition-[border-color,background-color,box-shadow] duration-200 ease-out ${
                isLight
                  ? "bg-white border-blue-200 shadow-sm group-hover:border-blue-500 group-hover:bg-blue-50/70 group-hover:shadow-[0_12px_28px_-6px_rgba(37,99,235,0.2)]"
                  : "bg-[#0B1228] border-slate-700/80 shadow-xl group-hover:border-cyan-400/70 group-hover:shadow-[0_0_25px_rgba(34,211,238,0.3)]"
              }`}>
                <item.icon className={`w-6 h-6 mb-1 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
                <span className={`text-xs font-black tracking-wider transition-colors ${
                  isLight ? "text-slate-500 group-hover:text-blue-700" : "text-slate-400 group-hover:text-white"
                }`}>
                  {item.step}
                </span>
              </div>

              <h3 className={`text-xl font-bold mb-2.5 transition-colors ${
                isLight ? "text-slate-900 group-hover:text-blue-700" : "text-white group-hover:text-cyan-300"
              }`}>
                {item.title}
              </h3>

              <p className={`text-sm font-normal leading-relaxed max-w-xs ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                {item.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;

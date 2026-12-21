import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Award, BookOpen, GraduationCap } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import CountryFlag from "../ui/CountryFlag";

const universities = [
  {
    name: "Stanford University",
    country: "United States",
    flag: "🇺🇸",
    loc: "Stanford, California",
    rank: "#2 Global",
    img: "/stanford-university.png",
    fee: "$58,000 / yr",
    program: "M.S. Computer Science • AI",
    scholarship: "Merit Fellowships Available",
    match: "94% AI Match",
  },
  {
    name: "University of Oxford",
    country: "United Kingdom",
    flag: "🇬🇧",
    loc: "Oxford, England",
    rank: "#1 Global",
    img: "/university-of-oxford.webp",
    fee: "£36,500 / yr",
    program: "MSc Advanced Computer Science",
    scholarship: "Clarendon Fund Eligible",
    match: "91% AI Match",
  },
  {
    name: "University of Toronto",
    country: "Canada",
    flag: "🇨🇦",
    loc: "Toronto, Ontario",
    rank: "#21 Global",
    img: "/university-of-toronto.jpg",
    fee: "$48,000 CAD / yr",
    program: "Master of Science in Applied Computing",
    scholarship: "Dean's Merit Scholarship",
    match: "95% AI Match",
  },
  {
    name: "ETH Zürich",
    country: "Switzerland",
    flag: "🇨🇭",
    loc: "Zürich, Switzerland",
    rank: "#7 Global",
    img: "/eth-zurich.jpg",
    fee: "CHF 1,460 / yr",
    program: "Master in Computer Science",
    scholarship: "Excellence Scholarship (ESOP)",
    match: "89% AI Match",
  },
];

function Universities() {
  const { isLight } = useTheme();
  return (
    <section id="universities" className={`py-24 md:py-32 relative z-10 ${isLight ? "bg-[#D7E1EE]" : "bg-[#050B1F]"}`}>
      <div className="container mx-auto px-6 relative z-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-6">
          <div className="max-w-2xl">
            <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border mb-4 text-xs font-bold tracking-widest uppercase ${
              isLight ? "bg-white border-sky-200 text-blue-700 shadow-sm" : "bg-[#0B1228] border-cyan-500/30 text-cyan-300"
            }`}>
              <GraduationCap className="w-3.5 h-3.5" />
              Institutions Network
            </div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className={`text-3xl sm:text-4xl md:text-5xl font-black mb-4 tracking-tight leading-tight ${isLight ? "text-slate-900" : "text-white"}`}
            >
              Discover Universities{" "}
              <span className={`bg-gradient-to-r bg-clip-text text-transparent ${isLight ? "from-sky-600 via-blue-600 to-indigo-600" : "from-cyan-400 via-blue-400 to-purple-400"}`}>
                Around the World
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className={`text-base md:text-lg font-normal leading-relaxed ${isLight ? "text-slate-600" : "text-slate-300"}`}
            >
              Explore programs, compare universities, understand costs, and find options that match your goals.
            </motion.p>
          </div>

          <Link to="/university-search">
            <motion.button
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className={`px-6 py-3.5 rounded-xl border font-semibold transition-all flex items-center gap-2 group whitespace-nowrap cursor-pointer ${
                isLight
                  ? "bg-white border-slate-300 hover:border-blue-400 text-slate-800 shadow-sm hover:bg-slate-50"
                  : "bg-[#0B1228] border-slate-700 hover:border-cyan-400/50 text-white shadow-lg"
              }`}
            >
              <span>Explore All Universities</span>
              <ArrowRight className={`w-4 h-4 group-hover:translate-x-1 transition-transform ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
            </motion.button>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {universities.map((uni, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: i * 0.05, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className={`rounded-3xl overflow-hidden group cursor-pointer border transition-[transform,border-color,box-shadow] duration-200 ease-out flex flex-col justify-between ${
                isLight
                  ? "border-slate-300 bg-[#F2F6FB] shadow-[0_6px_24px_-6px_rgba(15,23,42,0.10)] hover:border-blue-500 hover:shadow-[0_16px_36px_-10px_rgba(37,99,235,0.18)]"
                  : "border-slate-800/80 bg-[#0B1228] shadow-xl hover:border-cyan-400/40 hover:shadow-[0_0_30px_rgba(6,182,212,0.2)]"
              }`}
            >
              <div>
                {/* University Image with Rank & AI Match badge */}
                <div className={`h-52 relative overflow-hidden ${isLight ? "bg-slate-100" : "bg-[#070e22]"}`}>
                  {!isLight && (
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1228] via-transparent to-transparent z-10" />
                  )}
                  <img
                    src={uni.img}
                    alt={uni.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full group-hover:scale-105 transition-transform duration-300 ${
                      uni.name === "Stanford University"
                        ? "object-contain bg-white/95 p-6"
                        : "object-cover"
                    }`}
                  />
                  {/* AI Match Badge */}
                  <div className={`absolute top-3.5 left-3.5 z-20 px-3 py-1 text-[11px] font-bold rounded-full border shadow-sm flex items-center gap-1.5 ${
                    isLight
                      ? "bg-white/95 text-blue-700 border-sky-200"
                      : "bg-[#050B1F]/90 text-cyan-300 border-cyan-400/40 shadow-lg"
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isLight ? "bg-blue-600" : "bg-cyan-400"}`} />
                    {uni.match}
                  </div>
                  {/* Rank Badge */}
                  <div className={`absolute top-3.5 right-3.5 z-20 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                    isLight
                      ? "bg-white/95 text-slate-800 border-slate-200 shadow-sm"
                      : "bg-slate-900/90 text-white border-slate-700"
                  }`}>
                    {uni.rank}
                  </div>
                </div>

                {/* Info Container */}
                <div className="p-5 sm:p-6">
                  <div className={`flex items-center gap-2 text-xs mb-1.5 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    <CountryFlag code={uni.country} flag={uni.flag} size={18} />
                    <span>{uni.country}</span>
                  </div>

                  <h3 className={`text-xl font-bold mb-1.5 transition-colors line-clamp-1 ${
                    isLight ? "text-slate-900 group-hover:text-blue-700" : "text-white group-hover:text-cyan-300"
                  }`}>
                    {uni.name}
                  </h3>

                  <div className={`flex items-center gap-1.5 text-xs mb-4 ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-blue-600" : "text-cyan-400"}`} />
                    <span>{uni.loc}</span>
                  </div>

                  <div className={`space-y-2 pt-3 border-t text-xs ${isLight ? "border-slate-100" : "border-slate-800/80"}`}>
                    <div className={`flex items-center gap-2 ${isLight ? "text-slate-700" : "text-slate-300"}`}>
                      <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-blue-600" : "text-blue-400"}`} />
                      <span className="line-clamp-1">{uni.program}</span>
                    </div>
                    <div className={`flex items-center gap-2 font-medium ${isLight ? "text-emerald-600" : "text-emerald-400"}`}>
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span className="line-clamp-1">{uni.scholarship}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer with Tuition & Action */}
              <div className={`px-5 sm:px-6 pb-5 pt-3 border-t flex items-center justify-between ${isLight ? "border-slate-100" : "border-slate-800/60"}`}>
                <div>
                  <span className="block text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                    Est. Tuition
                  </span>
                  <span className={`font-extrabold text-sm ${isLight ? "text-slate-900" : "text-white"}`}>
                    {uni.fee}
                  </span>
                </div>

                <Link to="/university-search">
                  <span className={`text-xs font-bold flex items-center gap-1 ${isLight ? "text-blue-600 group-hover:text-blue-700" : "text-cyan-400 group-hover:text-cyan-300"}`}>
                    View <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Universities;

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, SlidersHorizontal, MapPin, DollarSign, Award, Sparkles, Landmark, GraduationCap, BookOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { COUNTRY_CATALOG, universityDatabase } from "../../data/universityDetails";
import { api } from "../../lib/api";
import CountryFlag from "../../components/ui/CountryFlag";

function UniversitySearchPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCountry, setActiveCountry] = useState("all");
  const [activeDegree, setActiveDegree] = useState("all");
  const [activeDiscipline, setActiveDiscipline] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [apiUniversities, setApiUniversities] = useState([]);

  useEffect(() => {
    api.get("/api/universities")
      .then((res) => {
        if (res?.data?.universities?.length) setApiUniversities(res.data.universities);
      })
      .catch(() => {});
  }, []);

  const countries = [
    { code: "all", name: "All 20 Countries", flagCode: "GLOBAL" },
    ...COUNTRY_CATALOG.map((c) => ({ code: c.name.toLowerCase(), name: c.name, flagCode: c.code })),
  ];

  const degrees = [
    { code: "all", name: "All Levels" },
    { code: "undergrad", name: "Bachelor's Degree" },
    { code: "grad", name: "Master's / MBA" },
    { code: "phd", name: "Ph.D. / Doctorate" },
  ];

  const disciplines = [
    { code: "all", name: "All Majors & Fields" },
    { code: "computer", name: "Computer Science & AI" },
    { code: "data", name: "Data Science & Analytics" },
    { code: "business", name: "MBA & Business" },
    { code: "engineering", name: "Engineering & Robotics" },
    { code: "biomedical", name: "Medicine & Health" },
  ];

  const universities = useMemo(() => {
    const mergedMap = new Map();
    Object.entries(universityDatabase).forEach(([slug, u]) => {
      mergedMap.set(slug, {
        slug,
        name: u.name,
        location: u.location,
        country: (u.country || "").toLowerCase(),
        countryDisplay: u.country,
        ranking: u.rank || "QS Top Ranked",
        programs: u.programs || [],
        tuition: u.costs?.tuition || "Contact University",
        acceptanceRate: u.acceptanceRate || "Competitive",
        scholarshipsCount: u.scholarshipsList?.length || 1,
        applicationFee: u.applicationFee || "Standard",
        isZeroFee: Boolean(u.isZeroFee),
        tags: [
          u.type || "Public",
          u.isZeroFee ? "0 App Fee" : "Global Aid",
          `${(u.programs || []).length} Majors`,
          ...(u.scholarshipsList?.length ? ["Scholarships"] : []),
        ],
      });
    });

    apiUniversities.forEach((au) => {
      const slug = (au.slug || au.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-")) || "";
      if (!mergedMap.has(slug) && !mergedMap.has(slug.replace("university-of-oxford", "oxford-university"))) {
        mergedMap.set(slug, {
          slug,
          name: au.name,
          location: au.location || au.country,
          country: (au.country || "").toLowerCase(),
          countryDisplay: au.country,
          ranking: au.rank || "Accredited",
          programs: au.programs || [],
          tuition: au.costs?.tuition || "Competitive Tuition",
          acceptanceRate: au.acceptanceRate || "Selective",
          scholarshipsCount: au.scholarshipsList?.length || 1,
          applicationFee: au.applicationFee || "Standard",
          isZeroFee: Boolean(au.isZeroFee),
          tags: [au.type || "Public", `${(au.programs || []).length || 3} Majors`],
        });
      }
    });

    return Array.from(mergedMap.values());
  }, [apiUniversities]);

  const filteredUniversities = universities.filter((uni) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      uni.name.toLowerCase().includes(q) ||
      (uni.location || "").toLowerCase().includes(q) ||
      (uni.countryDisplay || "").toLowerCase().includes(q) ||
      uni.programs.some((p) => (p.name || "").toLowerCase().includes(q) || (p.subject || "").toLowerCase().includes(q)) ||
      uni.tags.some((tag) => tag.toLowerCase().includes(q));

    const matchesCountry =
      activeCountry === "all" ||
      uni.country === activeCountry ||
      (activeCountry === "united states" && uni.country === "usa") ||
      (activeCountry === "united kingdom" && uni.country === "uk");

    const matchesDegree =
      activeDegree === "all" ||
      uni.programs.some((p) => {
        const deg = (p.degree || "").toLowerCase();
        if (activeDegree === "undergrad") return deg.includes("b.") || deg.includes("bachelor");
        if (activeDegree === "grad") return deg.includes("m.") || deg.includes("master") || deg.includes("mba");
        if (activeDegree === "phd") return deg.includes("ph.d") || deg.includes("phd");
        return true;
      });

    const matchesDiscipline =
      activeDiscipline === "all" ||
      uni.programs.some(
        (p) =>
          (p.name || "").toLowerCase().includes(activeDiscipline) ||
          (p.subject || "").toLowerCase().includes(activeDiscipline) ||
          (p.department || "").toLowerCase().includes(activeDiscipline)
      );

    return matchesSearch && matchesCountry && matchesDegree && matchesDiscipline;
  });

  return (
    <div className="py-12 md:py-20 relative">
      <div className="container mx-auto px-6">
        
        {/* Header Title */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500/10 border border-primary-500/30 text-primary-300 text-sm font-semibold mb-6 shadow-[0_0_15px_rgba(124,58,237,0.15)]"
          >
            <Landmark className="w-4 h-4" />
            Discover Your Academic Future
          </motion.div>
          <h1 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight mb-6">
            Global University <span className="bg-gradient-to-r from-primary-400 to-blue-400 bg-clip-text text-transparent">Search</span>
          </h1>
          <p className="text-slate-300 text-lg font-light leading-relaxed">
            Search, filter, and evaluate admission probabilities at 4,000+ high-ranking international colleges and universities mapped with our customized AI models.
          </p>
        </div>

        {/* Global Search and Tab Filtering Section */}
        <div className="max-w-5xl mx-auto mb-12">
          <div className="flex flex-col md:flex-row gap-4 items-stretch justify-between mb-8">
            
            {/* Elegant Search Bar Input */}
            <div className="relative flex-grow">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by university name, city or specific tags (e.g. STEM, Tuition Free)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/50 rounded-2xl pl-14 pr-6 py-4.5 text-white placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all font-light"
              />
            </div>

            {/* Filter Toggle Button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2.5 px-6 py-4.5 rounded-2xl border transition-all font-bold text-sm shrink-0 ${
                showFilters 
                  ? "bg-primary-600/20 border-primary-500 text-primary-300 shadow-[0_0_15px_rgba(124,58,237,0.25)]" 
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="w-5 h-5" />
              Filters
            </button>
          </div>

          {/* Quick Country Tabs */}
          <div className="flex gap-2.5 overflow-x-auto pb-3.5 custom-scrollbar border-b border-slate-850">
            {countries.map((c) => (
              <button
                key={c.code}
                onClick={() => setActiveCountry(c.code)}
                className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all shrink-0 border flex items-center gap-2 ${
                  activeCountry === c.code 
                    ? "bg-slate-800 border-slate-700 text-white shadow-lg shadow-black/20" 
                    : "bg-slate-900/30 border-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <CountryFlag code={c.flagCode} size={16} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>

          {/* Collapsible Filter Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="bg-slate-900/40 border border-slate-800 rounded-3xl p-6 mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                  
                  {/* Degree Filter Selector */}
                  <div>
                    <label className="block text-slate-400 text-xs uppercase tracking-wider font-bold mb-3">Degree Level</label>
                    <div className="grid grid-cols-2 gap-2">
                      {degrees.map((d) => (
                        <button
                          key={d.code}
                          onClick={() => setActiveDegree(d.code)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border text-center transition-all ${
                            activeDegree === d.code 
                              ? "bg-primary-600/20 border-primary-500 text-primary-300" 
                              : "bg-slate-950 border-slate-850 text-slate-400 hover:text-white"
                          }`}
                        >
                          {d.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Discipline / field selector */}
                  <div>
                    <label className="block text-slate-400 text-xs uppercase tracking-wider font-bold mb-3">Discipline / Academic Field</label>
                    <div className="grid grid-cols-2 gap-2">
                      {disciplines.map((field) => (
                        <button
                          key={field.code}
                          onClick={() => setActiveDiscipline(field.code)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border text-center transition-all ${
                            activeDiscipline === field.code 
                              ? "bg-blue-600/20 border-blue-500 text-blue-300" 
                              : "bg-slate-950 border-slate-850 text-slate-400 hover:text-white"
                          }`}
                        >
                          {field.name}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Results Info */}
        <div className="max-w-5xl mx-auto flex justify-between items-center mb-8">
          <p className="text-slate-400 text-sm font-light">
            Showing <span className="text-white font-bold">{filteredUniversities.length}</span> matching institutions
          </p>
          {(activeCountry !== "all" || activeDegree !== "all" || activeDiscipline !== "all" || searchQuery !== "") && (
            <button
              onClick={() => {
                setActiveCountry("all");
                setActiveDegree("all");
                setActiveDiscipline("all");
                setSearchQuery("");
              }}
              className="text-primary-400 hover:text-primary-300 text-xs font-bold transition-all"
            >
              Clear All Filters
            </button>
          )}
        </div>

        {/* Universities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto mb-20">
          <AnimatePresence mode="popLayout">
            {filteredUniversities.length > 0 ? (
              filteredUniversities.map((uni, idx) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4 }}
                  key={uni.name}
                  className="glass rounded-3xl p-6.5 border border-slate-700/60 hover:border-slate-500/80 transition-all flex flex-col justify-between shadow-xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/5 rounded-full blur-xl" />

                  {/* Card Top */}
                  <div>
                    <div className="flex justify-between items-start gap-4 mb-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-cyan-400 mb-0.5">
                          <CountryFlag country={uni.countryDisplay} size={15} />
                          <span>{uni.countryDisplay}</span>
                        </span>
                        <h3 className="text-white font-extrabold text-lg md:text-xl tracking-tight leading-snug">
                          {uni.name}
                        </h3>
                        <p className="text-slate-400 text-xs md:text-sm flex items-center gap-1.5 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" /> {uni.location}
                        </p>
                      </div>

                      {/* Rank & Scholarship Badge */}
                      <div className="shrink-0 text-right">
                        <div className="px-3 py-1 rounded-full text-xs font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                          <Award className="w-3 h-3 text-amber-400" />
                          {uni.ranking}
                        </div>
                        <span className="text-[10px] text-emerald-400 font-bold block mt-1 uppercase tracking-wide">
                          {uni.scholarshipsCount} Scholarship{uni.scholarshipsCount > 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>

                    {/* Rankings & Cost stats */}
                    <div className="grid grid-cols-3 gap-3 bg-slate-950/60 rounded-xl p-3.5 border border-slate-850 mb-4">
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase font-bold">Acceptance</p>
                        <p className="text-white text-xs font-bold mt-0.5 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> {uni.acceptanceRate}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase font-bold">App Fee</p>
                        <p className={`text-xs font-bold mt-0.5 ${uni.isZeroFee ? "text-emerald-400" : "text-amber-300"}`}>
                          {uni.isZeroFee ? "$0 / Free" : uni.applicationFee.split(" ")[0]}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-[10px] uppercase font-bold">Annual Tuition</p>
                        <p className="text-white text-xs font-bold mt-0.5 truncate" title={uni.tuition}>
                          {uni.tuition.split("(")[0].trim()}
                        </p>
                      </div>
                    </div>

                    {/* Popular Majors Preview */}
                    {uni.programs.length > 0 && (
                      <div className="mb-4 space-y-1.5">
                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Popular Majors ({uni.programs.length})</p>
                        <div className="space-y-1">
                          {uni.programs.slice(0, 3).map((p, pi) => (
                            <div key={pi} className="flex items-center justify-between text-xs bg-slate-900/50 px-2.5 py-1.5 rounded-lg border border-slate-800/80">
                              <span className="text-slate-200 font-medium truncate pr-2">{p.name}</span>
                              <span className="text-cyan-400 font-semibold shrink-0 text-[11px]">{p.degree}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Highlights tags */}
                    <div className="flex flex-wrap gap-2 mb-5">
                      {uni.tags.map((tag) => (
                        <span key={tag} className="bg-slate-900 border border-slate-800 text-slate-400 px-2.5 py-1 rounded-md text-[10px] font-bold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex gap-3 border-t border-slate-850 pt-5">
                    <button
                      onClick={() => navigate(`/student/direct-applications?uni=${encodeURIComponent(uni.name)}`)}
                      className="flex-grow py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl text-xs md:text-sm transition-all border border-primary-500/50 shadow-[0_0_12px_rgba(124,58,237,0.2)]"
                    >
                      Apply / Check Eligibility
                    </button>
                    <button
                      onClick={() => navigate(`/university/${uni.slug}`)}
                      className="px-4 py-3 bg-slate-900 border border-slate-850 hover:border-slate-700 text-slate-300 font-bold rounded-xl text-xs md:text-sm transition-all"
                    >
                      Full Details
                    </button>
                  </div>

                </motion.div>
              ))
            ) : (
              <div className="col-span-2 text-center py-20 glass rounded-3xl border border-slate-800">
                <Search className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <h3 className="text-white font-bold text-lg">No Universities Found</h3>
                <p className="text-slate-400 text-sm mt-1 max-w-sm mx-auto font-light leading-relaxed">
                  We couldn't find matching institutions. Try broadening your query or choosing "All 20 Countries".
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* All 20 Study Destinations Showcase Segment */}
        <div className="max-w-5xl mx-auto">
          <h2 className="text-white font-extrabold text-2xl md:text-3xl text-center mb-10">
            Explore All 20 Global Study Destinations
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {COUNTRY_CATALOG.map((item) => {
              const uniCount = universities.filter(
                (u) => u.country === item.name.toLowerCase()
              ).length;
              return (
                <div
                  key={item.code}
                  onClick={() => {
                    setActiveCountry(item.name.toLowerCase());
                    window.scrollTo({ top: 0, behavior: "smooth" });
                    toast.success(`Filtering for ${item.name} (${uniCount} universities)`);
                  }}
                  className="cursor-pointer glass bg-slate-900/60 hover:bg-slate-900/90 p-5 rounded-2xl border border-slate-800 hover:border-cyan-500/40 flex flex-col justify-between gap-2 shadow-lg transition-all hover:scale-[1.02]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h4 className="text-white font-extrabold text-base flex items-center gap-2">
                        <CountryFlag code={item.code} flag={item.flag} size={20} />
                        <span>{item.name}</span>
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                        {uniCount} Unis
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-400 font-semibold mt-1.5">
                      {item.avgTuition.split("(")[0].trim()}
                    </p>
                  </div>
                  <p className="text-slate-400 text-xs font-light line-clamp-2">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

export default UniversitySearchPage;

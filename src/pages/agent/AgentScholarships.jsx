import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Award, Search, Coins, CheckSquare, GraduationCap, Globe, RefreshCw, X } from "lucide-react";
import api from "../../services/api";
import toast from "react-hot-toast";

const fade = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 280, damping: 24 } } };
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };

export default function AgentScholarships() {
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [fundingFilter, setFundingFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [selectedSch, setSelectedSch] = useState(null);

  const fetchScholarships = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/scholarships");
      const list = res?.data?.data?.scholarships || res?.data?.scholarships || [];
      setScholarships(list);
    } catch (err) {
      console.error("Failed to fetch scholarships:", err);
      toast.error("Failed to load scholarship directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScholarships();
  }, []);

  const countries = Array.from(new Set(scholarships.map((s) => s.country).filter(Boolean))).sort();

  const filtered = scholarships.filter((s) => {
    const title = (s.title || s.name || "").toLowerCase();
    const sponsor = (s.sponsor || s.university || "").toLowerCase();
    const country = (s.country || "").toLowerCase();
    const q = search.toLowerCase();
    const matchesSearch = !q || title.includes(q) || sponsor.includes(q) || country.includes(q);
    const matchesFunding = fundingFilter === "all" || (s.type || "").toLowerCase() === fundingFilter;
    const matchesCountry = countryFilter === "all" || (s.country || "").toLowerCase() === countryFilter.toLowerCase();
    return matchesSearch && matchesFunding && matchesCountry;
  });

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6 max-w-[1600px] mx-auto">
      {/* Title */}
      <motion.div variants={fade} className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-violet-400" /> Scholarship Recommendation Center
          </h1>
          <p className="text-slate-400 text-sm mt-1">Match registered students to active university merit grants and government scholarships across 20 destinations</p>
        </div>
        <button
          onClick={fetchScholarships}
          className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 flex items-center gap-1.5 border border-white/10"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </motion.div>

      {/* KPI Cards */}
      <motion.div variants={stagger} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Active Scholarships", val: String(scholarships.length), color: "text-violet-400", icon: Award },
          { label: "Countries Covered", val: String(countries.length), color: "text-emerald-400", icon: Globe },
          { label: "Government Grants", val: String(scholarships.filter((s) => s.type === "government").length), color: "text-blue-400", icon: CheckSquare },
          { label: "Merit Fellowships", val: String(scholarships.filter((s) => s.type === "merit").length), color: "text-indigo-400", icon: Coins },
        ].map((s, i) => (
          <motion.div key={i} variants={fade} className="p-4 rounded-2xl border" style={{ background: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.08)" }}>
            <s.icon className={`w-5 h-5 ${s.color} mb-2`} />
            <p className={`text-2xl font-black ${s.color}`}>{s.val}</p>
            <p className="text-slate-400 text-sm mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Database Container */}
      <motion.div variants={fade} className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)" }}>
        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-white/6 justify-between items-stretch">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scholarships by name, sponsor, or country..."
              className="w-full bg-white/4 border border-white/8 rounded-xl py-2.5 pl-9 pr-3 text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-violet-500/50 transition-all"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="bg-[#0b1228] border border-white/8 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-violet-500/50"
            >
              <option value="all">All Countries</option>
              {countries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={fundingFilter}
              onChange={(e) => setFundingFilter(e.target.value)}
              className="bg-[#0b1228] border border-white/8 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-violet-500/50"
            >
              <option value="all">All Types</option>
              <option value="government">Government</option>
              <option value="merit">Merit Award</option>
              <option value="need">Need-Based</option>
              <option value="subject">Subject Grant</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/6 text-[11px] text-slate-500 uppercase tracking-widest">
                {["Scholarship Name", "Sponsor / University", "Country", "Funding Amount", "Deadline", "Academic Eligibility", "Actions"].map((h) => (
                  <th key={h} className="px-4 py-3 font-bold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400 text-xs">Loading global scholarships...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-xs">No scholarships match your filter.</td></tr>
              ) : (
                filtered.map((s, i) => (
                  <tr key={s._id || i} className="border-b border-white/4 hover:bg-white/3 transition-colors group">
                    <td className="px-4 py-3.5 font-semibold text-slate-200">{s.title || s.name}</td>
                    <td className="px-4 py-3.5 text-slate-300 text-xs max-w-[220px] truncate">{s.sponsor || s.university}</td>
                    <td className="px-4 py-3.5 text-cyan-300 font-medium text-xs">{s.country}</td>
                    <td className="px-4 py-3.5 text-emerald-400 font-bold text-xs max-w-[200px]">{s.amount}</td>
                    <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">{s.deadline}</td>
                    <td className="px-4 py-3.5 text-violet-300 text-xs max-w-[240px] truncate">{s.eligibility}</td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => setSelectedSch(s)}
                        className="px-2.5 py-1 bg-white/5 hover:bg-violet-600/30 text-slate-200 border border-white/10 rounded text-xs font-bold transition-all"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {selectedSch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="bg-[#0B1228] border border-white/10 rounded-2xl p-6 max-w-lg w-full space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] uppercase font-bold text-cyan-400">{selectedSch.country} • {selectedSch.type}</span>
                <h3 className="text-lg font-extrabold text-white mt-0.5">{selectedSch.title || selectedSch.name}</h3>
                <p className="text-xs text-slate-400">{selectedSch.sponsor || selectedSch.university}</p>
              </div>
              <button onClick={() => setSelectedSch(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs space-y-2 text-slate-300">
              <p><strong className="text-white">Funding:</strong> <span className="text-emerald-400 font-bold">{selectedSch.amount}</span></p>
              <p><strong className="text-white">Coverage:</strong> {selectedSch.coverage}</p>
              <p><strong className="text-white">Eligibility:</strong> {selectedSch.eligibility}</p>
              <p><strong className="text-white">Deadline:</strong> {selectedSch.deadline}</p>
              <p><strong className="text-white">Requirements:</strong> {selectedSch.requirements}</p>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

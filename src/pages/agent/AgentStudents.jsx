import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../../lib/api";
import toast from "react-hot-toast";
import { useAgentBadges } from "../../context/AgentBadgeContext";
import {
  Users,
  Search,
  Filter,
  RefreshCw,
  Mail,
  Phone,
  Globe,
  GraduationCap,
  MessageSquare,
  FileCheck,
  X,
  ChevronRight,
} from "lucide-react";

export default function AgentStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const { sidebarCounts, markEntityAsSeen } = useAgentBadges();
  const navigate = useNavigate();

  const handleSelectStudent = (st) => {
    setSelectedStudent(st);
    if (st && st.isSeenByAgent === false) {
      st.isSeenByAgent = true;
      markEntityAsSeen("student", st._id);
      setStudents((prev) =>
        prev.map((s) => (s._id === st._id ? { ...s, isSeenByAgent: true } : s))
      );
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/api/agent/students?search=${encodeURIComponent(search)}`);
      if (res.success && res.data) {
        setStudents(res.data.students || []);
      }
    } catch (err) {
      toast.error(err.message || "Failed to load assigned students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">My Assigned Students</h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-0.5">
            Students allocated to you by your agency for admissions counseling, document checking, and application processing.
          </p>
        </div>

        <button
          onClick={fetchStudents}
          disabled={loading}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold border border-white/10 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search Bar */}
      <div
        className="p-4 rounded-2xl border flex items-center justify-between gap-4"
        style={{ background: "#0B1228", borderColor: "rgba(255, 255, 255, 0.07)" }}
      >
        <div className="relative w-full max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search students by name, email, target country..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>
        <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
          {students.length} student{students.length !== 1 ? "s" : ""} assigned
        </span>
      </div>

      {/* Students Table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ background: "#0B1228", borderColor: "rgba(255, 255, 255, 0.07)" }}
      >
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs">Loading assigned caseload...</div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-600 mx-auto mb-2 opacity-50" />
            <p className="text-white text-sm font-semibold">No students assigned yet</p>
            <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
              Students assigned to you by your agency for admissions guidance or service orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-white/[0.02]">
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Destination & Course</th>
                  <th className="py-3.5 px-4">Scores</th>
                  <th className="py-3.5 px-4">Application Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {students.map((st) => {
                  const isUnseen = st.isSeenByAgent === false;
                  return (
                    <tr
                      key={st._id}
                      className={`transition-colors cursor-pointer border-b border-white/5 ${
                        isUnseen
                          ? "bg-cyan-950/30 border-l-4 border-l-cyan-500 shadow-[inset_0_0_24px_rgba(6,182,212,0.12)] hover:bg-cyan-950/40"
                          : "hover:bg-white/[0.02]"
                      }`}
                      onClick={() => handleSelectStudent(st)}
                    >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600/30 to-blue-600/30 border border-cyan-500/30 flex items-center justify-center text-white font-bold text-xs shrink-0">
                          {st.name?.charAt(0) || "S"}
                        </div>
                        <div>
                          <p className="text-white font-semibold">{st.name}</p>
                          <p className="text-slate-400 text-[11px]">
                            Joined {new Date(st.createdAt || Date.now()).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <Mail className="w-3 h-3 text-slate-500" />
                          <span>{st.email}</span>
                        </div>
                        {st.phone && (
                          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                            <Phone className="w-3 h-3 text-slate-500" />
                            <span>{st.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <p className="text-white font-medium">{st.targetCountry || "Country Pending"}</p>
                        <p className="text-slate-400 text-[11px] truncate max-w-[160px]">
                          {st.targetCourse || "General"}
                        </p>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5 text-slate-300">
                        <p>GPA: {st.gpa || "N/A"}</p>
                        <p className="text-slate-400 text-[11px]">IELTS: {st.ielts || "N/A"}</p>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {st.activeApplication ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {st.activeApplication.stage || "Submitted"}
                        </span>
                      ) : (
                        <span className="text-slate-500 text-[11px]">In Counseling</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectStudent(st);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-[11px] font-semibold transition-colors"
                        >
                          View Profile
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectStudent(st);
                            navigate(`/agent/messages?recipient=${st._id}`);
                          }}
                          className="p-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 transition-colors"
                          title="Message Student"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Profile Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 shadow-2xl relative"
              style={{ background: "#0B1228", borderColor: "rgba(255, 255, 255, 0.1)" }}
            >
              <button
                onClick={() => setSelectedStudent(null)}
                className="absolute right-4 top-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10 pr-8">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold text-base shrink-0">
                    {selectedStudent.name?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">{selectedStudent.name}</h3>
                    <p className="text-xs text-slate-400">{selectedStudent.email}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Joined: {selectedStudent.createdAt ? new Date(selectedStudent.createdAt).toLocaleDateString() : "—"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  {selectedStudent.status || "Active Student"}
                </span>
              </div>

              <div className="py-4 space-y-4 text-xs">
                {/* Academic & Contact Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="text-slate-400 text-[10px] uppercase block">Contact Phone</span>
                    <span className="text-white font-semibold mt-0.5 block">{selectedStudent.phone || "N/A"}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="text-slate-400 text-[10px] uppercase block">Academic GPA</span>
                    <span className="text-emerald-300 font-bold mt-0.5 block">{selectedStudent.gpa || "Not updated"}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="text-slate-400 text-[10px] uppercase block">English (IELTS)</span>
                    <span className="text-cyan-300 font-bold mt-0.5 block">{selectedStudent.ielts || "Not updated"}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                    <span className="text-slate-400 text-[10px] uppercase block">Target Destination</span>
                    <span className="text-white font-semibold mt-0.5 block">
                      {selectedStudent.targetCountry || selectedStudent.activeApplication?.country || "Any"}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 sm:col-span-2">
                    <span className="text-slate-400 text-[10px] uppercase block">Target Program / Field</span>
                    <span className="text-white font-semibold mt-0.5 block">
                      {selectedStudent.targetCourse || selectedStudent.activeApplication?.program || "General"}
                    </span>
                  </div>
                </div>

                {selectedStudent.bio && (
                  <div>
                    <span className="text-slate-400 text-[11px] font-bold uppercase block mb-1">Academic Statement / Bio</span>
                    <p className="text-slate-300 bg-white/5 p-3 rounded-xl border border-white/5 text-[11px] leading-relaxed">
                      {selectedStudent.bio}
                    </p>
                  </div>
                )}

                {/* Assigned Applications & Documents Summary */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px] font-bold uppercase">
                      Assigned University Applications ({(selectedStudent.applications || (selectedStudent.activeApplication ? [selectedStudent.activeApplication] : [])).length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudent(null);
                        navigate("/agent/applications");
                      }}
                      className="text-[11px] font-bold text-cyan-400 hover:underline flex items-center gap-1"
                    >
                      <span>Open Caseload</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {(() => {
                    const stuApps =
                      selectedStudent.applications ||
                      (selectedStudent.activeApplication ? [selectedStudent.activeApplication] : []);
                    if (stuApps.length === 0) {
                      return (
                        <p className="text-slate-500 italic p-3 rounded-xl bg-white/[0.02] border border-white/5">
                          No assigned university applications yet.
                        </p>
                      );
                    }
                    return stuApps.map((app) => {
                      const docs = Array.isArray(app.documents) ? app.documents : [];
                      const verifiedDocs = docs.filter(
                        (d) => (d.status || (d.verified ? "VERIFIED" : "PENDING")) === "VERIFIED"
                      ).length;
                      return (
                        <div
                          key={app._id}
                          className="p-3 rounded-xl bg-white/[0.03] border border-white/8 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-white">{app.university}</p>
                              <p className="text-[11px] text-cyan-300">
                                {app.program}
                                {app.country ? ` • ${app.country}` : ""}
                                {app.intake ? ` • ${app.intake}` : ""}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {app.stage} ({app.progress || 25}%)
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1 border-t border-white/5">
                            <span>
                              Documents: <strong className="text-slate-200">{verifiedDocs}/{docs.length} Verified</strong>
                              {app.applicationType !== "agency" && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-bold">
                                  Direct 20 CR • ৳0 Agency Split
                                </span>
                              )}
                            </span>
                            {app.offerLetter?.url && (
                              <span className="text-emerald-300 font-bold">
                                Offer Letter Issued ({app.offerAcceptance?.status || "PENDING"})
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>

                {selectedStudent.activeService && (
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-center justify-between text-[11px]">
                    <div>
                      <span className="text-purple-300 font-bold block">Active Agency Service</span>
                      <span className="text-slate-300">{selectedStudent.activeService.serviceName || "Counseling Service"}</span>
                    </div>
                    <span className="font-mono text-purple-200">{selectedStudent.activeService.orderId}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                <button
                  onClick={() => {
                    const sId = selectedStudent._id;
                    setSelectedStudent(null);
                    navigate(`/agent/messages?recipient=${sId}`);
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/30 transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Send Direct Message</span>
                </button>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

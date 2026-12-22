import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileCheck, Search, Filter, Eye, Edit, CheckCircle2, XCircle,
  Clock, AlertTriangle, RefreshCw, X, ChevronRight, UserCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { api } from "../../lib/api";
import { triggerAdminBadgeRefresh, useAdminBadges } from "../../context/AdminBadgeContext";
import ApplicationDocumentsReviewPanel from "../../components/applications/ApplicationDocumentsReviewPanel";
import OfferLetterUploadPanel from "../../components/applications/OfferLetterUploadPanel";

const STAGES = ["Submitted", "Documents Pending", "In Review", "Accepted", "Rejected", "Waitlisted"];

export default function AdminApplications() {
  const { getStatusCount, markEntityAsSeen } = useAdminBadges();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);

  const [forwardTargetMode, setForwardTargetMode] = useState("agent");
  const [forwardAgentId, setForwardAgentId] = useState("");
  const [showForwardPicker, setShowForwardPicker] = useState(false);

  const handleOpenApp = (app) => {
    setSelectedApp(app);
    if (app) {
      const hasRep = Boolean(app.hasLinkedUniRep);
      const currentAgentId = app.assignedAgent?._id || app.assignedAgent || "";
      setForwardAgentId(currentAgentId || agentsList[0]?._id || "");
      setForwardTargetMode(hasRep && !currentAgentId ? "university_rep" : "agent");
      const alreadyForwarded = Boolean(app.forwardedAt || app.stage === "In Review" || app.stage === "Accepted");
      setShowForwardPicker(!alreadyForwarded);
      if (!app.isSeenByAdmin) {
        app.isSeenByAdmin = true;
        markEntityAsSeen("application", app._id);
      }
    }
  };

  // Status & Assignment modal
  const [editModal, setEditModal] = useState(null); // application object
  const [targetStage, setTargetStage] = useState("In Review");
  const [progress, setProgress] = useState(50);
  const [stepNote, setStepNote] = useState("");
  const [assignedAgentId, setAssignedAgentId] = useState("");
  const [agentsList, setAgentsList] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAgents = async () => {
    try {
      const res = await api.get("/api/admin/users?role=agent");
      const users = res?.data?.users || res?.users || [];
      if (Array.isArray(users)) setAgentsList(users);
    } catch {
      // ignore optional agent lookup error
    }
  };

  const syncUpdatedApplication = (updatedApp) => {
    if (!updatedApp?._id) return;
    setApplications((prev) =>
      prev.map((a) => (a._id === updatedApp._id ? { ...a, ...updatedApp, user: a.user || updatedApp.user } : a))
    );
    setSelectedApp((prev) =>
      prev && prev._id === updatedApp._id ? { ...prev, ...updatedApp, user: prev.user || updatedApp.user } : prev
    );
  };

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const url = stageFilter !== "all"
        ? `/api/admin/applications?stage=${encodeURIComponent(stageFilter)}&search=${encodeURIComponent(search)}`
        : `/api/admin/applications?search=${encodeURIComponent(search)}`;
      const data = await api.get(url);
      if (data?.success) {
        setApplications(data.data?.applications || []);
      } else {
        toast.error(data?.message || "Failed to load applications");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to connect to application records");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
    fetchAgents();
  }, [stageFilter]);

  const handleUpdateApplication = async (e) => {
    e.preventDefault();
    if (!editModal) return;

    setActionLoading(true);
    try {
      const data = await api.put(`/api/admin/applications/${editModal._id}`, {
        stage: targetStage,
        progress,
        assignedAgent: assignedAgentId || undefined,
        notes: stepNote.trim(),
        stepLabel: stepNote ? `Admin Update: ${targetStage}` : undefined,
      });

      if (data?.success) {
        toast.success("Application updated and student notified");
        setEditModal(null);
        setStepNote("");
        fetchApplications();
        if (data.data?.application) {
          syncUpdatedApplication(data.data.application);
        }
      } else {
        toast.error(data.message || "Update failed");
      }
    } catch (err) {
      toast.error("Error updating application");
    } finally {
      setActionLoading(false);
    }
  };

  const handleForwardApplication = async (app) => {
    if (!app?._id) return;
    if (forwardTargetMode === "agent" && !forwardAgentId) {
      toast.error("Please select an Agent / Counselor to forward this application to.");
      return;
    }
    if (forwardTargetMode === "university_rep" && !app.hasLinkedUniRep) {
      toast.error("This university has no active University Rep on Admify. Forward to a Counselor/Agent instead.");
      return;
    }

    const chosenAgent = agentsList.find((ag) => String(ag._id) === String(forwardAgentId));
    const noteText =
      forwardTargetMode === "agent"
        ? `Documents screened by Admin & forwarded to Counselor ${chosenAgent?.name || "Agent"}`
        : `Documents screened by Admin & forwarded directly to University Rep (${app.linkedUniRepName || app.university})`;

    setActionLoading(true);
    try {
      const data = await api.put(`/api/admin/applications/${app._id}`, {
        stage: "In Review",
        progress: 65,
        forwardTarget: forwardTargetMode,
        assignedAgent: forwardTargetMode === "agent" ? forwardAgentId : (app.assignedAgent?._id || app.assignedAgent || undefined),
        notes: noteText,
        stepLabel: noteText,
      });
      if (data?.success && data.data?.application) {
        syncUpdatedApplication(data.data.application);
        setShowForwardPicker(false);
        toast.success(
          forwardTargetMode === "agent"
            ? `Forwarded to Counselor ${chosenAgent?.name || "Agent"} (In Review)`
            : `Forwarded directly to ${app.linkedUniRepName || app.university} Uni Rep (In Review)`
        );
      }
    } catch (err) {
      toast.error(err.message || "Failed to forward application");
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickDecision = async (app, nextStage, nextProgress, noteText) => {
    if (!app?._id) return;
    setActionLoading(true);
    try {
      const data = await api.put(`/api/admin/applications/${app._id}`, {
        stage: nextStage,
        progress: nextProgress,
        notes: noteText,
        stepLabel: noteText,
      });
      if (data?.success && data.data?.application) {
        syncUpdatedApplication(data.data.application);
        toast.success(`Application moved to "${nextStage}" (Student notified)`);
      }
    } catch (err) {
      toast.error(err.message || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = applications.filter((app) => {
    const s = search.toLowerCase().trim();
    if (!s) return true;
    return (
      app.university?.toLowerCase().includes(s) ||
      app.program?.toLowerCase().includes(s) ||
      app.user?.name?.toLowerCase().includes(s) ||
      app.user?.email?.toLowerCase().includes(s) ||
      app._id?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto pb-10">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white flex items-center gap-2.5">
            <FileCheck className="w-6 h-6 text-blue-400" /> University Applications Central
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Real student university admissions, stage updates, document verifications, and Counselor assignments
          </p>
        </div>
        <button
          onClick={fetchApplications}
          className="flex items-center gap-2 px-3.5 py-2 bg-white/5 hover:bg-white/8 border border-white/10 text-slate-300 text-xs font-semibold rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      {/* Toolbar: Search + Stage Filter */}
      <div
        className="p-4 rounded-2xl border flex flex-col sm:flex-row gap-3 items-center justify-between"
        style={{ background: "#0B1228", borderColor: "rgba(255,255,255,0.08)" }}
      >
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, university, program..."
            className="w-full bg-white/4 border border-white/8 rounded-xl py-2 pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500/50"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar w-full sm:w-auto">
          <button
            onClick={() => setStageFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap flex items-center gap-1.5 ${
              stageFilter === "all"
                ? "bg-blue-600/30 text-blue-300 border border-blue-500/30"
                : "bg-white/4 text-slate-400 border border-white/8 hover:bg-white/8"
            }`}
          >
            <span>All Stages</span>
            {getStatusCount("applications", "all") > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                [{getStatusCount("applications", "all")}]
              </span>
            )}
          </button>
          {STAGES.map((st) => {
            const count = getStatusCount("applications", st);
            return (
              <button
                key={st}
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  stageFilter === st
                    ? "bg-blue-600/30 text-blue-300 border border-blue-500/30"
                    : "bg-white/4 text-slate-400 border border-white/8 hover:bg-white/8"
                }`}
              >
                <span>{st}</span>
                {count > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    [{count}]
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Applications Table */}
      <div
        className="rounded-2xl border overflow-hidden"
        style={{ background: "#0B1228", borderColor: "rgba(255,255,255,0.08)" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-white/8 text-[11px] text-slate-400 uppercase tracking-widest bg-white/2">
                <th className="px-4 py-3 font-bold">Student Applicant</th>
                <th className="px-4 py-3 font-bold">Target Institution & Program</th>
                <th className="px-4 py-3 font-bold">Type &amp; Documents</th>
                <th className="px-4 py-3 font-bold">Current Stage</th>
                <th className="px-4 py-3 font-bold">Progress</th>
                <th className="px-4 py-3 font-bold">Applied Date</th>
                <th className="px-4 py-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                    Loading applications from database...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500 text-xs">
                    No applications found in this view.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => {
                  const isUnseen = !app.isSeenByAdmin;
                  return (
                    <tr
                      key={app._id}
                      onClick={() => handleOpenApp(app)}
                      className={`border-b border-white/4 transition-colors text-xs text-slate-300 cursor-pointer ${
                        isUnseen
                          ? "bg-violet-950/30 border-l-4 border-l-violet-500 shadow-[inset_0_0_24px_rgba(139,92,246,0.12)] hover:bg-violet-950/40"
                          : "hover:bg-white/2"
                      }`}
                    >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center font-bold text-blue-300 text-xs flex-shrink-0">
                          {app.user?.name?.charAt(0) || "S"}
                        </div>
                        <div>
                          <p className="font-bold text-white text-xs">{app.user?.name || "Student"}</p>
                          <p className="text-slate-400 text-[11px]">{app.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-white text-xs">{app.university}</p>
                      <p className="text-slate-400 text-[11px]">
                        {app.program}
                        {app.country ? ` • ${app.country}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="inline-flex w-fit px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 text-[10px] font-bold uppercase">
                          {app.applicationType === "agency" ? "Agency" : "Direct"}
                        </span>
                        {(() => {
                          const docs = Array.isArray(app.documents) ? app.documents : [];
                          const verifiedCnt = docs.filter(
                            (d) => (d.status || (d.verified ? "VERIFIED" : "PENDING")) === "VERIFIED"
                          ).length;
                          const rejectedCnt = docs.filter((d) => d.status === "REJECTED").length;
                          return (
                            <span
                              className={`text-[10px] font-semibold ${
                                rejectedCnt > 0
                                  ? "text-rose-400"
                                  : docs.length > 0 && verifiedCnt === docs.length
                                  ? "text-emerald-400"
                                  : "text-amber-300"
                              }`}
                            >
                              {docs.length === 0
                                ? "0 Docs"
                                : `${verifiedCnt}/${docs.length} Docs Verified${rejectedCnt > 0 ? ` • ${rejectedCnt} Rejected` : ""}`}
                            </span>
                          );
                        })()}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                          app.stage === "Accepted"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : app.stage === "Rejected"
                            ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                            : app.stage === "In Review"
                            ? "bg-blue-500/15 text-blue-400 border-blue-500/30"
                            : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                        }`}
                      >
                        {app.stage || "Submitted"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="w-28">
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-mono">
                          <span>Progress</span>
                          <span>{app.progress || 25}%</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                            style={{ width: `${app.progress || 25}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-400 text-[11px]">
                      {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : app.date || "—"}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenApp(app);
                          }}
                          className="p-1.5 bg-white/4 hover:bg-white/10 rounded-lg text-slate-300 hover:text-white transition-colors"
                          title="Inspect Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditModal(app);
                            setTargetStage(app.stage || "In Review");
                            setProgress(app.progress || 50);
                            setAssignedAgentId(app.assignedAgent?._id || app.assignedAgent || "");
                            setStepNote("");
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-[10px] font-bold transition-colors"
                        >
                          Update Stage
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Detail Drawer ── */}
      <AnimatePresence>
        {selectedApp && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedApp(null)}
              className="fixed inset-0 bg-black/70 z-50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-lg z-50 p-6 overflow-y-auto custom-scrollbar border-l border-white/10 flex flex-col justify-between"
              style={{ background: "#070B1E" }}
            >
              <div className="space-y-5">
                <div className="flex justify-between items-center pb-4 border-b border-white/8">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-600/20 text-blue-300 border border-blue-500/30">
                      Application Dossier
                    </span>
                    <h3 className="text-lg font-bold text-white mt-1">{selectedApp.university}</h3>
                    <p className="text-xs text-slate-400">{selectedApp.program}</p>
                  </div>
                  <button onClick={() => setSelectedApp(null)} className="p-1 text-slate-400 hover:text-white rounded-lg">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Applicant Info */}
                <div className="p-3.5 rounded-xl border border-white/6 bg-white/2 space-y-2 text-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Student Profile</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-500 text-[10px] block">Name</span>
                      <span className="text-white font-semibold">{selectedApp.user?.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Email</span>
                      <span className="text-white font-semibold">{selectedApp.user?.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">GPA / CGPA</span>
                      <span className="text-white font-semibold">
                        {selectedApp.academicSnapshot?.gpa
                          ? `${selectedApp.academicSnapshot.gpa}${selectedApp.academicSnapshot.gpaScale ? ` / ${selectedApp.academicSnapshot.gpaScale}` : ""}`
                          : selectedApp.user?.gpa || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">English / IELTS</span>
                      <span className="text-white font-semibold">
                        {selectedApp.academicSnapshot?.englishScore
                          ? `${selectedApp.academicSnapshot.englishTest || "IELTS"}: ${selectedApp.academicSnapshot.englishScore}`
                          : selectedApp.user?.ielts || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Application Metadata & Fee Clearance */}
                <div className="p-3.5 rounded-xl border border-white/6 bg-white/2 space-y-2 text-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Application &amp; Fee Details</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-slate-500 text-[10px] block">Degree Level</span>
                      <span className="text-white font-semibold">{selectedApp.degreeLevel || "Not specified"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Channel</span>
                      <span className="text-cyan-300 font-semibold uppercase">{selectedApp.applicationType || "direct"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Country &amp; Intake</span>
                      <span className="text-white font-semibold">
                        {selectedApp.country || "—"} • {selectedApp.intake || "—"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Fee / Credit Status</span>
                      <span className="text-emerald-300 font-semibold">{selectedApp.applicationFeeStatus || "20 CR Direct"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Assigned Counselor</span>
                      <span className="text-white font-semibold">{selectedApp.assignedAgent?.name || "Unassigned"}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Uni Rep Status</span>
                      <span className={`font-semibold ${selectedApp.hasLinkedUniRep ? "text-purple-300" : "text-amber-300"}`}>
                        {selectedApp.hasLinkedUniRep ? "Linked on Admify" : "No Uni Rep (External Apply)"}
                      </span>
                    </div>
                    {selectedApp.externalPortalRef && (
                      <div>
                        <span className="text-slate-500 text-[10px] block">External Uni Portal Ref</span>
                        <span className="font-mono text-cyan-300 font-bold">{selectedApp.externalPortalRef}</span>
                      </div>
                    )}
                  </div>
                  {selectedApp.applicationType !== "agency" && (
                    <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200">
                      <strong>Direct Platform Tier (20 CR / Welcome Credit):</strong> No payment sharing or commission split (<strong>৳0 Agency Share</strong>) between Admify Admin and any assigned counselor&apos;s agency company.
                    </div>
                  )}
                  {selectedApp.notes && (
                    <div className="pt-2 border-t border-white/6">
                      <span className="text-slate-500 text-[10px] block">Applicant Statement / Notes</span>
                      <p className="text-slate-300 text-[11px] mt-0.5 whitespace-pre-wrap">{selectedApp.notes}</p>
                    </div>
                  )}
                </div>

                {/* Uploaded Documents & Gemini AI Screening */}
                <ApplicationDocumentsReviewPanel
                  application={selectedApp}
                  apiPrefix="/api/admin/applications"
                  onApplicationUpdated={syncUpdatedApplication}
                />

                {/* Official Offer Letter Upload & Issue */}
                <OfferLetterUploadPanel
                  application={selectedApp}
                  apiPrefix="/api/admin/applications"
                  onApplicationUpdated={syncUpdatedApplication}
                />

                {/* Status & Progress */}
                <div className="p-3.5 rounded-xl border border-white/6 bg-white/2 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center">
                    <p className="text-[11px] font-bold uppercase text-slate-400">Application Pipeline</p>
                    <span className="font-bold text-blue-400">{selectedApp.stage}</span>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Overall Progress</span>
                      <span className="font-bold text-white">{selectedApp.progress || 25}%</span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${selectedApp.progress || 25}%` }} />
                    </div>
                  </div>
                </div>

                {/* Steps History */}
                <div className="p-3.5 rounded-xl border border-white/6 bg-white/2 space-y-2 text-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-400">Timeline Milestones</p>
                  {selectedApp.steps?.map((step, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-white/3 flex justify-between items-center">
                      <div>
                        <p className="text-white font-semibold">{step.label}</p>
                        <p className="text-[10px] text-slate-500">{step.date}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        step.status === "completed" ? "bg-emerald-500/20 text-emerald-300" : "bg-white/5 text-slate-400"
                      }`}>
                        {step.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/8 space-y-3">
                {/* Forward Status Banner OR Destination Selector */}
                {(selectedApp.forwardedAt || selectedApp.stage === "In Review") && !showForwardPicker ? (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Forwarded</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowForwardPicker(true)}
                        className="text-[10px] font-bold text-cyan-300 hover:underline"
                      >
                        Change / Re-forward
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      {selectedApp.forwardedToRole === "university_rep" ? (
                        <>
                          Forwarded to <strong>University Rep</strong>:{" "}
                          <span className="text-purple-300 font-semibold">
                            {selectedApp.forwardedToName || selectedApp.linkedUniRepName || selectedApp.university}
                          </span>
                        </>
                      ) : selectedApp.forwardedToRole === "external_portal" ? (
                        <>
                          Applied Externally by Agent:{" "}
                          <span className="text-cyan-300 font-semibold">{selectedApp.forwardedToName || selectedApp.university}</span>
                        </>
                      ) : selectedApp.forwardedToName || selectedApp.assignedAgent?.name ? (
                        <>
                          Forwarded to <strong>Counselor / Agent</strong>:{" "}
                          <span className="text-cyan-300 font-semibold">
                            {selectedApp.forwardedToName || selectedApp.assignedAgent?.name}
                          </span>
                        </>
                      ) : selectedApp.hasLinkedUniRep ? (
                        <>
                          Forwarded to <strong>University Review</strong> ({selectedApp.linkedUniRepName || selectedApp.university})
                        </>
                      ) : (
                        <>
                          Marked <strong>In Review</strong> — select an Agent below if counselor submission is needed
                        </>
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-[#0B1228] border border-indigo-500/35 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-indigo-300">
                        Select Where to Forward (In Review)
                      </span>
                      {(selectedApp.forwardedAt || selectedApp.stage === "In Review") && (
                        <button
                          type="button"
                          onClick={() => setShowForwardPicker(false)}
                          className="text-[10px] text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      <label
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                          forwardTargetMode === "agent"
                            ? "bg-indigo-600/15 border-indigo-400/50 text-white"
                            : "bg-white/3 border-white/10 text-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="forwardTarget"
                          checked={forwardTargetMode === "agent"}
                          onChange={() => setForwardTargetMode("agent")}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <span className="font-bold block text-[11px]">
                            Forward to Counselor / Agent
                          </span>
                          <select
                            value={forwardAgentId}
                            onChange={(e) => {
                              setForwardTargetMode("agent");
                              setForwardAgentId(e.target.value);
                            }}
                            className="w-full bg-slate-950 border border-white/15 rounded-lg px-2.5 py-1.5 text-white text-[11px] focus:outline-none focus:border-indigo-400"
                          >
                            <option value="">-- Select Counselor / Agent --</option>
                            {agentsList.map((ag) => (
                              <option key={ag._id} value={ag._id}>
                                {ag.name} ({ag.email})
                              </option>
                            ))}
                          </select>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all ${
                          !selectedApp.hasLinkedUniRep
                            ? "opacity-50 cursor-not-allowed bg-white/2 border-white/5 text-slate-500"
                            : forwardTargetMode === "university_rep"
                            ? "bg-purple-600/15 border-purple-400/50 text-white cursor-pointer"
                            : "bg-white/3 border-white/10 text-slate-300 cursor-pointer"
                        }`}
                      >
                        <input
                          type="radio"
                          name="forwardTarget"
                          disabled={!selectedApp.hasLinkedUniRep}
                          checked={forwardTargetMode === "university_rep"}
                          onChange={() => setForwardTargetMode("university_rep")}
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <span className="font-bold block text-[11px]">
                            Forward Directly to University Rep
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {selectedApp.hasLinkedUniRep
                              ? `${selectedApp.linkedUniRepName || "Active Rep"} (${selectedApp.linkedUniRepEmail || selectedApp.university})`
                              : `No Uni Rep account linked for ${selectedApp.university} — use Counselor/Agent above`}
                          </span>
                        </div>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleForwardApplication(selectedApp)}
                      className="w-full py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors disabled:opacity-50"
                    >
                      {actionLoading
                        ? "Forwarding..."
                        : forwardTargetMode === "agent"
                        ? "Confirm & Forward to Agent (In Review) →"
                        : "Confirm & Forward to University Rep (In Review) →"}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() =>
                      handleQuickDecision(
                        selectedApp,
                        "Accepted",
                        100,
                        "Admission approved & finalized"
                      )
                    }
                    className="py-2 px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 font-bold text-[11px] transition-colors"
                  >
                    Approve / Accept
                  </button>
                  <button
                    onClick={() => {
                      setEditModal(selectedApp);
                      setTargetStage(selectedApp.stage || "In Review");
                      setProgress(selectedApp.progress || 50);
                      setAssignedAgentId(selectedApp.assignedAgent?._id || selectedApp.assignedAgent || "");
                      setStepNote("");
                    }}
                    className="py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] transition-colors"
                  >
                    Modify Stage / Assign
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Modify Stage Modal ── */}
      <AnimatePresence>
        {editModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md p-6 rounded-2xl border border-white/10 shadow-2xl"
              style={{ background: "#0B1228" }}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-base font-bold text-white">Update Application Stage</h3>
                <button onClick={() => setEditModal(null)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateApplication} className="space-y-3.5 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">New Stage</label>
                  <select
                    value={targetStage}
                    onChange={(e) => setTargetStage(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-slate-400 mb-1 font-semibold">
                    <span>Progress (%)</span>
                    <span className="text-white font-mono">{progress}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Assign Counselor / Agent (Optional)</label>
                  <select
                    value={assignedAgentId}
                    onChange={(e) => setAssignedAgentId(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">-- No Agent Assigned --</option>
                    {agentsList.map((ag) => (
                      <option key={ag._id} value={ag._id}>
                        {ag.name} ({ag.email})
                      </option>
                    ))}
                  </select>
                  {editModal.applicationType !== "agency" && (
                    <p className="text-[10px] text-emerald-300/90 mt-1.5 leading-snug">
                      Direct Student (20 CR / Free Tier): Agent assignment is for verification &amp; guidance only — <strong>no payment or commission split</strong> occurs between Admin and the agent&apos;s agency company.
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 font-semibold">Milestone / Admin Notes</label>
                  <textarea
                    rows={2}
                    value={stepNote}
                    onChange={(e) => setStepNote(e.target.value)}
                    placeholder="e.g. Admission committee approved offer letter..."
                    className="w-full bg-white/4 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => setEditModal(null)}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all disabled:opacity-50"
                  >
                    {actionLoading ? "Updating..." : "Save Stage"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

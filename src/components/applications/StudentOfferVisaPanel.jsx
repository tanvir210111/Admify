import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Download,
  CheckCircle2,
  XCircle,
  PlaneTakeoff,
  Upload,
  ExternalLink,
  Loader2,
  Square,
  CheckSquare,
  ArrowRight,
} from "lucide-react";
import toast from "react-hot-toast";
import { getApiUrl } from "../../lib/api";
import { studentService } from "../../services/studentService";

export default function StudentOfferVisaPanel({ application, onApplicationUpdated }) {
  const [responding, setResponding] = useState(false);
  const [updatingKey, setUpdatingKey] = useState(null);
  const fileRefs = useRef({});

  const hasOfferLetter = Boolean(application?.offerLetter?.url);
  const isAcceptedStage = application?.stage === "Accepted";
  if (!hasOfferLetter && !isAcceptedStage) return null;

  const offer = application.offerLetter;
  const acceptanceStatus = application?.offerAcceptance?.status || "PENDING";
  const checklist = Array.isArray(application?.visaChecklist) ? application.visaChecklist : [];
  const completedCount = checklist.filter((i) => i.completed).length;
  const checklistPct = checklist.length > 0 ? Math.round((completedCount / checklist.length) * 100) : 0;

  const handleOfferDecision = async (decision) => {
    if (!application?._id) return;
    setResponding(true);
    try {
      const updatedApp = await studentService.respondToOffer(application._id, decision);
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      toast.success(
        decision === "ACCEPTED"
          ? "Offer accepted! Your Visa & Pre-Departure Checklist is ready."
          : "Offer response saved."
      );
    } catch (err) {
      toast.error(err.message || "Failed to record offer response");
    } finally {
      setResponding(false);
    }
  };

  const handleToggleChecklist = async (item) => {
    if (!application?._id) return;
    setUpdatingKey(item.key);
    try {
      const updatedApp = await studentService.updateVisaChecklistItem(application._id, item.key, {
        completed: !item.completed,
      });
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
    } catch (err) {
      toast.error(err.message || "Failed to update checklist");
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleUploadChecklistDoc = async (item, file) => {
    if (!file || !application?._id) return;
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    if (!allowed.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error("Only PDF, JPG, PNG, or WEBP files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10 MB limit.");
      return;
    }

    setUpdatingKey(item.key);
    try {
      const uploaded = await studentService.uploadDirectApplicationDocument(file, {
        label: item.title,
        type: "Visa & Pre-Departure",
      });
      const updatedApp = await studentService.updateVisaChecklistItem(application._id, item.key, {
        completed: true,
        documentUrl: uploaded.url,
        documentName: uploaded.originalName || file.name,
      });
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      toast.success(`${item.title} document uploaded!`);
    } catch (err) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUpdatingKey(null);
      if (fileRefs.current[item.key]) fileRefs.current[item.key].value = "";
    }
  };

  return (
    <div
      className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-[#07142D] to-cyan-500/10 border border-emerald-500/35 space-y-4 text-xs"
      onClick={(e) => e.stopPropagation()}
    >
      {/* 1. Offer Letter & Student Acceptance */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-extrabold uppercase tracking-wider text-[11px]">
              <Award className="w-4 h-4" />
              {hasOfferLetter ? offer.title || "Official Offer Letter" : "Admission Approved"}
            </span>
            {offer?.offerType && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 text-[10px] font-bold">
                {offer.offerType}
              </span>
            )}
            {acceptanceStatus === "ACCEPTED" && (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 text-[10px] font-bold">
                Enrollment Confirmed ✓
              </span>
            )}
            {acceptanceStatus === "DECLINED" && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-500/40 text-[10px] font-bold">
                Offer Declined
              </span>
            )}
          </div>

          {offer?.conditions && (
            <p className="text-[11px] text-amber-300">
              Offer Conditions: <strong>{offer.conditions}</strong>
            </p>
          )}
          <p className="text-[11px] text-slate-300">
            {acceptanceStatus === "ACCEPTED"
              ? "Great! Complete your Visa & Pre-Departure checklist below before departure."
              : acceptanceStatus === "DECLINED"
              ? "You declined this admission offer."
              : "Download your official admission offer and click Accept Offer to unlock your Visa & Pre-Departure checklist."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {hasOfferLetter && (
            <a
              href={getApiUrl(offer.url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 font-bold transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Offer Letter</span>
            </a>
          )}

          {acceptanceStatus !== "ACCEPTED" && acceptanceStatus !== "DECLINED" && (
            <>
              <button
                type="button"
                disabled={responding}
                onClick={() => handleOfferDecision("ACCEPTED")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050B1F] font-extrabold shadow-md transition-all disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{responding ? "Saving..." : "Accept Offer & Unlock Visa"}</span>
              </button>
              <button
                type="button"
                disabled={responding}
                onClick={() => handleOfferDecision("DECLINED")}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-bold transition-all disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Decline</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Visa & Pre-Departure Checklist (Unlocked after Accept Offer) */}
      {acceptanceStatus === "ACCEPTED" && checklist.length > 0 && (
        <div className="pt-3 border-t border-emerald-500/20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold">
              <PlaneTakeoff className="w-4 h-4" />
              <span>
                Visa &amp; Pre-Departure Checklist ({completedCount}/{checklist.length} Completed • {checklistPct}%)
              </span>
            </div>
            <Link
              to="/student/agency-assistance"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-300 hover:text-purple-200"
            >
              <span>Need Visa Filing Help? Get Agency Assistance</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
              style={{ width: `${checklistPct}%` }}
            />
          </div>

          <div className="space-y-2">
            {checklist.map((item) => {
              const busy = updatingKey === item.key;
              return (
                <div
                  key={item.key}
                  className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
                    item.completed
                      ? "bg-emerald-500/10 border-emerald-500/35"
                      : "bg-[#0B1228] border-slate-800"
                  }`}
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleChecklist(item)}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0"
                  >
                    {busy ? (
                      <Loader2 className="w-4 h-4 text-cyan-400 animate-spin mt-0.5 shrink-0" />
                    ) : item.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className={`font-bold ${item.completed ? "text-emerald-200" : "text-white"}`}>
                        {item.title}
                        {!item.required && (
                          <span className="ml-1.5 text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                            Optional
                          </span>
                        )}
                      </p>
                      {item.description && (
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.description}</p>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                    {item.documentUrl && (
                      <a
                        href={getApiUrl(item.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span className="max-w-[110px] truncate">{item.documentName || "View Proof"}</span>
                      </a>
                    )}

                    <input
                      ref={(el) => {
                        fileRefs.current[item.key] = el;
                      }}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadChecklistDoc(item, f);
                      }}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => fileRefs.current[item.key]?.click()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{item.documentUrl ? "Replace Proof" : "Upload Proof"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

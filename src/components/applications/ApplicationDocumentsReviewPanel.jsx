import React, { useState } from "react";
import {
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Sparkles,
  Loader2,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiUrl } from "../../lib/api";

const formatSize = (bytes = 0) => {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const DOC_STATUS_STYLE = {
  VERIFIED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  REJECTED: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  PENDING: "bg-amber-500/15 text-amber-300 border-amber-500/30",
};

const AI_VERDICT_STYLE = {
  MATCH: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  WARNING: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MISMATCH: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export default function ApplicationDocumentsReviewPanel({
  application,
  apiPrefix = "/api/admin/applications",
  onApplicationUpdated,
  canReview = true,
}) {
  const [aiScanning, setAiScanning] = useState(false);
  const [reviewingDocKey, setReviewingDocKey] = useState(null);
  const [rejectingKey, setRejectingKey] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const docs = Array.isArray(application?.documents) ? application.documents : [];
  const verifiedCount = docs.filter(
    (d) => (d.status || (d.verified ? "VERIFIED" : "PENDING")) === "VERIFIED"
  ).length;

  const handleRunAiVerify = async () => {
    if (!application?._id || docs.length === 0) return;
    setAiScanning(true);
    try {
      const res = await api.post(`${apiPrefix}/${application._id}/ai-verify`, {});
      const updatedApp = res?.data?.application;
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      toast.success("Gemini AI document screening completed!");
    } catch (err) {
      toast.error(err.message || "AI verification failed");
    } finally {
      setAiScanning(false);
    }
  };

  const handleDocumentReview = async (doc, idx, status, note = "") => {
    if (!application?._id) return;
    const docId = doc._id || String(idx);
    setReviewingDocKey(docId);
    try {
      const res = await api.put(`${apiPrefix}/${application._id}/documents/${docId}`, {
        status,
        reviewNote: note,
      });
      const updatedApp = res?.data?.application;
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      setRejectingKey(null);
      setRejectReason("");
      toast.success(
        status === "VERIFIED"
          ? `${doc.name || "Document"} marked as Verified`
          : `${doc.name || "Document"} marked as Rejected (Student notified)`
      );
    } catch (err) {
      toast.error(err.message || "Failed to update document status");
    } finally {
      setReviewingDocKey(null);
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-white/8 bg-white/2 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase text-slate-300 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              Uploaded Documents ({docs.length}) • {verifiedCount}/{docs.length} Verified
            </span>
          </p>
        </div>

        {canReview && docs.length > 0 && (
          <button
            type="button"
            disabled={aiScanning}
            onClick={handleRunAiVerify}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-[11px] font-bold transition-all disabled:opacity-50"
          >
            {aiScanning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>AI Scanning Files...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Run Gemini AI Check</span>
              </>
            )}
          </button>
        )}
      </div>

      {docs.length === 0 ? (
        <p className="text-slate-500 italic py-2">No documents attached to this application.</p>
      ) : (
        <div className="space-y-2.5">
          {docs.map((doc, idx) => {
            const docKey = doc._id || String(idx);
            const docStatus = doc.status || (doc.verified ? "VERIFIED" : "PENDING");
            const fileUrl = doc.url || doc.fileUrl || "";
            const aiInfo = doc.aiVerification;
            const hasAi = aiInfo && aiInfo.verdict && aiInfo.verdict !== "UNSCANNED";

            return (
              <div
                key={docKey}
                className="p-3 rounded-xl bg-[#0B1228] border border-white/8 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex items-start gap-2">
                    <FileText className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{doc.name || "Supporting Document"}</p>
                      <p className="text-[10px] text-slate-400">
                        {doc.type || "Document"}
                        {doc.originalName ? ` • ${doc.originalName}` : ""}
                        {doc.size ? ` (${formatSize(doc.size)})` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        DOC_STATUS_STYLE[docStatus] || DOC_STATUS_STYLE.PENDING
                      }`}
                    >
                      {docStatus}
                    </span>
                    {fileUrl && (
                      <a
                        href={getApiUrl(fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open File</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Gemini AI Pre-Screening Result */}
                {hasAi && (
                  <div
                    className={`p-2 rounded-lg border text-[11px] flex items-start gap-2 ${
                      AI_VERDICT_STYLE[aiInfo.verdict] || AI_VERDICT_STYLE.WARNING
                    }`}
                  >
                    {aiInfo.verdict === "MATCH" ? (
                      <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-extrabold uppercase tracking-wider text-[10px]">
                        AI {aiInfo.verdict} ({aiInfo.confidence || 0}%):{" "}
                      </span>
                      <span>{aiInfo.summary}</span>
                    </div>
                  </div>
                )}

                {doc.reviewNote && (
                  <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-2.5 py-1.5">
                    Review Note ({doc.reviewedByName || doc.reviewedByRole || "Reviewer"}): {doc.reviewNote}
                  </p>
                )}

                {canReview && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/5">
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {doc.reviewedAt
                        ? `Reviewed by ${doc.reviewedByName || doc.reviewedByRole}`
                        : "Awaiting verification"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={reviewingDocKey === docKey || docStatus === "VERIFIED"}
                        onClick={() => handleDocumentReview(doc, idx, "VERIFIED", "")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Verify</span>
                      </button>
                      <button
                        type="button"
                        disabled={reviewingDocKey === docKey}
                        onClick={() => {
                          setRejectingKey(rejectingKey === docKey ? null : docKey);
                          setRejectReason(doc.reviewNote || "");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold disabled:opacity-40"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                )}

                {canReview && rejectingKey === docKey && (
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Reason (e.g. Blurry scan, wrong transcript, expired IELTS)"
                      className="flex-1 bg-[#070B1E] border border-rose-500/40 rounded-lg px-2.5 py-1 text-[11px] text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={reviewingDocKey === docKey}
                      onClick={() =>
                        handleDocumentReview(
                          doc,
                          idx,
                          "REJECTED",
                          rejectReason.trim() || "Document is unclear or incorrect. Please re-upload."
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React, { useRef, useState } from "react";
import { FileText, CheckCircle2, AlertTriangle, Upload, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { getApiUrl } from "../../lib/api";
import { studentService } from "../../services/studentService";

export default function StudentApplicationDocsBar({ application, onApplicationUpdated }) {
  const [reuploadingId, setReuploadingId] = useState(null);
  const inputRefs = useRef({});

  const docs = Array.isArray(application?.documents) ? application.documents : [];
  if (docs.length === 0) return null;

  const handleReuploadFile = async (doc, idx, file) => {
    if (!file || !application?._id) return;
    const allowedExts = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    if (!allowedExts.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error("Only PDF, JPG, PNG, or WEBP files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10 MB limit.");
      return;
    }

    const docId = doc._id || String(idx);
    setReuploadingId(docId);
    try {
      const updatedApp = await studentService.reuploadDirectApplicationDocument(
        application._id,
        docId,
        file,
        { label: doc.name, type: doc.type }
      );
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      toast.success(`"${doc.name}" re-uploaded for review!`);
    } catch (err) {
      toast.error(err.message || "Failed to re-upload document");
    } finally {
      setReuploadingId(null);
      if (inputRefs.current[docId]) inputRefs.current[docId].value = "";
    }
  };

  return (
    <div className="space-y-2 pt-2" onClick={(e) => e.stopPropagation()}>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
        Submitted Documents ({docs.length}):
      </span>
      <div className="flex flex-wrap gap-2">
        {docs.map((doc, idx) => {
          const docId = doc._id || String(idx);
          const status = doc.status || (doc.verified ? "VERIFIED" : "PENDING");
          const canReupload = status === "REJECTED" || application?.stage === "Documents Pending";

          return (
            <div
              key={docId}
              className={`flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] ${
                status === "VERIFIED"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : status === "REJECTED"
                  ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                  : "bg-slate-800/70 border-slate-700 text-slate-200"
              }`}
            >
              <a
                href={getApiUrl(doc.url || doc.fileUrl || "#")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold hover:underline"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[150px] truncate">{doc.name}</span>
              </a>

              {status === "VERIFIED" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9px] font-extrabold uppercase">
                  <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                </span>
              )}
              {status === "PENDING" && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9px] font-bold uppercase">
                  Pending Review
                </span>
              )}
              {status === "REJECTED" && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 text-[9px] font-extrabold uppercase">
                  <AlertTriangle className="w-2.5 h-2.5" /> Rejected
                </span>
              )}

              {canReupload && (
                <>
                  <input
                    ref={(el) => {
                      inputRefs.current[docId] = el;
                    }}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleReuploadFile(doc, idx, f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={reuploadingId === docId}
                    onClick={() => inputRefs.current[docId]?.click()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#050B1F] text-[10px] font-extrabold transition-all"
                  >
                    {reuploadingId === docId ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3 h-3" />
                        <span>Re-upload</span>
                      </>
                    )}
                  </button>
                </>
              )}

              {doc.reviewNote && (
                <span className="w-full text-[10px] text-rose-200/90 mt-0.5">
                  Reviewer Note: {doc.reviewNote}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

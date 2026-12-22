import React, { useRef, useState } from "react";
import { Award, Upload, ExternalLink, Loader2, CheckCircle2, Clock, XCircle } from "lucide-react";
import toast from "react-hot-toast";
import { api, getApiUrl } from "../../lib/api";

export default function OfferLetterUploadPanel({
  application,
  apiPrefix = "/api/admin/applications",
  onApplicationUpdated,
}) {
  const [offerType, setOfferType] = useState("UNCONDITIONAL");
  const [title, setTitle] = useState("");
  const [conditions, setConditions] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const offer = application?.offerLetter;
  const acceptance = application?.offerAcceptance;
  const hasOffer = Boolean(offer?.url);

  const handleIssueOfferLetter = async (e) => {
    e.preventDefault();
    if (!application?._id) return;
    if (!selectedFile) {
      toast.error("Please select an Offer Letter PDF or image file first.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("offerType", offerType);
      formData.append(
        "title",
        title.trim() ||
          `${offerType === "CONDITIONAL" ? "Conditional" : "Unconditional"} Offer Letter`
      );
      if (conditions.trim()) {
        formData.append("conditions", conditions.trim());
      }

      const res = await api.post(`${apiPrefix}/${application._id}/offer-letter`, formData);
      const updatedApp = res?.data?.application;
      if (updatedApp && onApplicationUpdated) {
        onApplicationUpdated(updatedApp);
      }
      setSelectedFile(null);
      setTitle("");
      setConditions("");
      if (fileRef.current) fileRef.current.value = "";
      toast.success("Official Offer Letter issued & student notified!");
    } catch (err) {
      toast.error(err.message || "Failed to issue offer letter");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-emerald-500/25 bg-emerald-950/10 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase text-emerald-300 flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5" />
          <span>Official Admission Offer Letter</span>
        </p>

        {acceptance?.status === "ACCEPTED" && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold">
            <CheckCircle2 className="w-3 h-3" /> Student Accepted Offer
          </span>
        )}
        {acceptance?.status === "DECLINED" && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/35 text-[10px] font-bold">
            <XCircle className="w-3 h-3" /> Student Declined
          </span>
        )}
        {hasOffer && (!acceptance?.status || acceptance.status === "PENDING") && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/35 text-[10px] font-bold">
            <Clock className="w-3 h-3" /> Awaiting Student Response
          </span>
        )}
      </div>

      {hasOffer && (
        <div className="p-3 rounded-xl bg-[#0B1228] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-bold text-white truncate">
              {offer.title || "Official Offer Letter"} ({offer.offerType || "UNCONDITIONAL"})
            </p>
            <p className="text-[10px] text-slate-400">
              Issued by {offer.uploadedByName || offer.uploadedByRole || "Reviewer"} •{" "}
              {offer.originalName || "Offer Letter"}
            </p>
            {offer.conditions && (
              <p className="text-[11px] text-amber-300 mt-1">Conditions: {offer.conditions}</p>
            )}
          </div>
          <a
            href={getApiUrl(offer.url)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Offer PDF</span>
          </a>
        </div>
      )}

      <form onSubmit={handleIssueOfferLetter} className="space-y-2.5 pt-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select
            value={offerType}
            onChange={(e) => setOfferType(e.target.value)}
            className="bg-[#0B1228] border border-white/10 rounded-lg px-2.5 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
          >
            <option value="UNCONDITIONAL">Unconditional Offer</option>
            <option value="CONDITIONAL">Conditional Offer</option>
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Custom title (optional)"
            className="bg-[#0B1228] border border-white/10 rounded-lg px-2.5 py-2 text-white text-xs focus:outline-none focus:border-emerald-500"
          />
        </div>

        {offerType === "CONDITIONAL" && (
          <input
            type="text"
            value={conditions}
            onChange={(e) => setConditions(e.target.value)}
            placeholder="Specify offer conditions (e.g. Submit final bachelor certificate / IELTS 6.5)"
            className="w-full bg-[#0B1228] border border-amber-500/30 rounded-lg px-2.5 py-2 text-white text-xs focus:outline-none"
          />
        )}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-[11px] font-semibold"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span className="max-w-[190px] truncate">
              {selectedFile ? selectedFile.name : hasOffer ? "Choose Replacement Offer PDF" : "Select Offer Letter (PDF/Image)"}
            </span>
          </button>

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold transition disabled:opacity-40"
          >
            {uploading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Issuing...</span>
              </>
            ) : (
              <span>{hasOffer ? "Re-issue Offer Letter" : "Issue Offer Letter & Accept"}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useStudentBadges } from "../../context/StudentBadgeContext";
import { api, getApiUrl } from "../../lib/api";
import { studentService } from "../../services/studentService";
import { PAYMENT_CHANNELS } from "../../utils/paymentChannels";
import { universityDatabase } from "../../data/universityDetails";
import StudentApplicationDocsBar from "../../components/applications/StudentApplicationDocsBar";
import StudentOfferVisaPanel from "../../components/applications/StudentOfferVisaPanel";
import {
  Send,
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  PlusCircle,
  ExternalLink,
  Crown,
  FileCheck2,
  X,
  CreditCard,
  ArrowRight,
  UserCheck,
  MessageSquare,
  Receipt,
  Sparkles,
  Check,
  DollarSign,
  AlertTriangle,
  Info,
  Upload,
  FileText,
  Trash2,
  Plus,
  Eye,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

const POPULAR_UNIVERSITIES = Object.values(universityDatabase).map((u) => ({
  name: u.name,
  country: u.country,
  isZero: Boolean(u.isZeroFee) || Number(u.applicationFeeUsd || 0) === 0,
  fee: u.applicationFee || (u.isZeroFee ? "৳0 ($0) - Free / Waived" : "৳9,000 ($75)"),
  feeUsd: Number(u.applicationFeeUsd || 0),
  programs: u.programs || [],
  admissionDocs: u.admissionReqs?.documents || [],
  intakeSeasons: u.intakeSeasons || [],
}));

const ZERO_FEE_UNIVERSITIES = POPULAR_UNIVERSITIES.filter((u) => u.isZero);
const PAID_FEE_UNIVERSITIES = POPULAR_UNIVERSITIES.filter((u) => !u.isZero);

const QUICK_DOC_PRESETS = [
  { label: "Official Academic Transcripts", type: "Academic Record" },
  { label: "Bachelor / High School Degree Certificate", type: "Academic Record" },
  { label: "Passport / National ID", type: "Identity Proof" },
  { label: "English Proficiency (IELTS / TOEFL / MOI)", type: "Language Proof" },
  { label: "Statement of Purpose (SOP)", type: "Statement / SOP" },
  { label: "Curriculum Vitae (CV / Resume)", type: "CV / Resume" },
  { label: "Letter of Recommendation (LOR)", type: "Recommendation" },
  { label: "Bank Solvency / Financial Proof", type: "Financial Proof" },
  { label: "Portfolio / Research Proposal", type: "Supporting Document" },
];

const inferDocType = (label = "") => {
  const clean = String(label).toLowerCase();
  if (clean.includes("transcript") || clean.includes("diploma") || clean.includes("degree") || clean.includes("hzb") || clean.includes("certificate") || clean.includes("grade") || clean.includes("curricular")) {
    return "Academic Record";
  }
  if (clean.includes("ielts") || clean.includes("toefl") || clean.includes("english") || clean.includes("language")) {
    return "Language Proof";
  }
  if (clean.includes("passport") || clean.includes("national id") || clean.includes("identity")) {
    return "Identity Proof";
  }
  if (clean.includes("cv") || clean.includes("resume") || clean.includes("vitae")) {
    return "CV / Resume";
  }
  if (clean.includes("sop") || clean.includes("motivation") || clean.includes("statement") || clean.includes("essay")) {
    return "Statement / SOP";
  }
  if (clean.includes("lor") || clean.includes("reference") || clean.includes("recommendation")) {
    return "Recommendation";
  }
  if (clean.includes("bank") || clean.includes("financial") || clean.includes("solvency")) {
    return "Financial Proof";
  }
  return "Supporting Document";
};

const DEGREE_LEVEL_DEFAULTS = [
  "Bachelor's (B.Sc.)",
  "Master's (M.Sc.)",
  "Ph.D. / Doctorate",
  "Diploma / Foundation",
];

const deriveDegreeOptions = (degreeStr = "") => {
  const s = String(degreeStr || "").toLowerCase();
  const opts = [];
  if (/\bb\.?sc\b|\bb\.?a\b|\bb\.?eng\b|\bb\.?tech\b|\bbachelor|\bundergraduate|\bll\.?b/.test(s)) {
    opts.push("Bachelor's (B.Sc.)");
  }
  if (/\bm\.?sc\b|\bm\.?a\b|\bmba\b|\bm\.?eng\b|\bmaster|\bpostgraduate|\bm\.?phil/.test(s)) {
    opts.push("Master's (M.Sc.)");
  }
  if (/\bph\.?d\b|\bdoctor/.test(s)) {
    opts.push("Ph.D. / Doctorate");
  }
  if (/\bdiploma\b|\bfoundation\b/.test(s)) {
    opts.push("Diploma / Foundation");
  }
  return opts.length > 0 ? opts : DEGREE_LEVEL_DEFAULTS;
};

const formatFileSize = (bytes = 0) => {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const buildDynamicDocumentFields = (uniObj, prevFields = []) => {
  const prevByNormLabel = new Map();
  prevFields.forEach((f) => {
    if (f.label) {
      prevByNormLabel.set(f.label.toLowerCase().trim(), f);
    }
  });

  const baseLabels = Array.isArray(uniObj?.admissionDocs) && uniObj.admissionDocs.length > 0
    ? [...uniObj.admissionDocs]
    : ["Official Academic Transcripts", "Passport / National ID", "English Proficiency (IELTS / TOEFL)"];

  const hasTranscript = baseLabels.some((l) => /transcript|hzb|marksheet|diploma/i.test(l));
  const hasIdentity = baseLabels.some((l) => /passport|identity|national id/i.test(l));
  const hasLanguage = baseLabels.some((l) => /ielts|toefl|english|language|proficiency/i.test(l));

  if (!hasTranscript) baseLabels.unshift("Official Academic Transcripts");
  if (!hasIdentity) baseLabels.push("Passport / National ID");
  if (!hasLanguage) baseLabels.push("English Proficiency (IELTS / TOEFL / MOI)");

  const seen = new Set();
  const requiredFields = [];

  baseLabels.forEach((rawLabel, idx) => {
    const label = String(rawLabel || "").trim();
    const norm = label.toLowerCase();
    if (!label || seen.has(norm)) return;
    seen.add(norm);
    const existing = prevByNormLabel.get(norm);
    requiredFields.push({
      id: existing?.id || `req-${idx}-${norm.replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
      label,
      type: existing?.type || inferDocType(label),
      required: true,
      isCustom: false,
      uploading: false,
      uploadedDoc: existing?.uploadedDoc || null,
    });
  });

  // Keep any user-added custom slots
  const customFields = prevFields.filter((f) => f.isCustom);
  return [...requiredFields, ...customFields];
};

function DirectApplicationsPage() {
  const { user, updateUser } = useAuth();
  const { markEntityAsSeen } = useStudentBadges();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefillUni = searchParams.get("uni") || "";
  const prefillProgram = searchParams.get("program") || "";

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [freeAppStatus, setFreeAppStatus] = useState({ freeAvailable: true, usedCount: 0 });
  const [showApplyModal, setShowApplyModal] = useState(Boolean(prefillUni));

  const initialUniFeeInfo = studentService.getUniversityAppFee(prefillUni || "");
  const initialMode = prefillUni && !initialUniFeeInfo.isZeroFee ? "paid" : "zero";
  const defaultZeroUni = ZERO_FEE_UNIVERSITIES[0]?.name || "Technical University of Munich (TUM)";
  const initialUniName = prefillUni || defaultZeroUni;

  const [feeMode, setFeeMode] = useState(initialMode); // "zero" (20 CR, $0 uni fee only) | "paid" (40 CR + official fee)
  const [countryFilter, setCountryFilter] = useState("ALL");
  const [uniSearch, setUniSearch] = useState("");

  const handleItemView = (appItem) => {
    if (appItem && appItem.isSeenByStudent === false) {
      const appId = appItem._id || appItem.id;
      markEntityAsSeen("application", appId);
      setApplications((prev) =>
        prev.map((a) => ((a._id || a.id) === appId ? { ...a, isSeenByStudent: true } : a))
      );
    }
  };

  // Application form fields
  const [university, setUniversity] = useState(initialUniName);
  const matchedUniObj = useMemo(
    () =>
      POPULAR_UNIVERSITIES.find(
        (u) => u.name.toLowerCase() === (university || "").toLowerCase()
      ) || null,
    [university]
  );
  const availableMajors = matchedUniObj?.programs || [];
  const availableIntakes = useMemo(() => {
    const base = ["Fall 2026", "Spring 2027", "Fall 2027"];
    const seasons = Array.isArray(matchedUniObj?.intakeSeasons) ? matchedUniObj.intakeSeasons : [];
    return Array.from(new Set([...seasons, ...base]));
  }, [matchedUniObj]);

  const [program, setProgram] = useState(
    prefillProgram || availableMajors[0]?.name || "Informatics / Computer Science"
  );
  const matchedProgramObj = useMemo(
    () =>
      availableMajors.find(
        (m) => m.name.toLowerCase().trim() === (program || "").toLowerCase().trim()
      ) || null,
    [availableMajors, program]
  );
  const availableDegreeLevels = useMemo(
    () => deriveDegreeOptions(matchedProgramObj?.degree || ""),
    [matchedProgramObj]
  );
  const [degreeLevel, setDegreeLevel] = useState(availableDegreeLevels[0] || "Bachelor's (B.Sc.)");
  const [intake, setIntake] = useState(availableIntakes[0] || "Fall 2026");

  // Academic Result & Language Proficiency Fields (Required)
  const [completedEducation, setCompletedEducation] = useState("Bachelor's / Undergraduate (Completed or Final Year)");
  const [previousInstitution, setPreviousInstitution] = useState("");
  const [academicGpa, setAcademicGpa] = useState(() => {
    const raw = String(user?.gpa || "");
    return raw.includes("/") ? raw.split("/")[0].trim() : raw;
  });
  const [gpaScale, setGpaScale] = useState(() => {
    const raw = String(user?.gpa || "");
    if (raw.includes("5")) return "5.0";
    if (raw.includes("%")) return "%";
    return "4.0";
  });
  const [englishTest, setEnglishTest] = useState("IELTS");
  const [englishScore, setEnglishScore] = useState(() => String(user?.ielts || ""));
  const [statement, setStatement] = useState("");
  const [documentFields, setDocumentFields] = useState(() =>
    buildDynamicDocumentFields(
      POPULAR_UNIVERSITIES.find((u) => u.name.toLowerCase() === initialUniName.toLowerCase())
    )
  );
  const [showDocErrors, setShowDocErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRefs = useRef({});

  // Fee clearance & Assigned Agent states
  const [feeInfo, setFeeInfo] = useState(() => studentService.getUniversityAppFee(initialUniName));
  const [feeClearance, setFeeClearance] = useState(() => studentService.getFeeClearance(initialUniName));
  const [requestingAgent, setRequestingAgent] = useState(false);
  const [trxInput, setTrxInput] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bKash Merchant");
  const [confirmingDeposit, setConfirmingDeposit] = useState(false);

  // Sync fee info, backend clearance status, majors, intakes & dynamic document slots when university changes
  const refreshClearanceStatus = async (targetUni = university) => {
    await studentService.syncFeeClearances();
    if (targetUni) {
      setFeeInfo(studentService.getUniversityAppFee(targetUni));
      setFeeClearance(studentService.getFeeClearance(targetUni));
    }
  };

  useEffect(() => {
    if (university) {
      const info = studentService.getUniversityAppFee(university);
      const clearance = studentService.getFeeClearance(university);
      setFeeInfo(info);
      setFeeClearance(clearance);
      refreshClearanceStatus(university);

      const uniObj = POPULAR_UNIVERSITIES.find(
        (u) => u.name.toLowerCase() === university.toLowerCase()
      );
      if (uniObj) {
        if (uniObj.programs?.length > 0) {
          const programStillValid = uniObj.programs.some(
            (p) => p.name.toLowerCase() === (program || "").toLowerCase()
          );
          if (!programStillValid) {
            setProgram(uniObj.programs[0].name);
          }
        }
        if (uniObj.intakeSeasons?.length > 0) {
          setIntake((prev) =>
            uniObj.intakeSeasons.includes(prev) ? prev : uniObj.intakeSeasons[0]
          );
        }
        setDocumentFields((prev) => buildDynamicDocumentFields(uniObj, prev));
      }
    }
  }, [university, showApplyModal]);

  useEffect(() => {
    if (!availableDegreeLevels.includes(degreeLevel)) {
      setDegreeLevel(availableDegreeLevels[0] || "Bachelor's (B.Sc.)");
    }
  }, [availableDegreeLevels, degreeLevel]);

  useEffect(() => {
    if (user?.gpa && !academicGpa) {
      const raw = String(user.gpa);
      setAcademicGpa(raw.includes("/") ? raw.split("/")[0].trim() : raw);
    }
    if (user?.ielts && !englishScore) {
      setEnglishScore(String(user.ielts));
    }
  }, [user?.gpa, user?.ielts]);

  // Auto-poll every 5s while waiting for Admin payment approval so UI unlocks immediately
  useEffect(() => {
    if (!showApplyModal || feeClearance?.status !== "pending_agent_verification") return;
    const timer = setInterval(() => {
      refreshClearanceStatus(university);
    }, 5000);
    return () => clearInterval(timer);
  }, [showApplyModal, feeClearance?.status, university]);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      try {
        setLoading(true);
        const [apps] = await Promise.all([
          studentService.getMyApplications(),
          studentService.syncFeeClearances(),
        ]);
        const status = studentService.getFreeApplicationStatus();
        if (isMounted) {
          setApplications(apps.filter((a) => a.applicationType === "direct" || !a.applicationType));
          setFreeAppStatus(status);
          if (university) {
            setFeeClearance(studentService.getFeeClearance(university));
          }
        }
      } catch (err) {
        console.warn(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const zeroFeeCountries = useMemo(() => {
    const counts = {};
    ZERO_FEE_UNIVERSITIES.forEach((u) => {
      counts[u.country] = (counts[u.country] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([country, count]) => ({ country, count }));
  }, []);

  const paidFeeCountries = useMemo(() => {
    const counts = {};
    PAID_FEE_UNIVERSITIES.forEach((u) => {
      counts[u.country] = (counts[u.country] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([country, count]) => ({ country, count }));
  }, []);

  const activeModeUniversities = useMemo(() => {
    const pool = feeMode === "zero" ? ZERO_FEE_UNIVERSITIES : PAID_FEE_UNIVERSITIES;
    const byCountry = countryFilter === "ALL" ? pool : pool.filter((u) => u.country === countryFilter);
    const q = uniSearch.trim().toLowerCase();
    if (!q) return byCountry;
    return byCountry.filter(
      (u) => u.name.toLowerCase().includes(q) || (u.country || "").toLowerCase().includes(q)
    );
  }, [feeMode, countryFilter, uniSearch]);

  const handleSwitchFeeMode = (nextMode) => {
    setFeeMode(nextMode);
    setCountryFilter("ALL");
    setUniSearch("");
    if (nextMode === "zero") {
      const isCurrentZero = ZERO_FEE_UNIVERSITIES.some(
        (u) => u.name.toLowerCase() === (university || "").toLowerCase()
      );
      if (!isCurrentZero) {
        setUniversity(ZERO_FEE_UNIVERSITIES[0]?.name || "Technical University of Munich (TUM)");
      }
    } else {
      const isCurrentPaid = PAID_FEE_UNIVERSITIES.some(
        (u) => u.name.toLowerCase() === (university || "").toLowerCase()
      );
      if (!isCurrentPaid) {
        setUniversity(PAID_FEE_UNIVERSITIES[0]?.name || "Stanford University");
      }
    }
  };

  const handleDocumentFileChange = async (fieldId, file) => {
    if (!file) return;
    const fieldObj = documentFields.find((f) => f.id === fieldId);
    if (!fieldObj) return;

    const allowedExts = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    const lowerName = file.name.toLowerCase();
    if (!allowedExts.some((ext) => lowerName.endsWith(ext))) {
      toast.error("Only PDF, JPG, PNG, or WEBP files are allowed.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10 MB limit.");
      return;
    }

    setDocumentFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, uploading: true } : f))
    );

    try {
      const uploaded = await studentService.uploadDirectApplicationDocument(file, {
        label: fieldObj.label.trim() || file.name,
        type: fieldObj.type || inferDocType(fieldObj.label),
      });

      setDocumentFields((prev) =>
        prev.map((f) =>
          f.id === fieldId ? { ...f, uploading: false, uploadedDoc: uploaded } : f
        )
      );
      toast.success(`${fieldObj.label || file.name} uploaded!`);
    } catch (err) {
      setDocumentFields((prev) =>
        prev.map((f) => (f.id === fieldId ? { ...f, uploading: false } : f))
      );
      toast.error(err.message || "Failed to upload document.");
    }
  };

  const handleClearDocumentFile = (fieldId) => {
    setDocumentFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, uploadedDoc: null } : f))
    );
    if (fileInputRefs.current[fieldId]) {
      fileInputRefs.current[fieldId].value = "";
    }
  };

  const handleAddDocumentField = (preset = null) => {
    const label = preset?.label || "";
    if (
      label &&
      documentFields.some((f) => f.label.toLowerCase().trim() === label.toLowerCase().trim())
    ) {
      toast("That document field is already added.");
      return;
    }
    const newId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setDocumentFields((prev) => [
      ...prev,
      {
        id: newId,
        label,
        type: preset?.type || (label ? inferDocType(label) : "Supporting Document"),
        required: false,
        isCustom: true,
        uploading: false,
        uploadedDoc: null,
      },
    ]);
  };

  const handleUpdateDocumentFieldLabel = (fieldId, newLabel) => {
    setDocumentFields((prev) =>
      prev.map((f) =>
        f.id === fieldId
          ? {
              ...f,
              label: newLabel,
              type: inferDocType(newLabel),
              uploadedDoc: f.uploadedDoc
                ? { ...f.uploadedDoc, name: newLabel.trim() || f.uploadedDoc.originalName }
                : null,
            }
          : f
      )
    );
  };

  const handleRemoveDocumentField = (fieldId) => {
    setDocumentFields((prev) => prev.filter((f) => f.id !== fieldId));
  };

  const handleOpenModal = async () => {
    let credits = user?.walletCredits ?? 0;
    try {
      const wRes = await api.get("/api/wallet");
      if (wRes?.data?.availableCredits !== undefined) {
        credits = wRes.data.availableCredits;
        if (updateUser) updateUser({ walletCredits: credits });
      }
    } catch {
      // fall back to cached user balance
    }
    if (credits < 20) {
      toast(
        (t) => (
          <div className="flex flex-col gap-2">
            <span className="font-bold text-white text-xs">Insufficient Credits for Direct Application</span>
            <span className="text-[11px] text-slate-300">Direct applications require 20 CR for $0-fee universities (or 40 CR + official fee for paid institutions).</span>
            <button
              onClick={() => {
                toast.dismiss(t.id);
                navigate("/student/wallet");
              }}
              className="mt-1 py-1 px-3 bg-purple-600 hover:bg-purple-500 rounded-lg text-xs font-bold text-white"
            >
              Purchase Application Credits →
            </button>
          </div>
        ),
        {
          duration: 5000,
          style: {
            background: "#07142D",
            border: "1px solid #3b82f6",
            borderRadius: "16px",
          },
        }
      );
      return;
    }
    setShowDocErrors(false);
    setShowApplyModal(true);
  };

  // Request Admin Panel to assign fee collection agent
  const handleRequestFeeAgent = () => {
    setRequestingAgent(true);
    setTimeout(() => {
      const clearance = studentService.requestFeeAgent(university, program);
      setFeeClearance(clearance);
      setRequestingAgent(false);
      toast.success(
        `Fee Collection Desk assigned (${clearance.assignedAgent?.name})! Deposit Ref: ${clearance.assignedAgent?.depositRef}`
      );
    }, 300);
  };

  // Submit deposit to backend PaymentOrder -> appears in Admin Panel (/admin/payments)
  const handleConfirmDeposit = async (e) => {
    e?.preventDefault?.();
    if (!trxInput.trim()) {
      toast.error("Please enter your deposit Transaction ID (TrxID) or Reference");
      return;
    }

    setConfirmingDeposit(true);
    try {
      const recorded = await studentService.confirmFeeDeposit(university, {
        trxId: trxInput.trim(),
        paymentMethod,
        program,
      });
      setFeeClearance(recorded);
      setTrxInput("");
      toast.success(
        `Deposit ${recorded.orderId || ""} submitted to Admin Panel! Admin can now approve it in Payments.`,
        { duration: 5000 }
      );
    } catch (err) {
      toast.error(err.message || "Failed to submit deposit to Admin Panel");
    } finally {
      setConfirmingDeposit(false);
    }
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    if (!university.trim() || !program.trim() || !degreeLevel.trim() || !intake.trim()) {
      toast.error("Please select university, degree level (B.Sc./M.Sc.), program, and intake");
      return;
    }

    if (!academicGpa.trim() || !englishScore.trim()) {
      toast.error("Please enter your Academic Result (GPA/CGPA) and English Proficiency score (IELTS/TOEFL/MOI)");
      return;
    }

    if (feeMode === "zero" && !feeInfo.isZeroFee) {
      toast.error("Only $0 application fee universities can be submitted in the 20 CR Zero-Fee path.");
      return;
    }

    if (documentFields.some((f) => f.uploading)) {
      toast.error("Please wait until all selected documents finish uploading.");
      return;
    }

    // Strict verification: all required documents must be actually uploaded before submission
    const missingRequired = documentFields.filter((f) => f.required && !f.uploadedDoc?.url);
    const incompleteCustom = documentFields.filter(
      (f) => f.isCustom && (!f.label.trim() || !f.uploadedDoc?.url)
    );

    if (missingRequired.length > 0) {
      setShowDocErrors(true);
      const missingNames = missingRequired.map((f) => f.label).slice(0, 3).join(", ");
      const extraCount = missingRequired.length > 3 ? ` (+${missingRequired.length - 3} more)` : "";
      toast.error(`Please upload all required documents before submitting: ${missingNames}${extraCount}`);
      return;
    }

    if (incompleteCustom.length > 0) {
      setShowDocErrors(true);
      toast.error("Each added custom document field needs both a document name and an uploaded file (or remove unused fields).");
      return;
    }

    const uploadedDocuments = documentFields
      .filter((f) => f.uploadedDoc?.url)
      .map((f) => ({
        name: f.label.trim() || f.uploadedDoc.originalName,
        type: f.type || inferDocType(f.label),
        url: f.uploadedDoc.url,
        fileUrl: f.uploadedDoc.fileUrl || f.uploadedDoc.url,
        originalName: f.uploadedDoc.originalName,
        mimeType: f.uploadedDoc.mimeType,
        size: f.uploadedDoc.size,
        required: Boolean(f.required),
        uploadedAt: f.uploadedDoc.uploadedAt || new Date().toISOString(),
      }));

    if (uploadedDocuments.length === 0) {
      setShowDocErrors(true);
      toast.error("You must upload at least one required supporting document before submitting.");
      return;
    }

    const requiredCredits = feeInfo.isZeroFee ? 20 : 40;
    const currentBal = user?.walletCredits ?? 0;
    if (currentBal < requiredCredits) {
      toast.error(
        `Insufficient Credits! Platform application service requires ${requiredCredits} CR (You have ${currentBal} CR). Please buy credits in your Wallet.`,
        { duration: 5000 }
      );
      return;
    }

    // Business rule enforcement:
    // If university requires application fee, it must have verified clearance by admin agent
    if (!feeInfo.isZeroFee && feeClearance.status !== "verified") {
      toast.error(
        `Application fee of ${feeInfo.feeDisplay} must be deposited & verified by your assigned Admin Agent before submission.`
      );
      return;
    }

    const alreadySubmitted = applications.some(
      (a) =>
        a.university?.toLowerCase().trim() === university.toLowerCase().trim() &&
        a.program?.toLowerCase().trim() === program.toLowerCase().trim() &&
        (a.degreeLevel || "").toLowerCase().trim() === degreeLevel.toLowerCase().trim() &&
        (a.intake || "").toLowerCase().trim() === intake.toLowerCase().trim() &&
        a.stage !== "Rejected"
    );
    if (alreadySubmitted) {
      toast.error(`You already have an active application to ${university} for ${degreeLevel} in ${program} (${intake}).`);
      return;
    }

    const academicSnapshot = {
      completedEducation: completedEducation.trim(),
      institution: previousInstitution.trim(),
      gpa: academicGpa.trim(),
      gpaScale,
      englishTest,
      englishScore: englishScore.trim(),
    };

    setSubmitting(true);
    try {
      const created = await studentService.submitDirectApplication({
        university,
        country: matchedUniObj?.country || feeInfo.country || "",
        program,
        degreeLevel,
        academicSnapshot,
        intake,
        statement,
        documents: uploadedDocuments,
        deductCredits: true,
        logo: "🎓",
      });

      if (updateUser) {
        const nextUpdates = {
          gpa: gpaScale !== "%" ? `${academicGpa.trim()} / ${gpaScale}` : `${academicGpa.trim()}%`,
          ielts:
            englishTest !== "IELTS"
              ? `${englishTest}: ${englishScore.trim()}`
              : englishScore.trim(),
        };
        if (created?.balanceAfter !== undefined) {
          nextUpdates.walletCredits = created.balanceAfter;
        }
        updateUser(nextUpdates);
      }

      setApplications((prev) => [created, ...prev]);
      setFreeAppStatus(studentService.getFreeApplicationStatus());
      await refreshClearanceStatus(university);
      setShowApplyModal(false);
      setShowDocErrors(false);
      setStatement("");
      setDocumentFields(buildDynamicDocumentFields(matchedUniObj, []));
      toast.success(`Application submitted to ${university}! (${requiredCredits} CR deducted)`);
    } catch (err) {
      toast.error(err.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Option A</span>
            <span className="text-slate-600">•</span>
            <span className="text-xs text-slate-400">Direct Submissions</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Send className="w-7 h-7 text-cyan-400" />
            Direct University Applications
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Apply directly to international partner institutions without agency intermediation.
          </p>
        </div>

        <button
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#050B1F] font-bold text-xs transition-all shadow-lg shadow-cyan-500/20"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Direct Application</span>
        </button>
      </div>

      {/* ── Business Rule Status Card: Credit-Based Application Cost ────────── */}
      <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-[#07142D] via-[#0B1228] to-[#07142D] border border-cyan-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
              Credit-Based Platform Model
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-white">
            $0 University Applications cost 20 CR • Paid Applications cost 40 CR + Official Fee
          </h3>
          <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
            <strong className="text-emerald-300">$0 Application Fee Universities (20 CR):</strong> Covered by your 20 Welcome Credits while valid, or standard wallet credits — with <strong className="text-white">৳0 agency service fee &amp; no commission split</strong>.
            <br />
            <strong className="text-cyan-300">Paid University Application Fee (40 CR + Official Fee):</strong> 40 Credits platform service cost, plus the official university fee deposited via our <strong className="text-white">Admin Fee Agent</strong> before clearance.
          </p>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-center">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Your Balance</span>
            <span className="text-sm font-black text-cyan-400">{user?.walletCredits ?? 0} CR</span>
          </div>
          <Link
            to="/student/wallet"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all"
          >
            <CreditCard className="w-4 h-4" />
            <span>Buy Credits</span>
          </Link>
        </div>
      </div>

      {/* ── Applications History List ─────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-bold text-white">Submitted Direct Applications</h2>
          </div>
          <span className="text-xs text-slate-400">{applications.length} Recorded</span>
        </div>

        {applications.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#0B1228] border border-slate-800 space-y-3">
            <Send className="w-10 h-10 mx-auto text-slate-600" />
            <h3 className="text-base font-bold text-white">No direct applications yet</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Start your first university application today using your free tier credit.
            </p>
            <button
              onClick={handleOpenModal}
              className="px-5 py-2 rounded-xl bg-cyan-500 text-[#050B1F] text-xs font-bold"
            >
              Submit Application
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => {
              const isUnseen = app.isSeenByStudent === false;
              return (
                <div
                  key={app._id || app.id}
                  onClick={() => handleItemView(app)}
                  className={`p-6 rounded-3xl transition-all space-y-5 cursor-pointer ${
                    isUnseen
                      ? "bg-violet-950/30 border-l-4 border-l-violet-500 shadow-[inset_0_0_24px_rgba(139,92,246,0.12)] border border-violet-500/40 hover:border-violet-400/60"
                      : "bg-[#0B1228] border border-slate-800 hover:border-cyan-500/30 shadow-lg"
                  }`}
                >
                  {/* Header row */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-[#07142D] border border-slate-700 flex items-center justify-center text-2xl shadow-inner shrink-0">
                        {app.logo || "🎓"}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-extrabold text-white">{app.university}</h3>
                          {isUnseen && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/40 animate-pulse">
                              NEW UPDATE
                            </span>
                          )}
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                            Direct App
                          </span>
                        {app.applicationFeeStatus && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                            {app.applicationFeeStatus}
                          </span>
                        )}
                        {app.feeReceipt && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                            Receipt: {app.feeReceipt}
                          </span>
                        )}
                        {app.externalPortalRef && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                            Uni Ref: {app.externalPortalRef}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-cyan-300 font-medium mt-0.5">
                        {app.degreeLevel ? `${app.degreeLevel} • ` : ""}
                        {app.program}
                        {app.country ? ` • ${app.country}` : ""}
                        {app.intake ? ` • ${app.intake}` : ""}
                      </p>
                      {(app.academicSnapshot?.gpa || app.academicSnapshot?.englishScore) && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Result: <strong className="text-white">{app.academicSnapshot.gpa}{app.academicSnapshot.gpaScale ? ` / ${app.academicSnapshot.gpaScale}` : ""}</strong>
                          {" • "}
                          {app.academicSnapshot.englishTest || "IELTS"}: <strong className="text-cyan-300">{app.academicSnapshot.englishScore}</strong>
                        </p>
                      )}
                      {app.assignedFeeAgent && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Fee Clearance Agent: <span className="text-slate-200 font-semibold">{app.assignedFeeAgent}</span> (Admin Panel)
                        </p>
                      )}
                      <StudentApplicationDocsBar
                        application={app}
                        onApplicationUpdated={(updatedApp) =>
                          setApplications((prev) =>
                            prev.map((a) => ((a._id || a.id) === updatedApp._id ? { ...a, ...updatedApp } : a))
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">Submitted: {app.date}</span>
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                        app.stage === "Accepted"
                          ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                          : app.stage === "Documents Pending"
                          ? "bg-amber-500/15 text-amber-400 border-amber-500/30 animate-pulse"
                          : "bg-blue-500/15 text-blue-400 border-blue-500/30"
                      }`}
                    >
                      {app.stage}
                    </span>
                  </div>
                </div>

                <StudentOfferVisaPanel
                  application={app}
                  onApplicationUpdated={(updatedApp) =>
                    setApplications((prev) =>
                      prev.map((a) => ((a._id || a.id) === updatedApp._id ? { ...a, ...updatedApp } : a))
                    )
                  }
                />

                {/* Progress Strategy */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-slate-400">
                    <span>APPLICATION VERIFICATION PROGRESS</span>
                    <span className="text-cyan-400 font-bold">{app.progress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden p-[1px]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500"
                      style={{ width: `${app.progress}%` }}
                    />
                  </div>
                </div>

                {/* Timeline Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {app.steps?.map((step, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-[#07142D] border border-slate-800 flex items-start gap-2.5 text-xs"
                    >
                      <div className="mt-0.5">
                        {step.status === "completed" && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        {step.status === "current" && <Clock className="w-4 h-4 text-cyan-400 animate-spin" />}
                        {step.status === "warning" && <AlertCircle className="w-4 h-4 text-amber-400" />}
                        {step.status === "upcoming" && (
                          <div className="w-4 h-4 rounded-full border border-slate-700 flex items-center justify-center text-[9px] text-slate-500 font-bold">
                            {idx + 1}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className={`font-bold ${step.status === "upcoming" ? "text-slate-500" : "text-white"} truncate`}>
                          {step.label}
                        </p>
                        <span className="text-[11px] text-slate-400">{step.date}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom link to detailed tracking */}
                <div className="flex justify-end pt-2">
                  <Link
                    to="/student/applications"
                    className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                  >
                    <span>View Full Timeline Tracker</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* ── Submit Direct Application Modal ────────────────────── */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto py-10">
          <div
            className="fixed inset-0 bg-[#050B1F]/85 backdrop-blur-md"
            onClick={() => setShowApplyModal(false)}
          />
          <div className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl bg-[#07142D] border border-slate-800 shadow-2xl space-y-6 my-auto">
            <div className="flex items-start justify-between">
              <div>
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border mb-1 ${
                    feeMode === "zero"
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  }`}
                >
                  <span>
                    {feeMode === "zero"
                      ? `20 CR Self-Direct • All ${ZERO_FEE_UNIVERSITIES.length} Zero-Fee ($0) Universities`
                      : `40 CR + Official Fee • Paid Institutions (${PAID_FEE_UNIVERSITIES.length})`}
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-white">Direct University Application</h2>
                <p className="text-xs text-slate-400">
                  Select a university, confirm program &amp; intake, and upload required documents before submitting
                </p>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitApplication} className="space-y-4 text-xs">
              {/* Fee Mode Switcher: $0 Fee Only (20 CR) vs Paid Institutions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-[#0B1228] border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleSwitchFeeMode("zero")}
                  className={`px-3.5 py-2.5 rounded-xl text-left transition-all border ${
                    feeMode === "zero"
                      ? "bg-emerald-500/15 border-emerald-500/50 text-white shadow-sm"
                      : "bg-transparent border-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs text-emerald-400">
                      $0 Fee Only (20 CR)
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                      {ZERO_FEE_UNIVERSITIES.length} Unis
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    All zero application fee universities only
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchFeeMode("paid")}
                  className={`px-3.5 py-2.5 rounded-xl text-left transition-all border ${
                    feeMode === "paid"
                      ? "bg-amber-500/15 border-amber-500/50 text-white shadow-sm"
                      : "bg-transparent border-transparent text-slate-400 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs text-amber-400">
                      Paid Fee Universities (40 CR)
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      {PAID_FEE_UNIVERSITIES.length} Unis
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Requires Admin Agent fee clearance
                  </p>
                </button>
              </div>

              {/* Select University (Filtered Strictly by Active Mode & Country) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label className="block text-slate-400 font-bold uppercase tracking-wider">
                    {feeMode === "zero"
                      ? `Select $0 Application Fee University (${activeModeUniversities.length} Available)`
                      : `Select Paid Institution (${activeModeUniversities.length} Available)`}
                  </label>
                  <span className={`text-[11px] font-bold ${feeInfo.isZeroFee ? "text-emerald-400" : "text-amber-300"}`}>
                    {feeInfo.isZeroFee ? "✓ $0 Official Fee • 20 CR Service" : `App Fee: ${feeInfo.feeDisplay} + 40 CR`}
                  </span>
                </div>

                {/* Quick University Search + Country Filter + Strictly Filtered Select */}
                <input
                  type="text"
                  value={uniSearch}
                  onChange={(e) => {
                    const q = e.target.value;
                    setUniSearch(q);
                    const pool = feeMode === "zero" ? ZERO_FEE_UNIVERSITIES : PAID_FEE_UNIVERSITIES;
                    const byCountry = countryFilter === "ALL" ? pool : pool.filter((u) => u.country === countryFilter);
                    const cleanQ = q.trim().toLowerCase();
                    const matches = cleanQ
                      ? byCountry.filter((u) => u.name.toLowerCase().includes(cleanQ) || (u.country || "").toLowerCase().includes(cleanQ))
                      : byCountry;
                    if (matches.length > 0 && !matches.some((u) => u.name === university)) {
                      setUniversity(matches[0].name);
                    }
                  }}
                  placeholder={
                    feeMode === "zero"
                      ? `Search among ${ZERO_FEE_UNIVERSITIES.length} zero-fee universities or countries...`
                      : `Search among ${PAID_FEE_UNIVERSITIES.length} paid universities...`
                  }
                  className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-2.5 px-3.5 text-white placeholder:text-slate-500 font-medium focus:outline-none focus:border-cyan-500"
                />

                {/* Country Filter + Strictly Filtered University Select */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="relative">
                    <select
                      aria-label="Filter universities by country"
                      value={countryFilter}
                      onChange={(e) => {
                        const nextCountry = e.target.value;
                        setCountryFilter(nextCountry);
                        const pool = feeMode === "zero" ? ZERO_FEE_UNIVERSITIES : PAID_FEE_UNIVERSITIES;
                        const filteredPool =
                          nextCountry === "ALL" ? pool : pool.filter((u) => u.country === nextCountry);
                        if (filteredPool.length > 0 && !filteredPool.some((u) => u.name === university)) {
                          setUniversity(filteredPool[0].name);
                        }
                      }}
                      className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-3 px-3 text-white font-medium focus:outline-none focus:border-cyan-500"
                    >
                      <option value="ALL">
                        All Countries ({feeMode === "zero" ? ZERO_FEE_UNIVERSITIES.length : PAID_FEE_UNIVERSITIES.length})
                      </option>
                      {(feeMode === "zero" ? zeroFeeCountries : paidFeeCountries).map((item) => (
                        <option key={item.country} value={item.country}>
                          {item.country} ({item.count})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <select
                      aria-label="Select university"
                      required
                      value={
                        activeModeUniversities.some((u) => u.name === university)
                          ? university
                          : activeModeUniversities[0]?.name || ""
                      }
                      onChange={(e) => setUniversity(e.target.value)}
                      className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-3 px-4 text-white font-semibold focus:outline-none focus:border-cyan-500"
                    >
                      {activeModeUniversities.map((u) => (
                        <option key={u.name} value={u.name}>
                          {u.isZero
                            ? `${u.name} — ${u.country} ($0 Fee)`
                            : `${u.name} — ${u.country} (${u.fee})`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Quick Selection Chips for Active Mode Only */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold">
                    {feeMode === "zero" ? "Popular $0 Fee:" : "Popular Paid:"}
                  </span>
                  {(feeMode === "zero"
                    ? ZERO_FEE_UNIVERSITIES.slice(0, 6)
                    : PAID_FEE_UNIVERSITIES.slice(0, 4)
                  ).map((u) => (
                    <button
                      key={u.name}
                      type="button"
                      onClick={() => {
                        setCountryFilter("ALL");
                        setUniversity(u.name);
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                        university === u.name
                          ? feeMode === "zero"
                            ? "bg-emerald-500 text-slate-950 border-emerald-400"
                            : "bg-amber-500 text-slate-950 border-amber-400"
                          : feeMode === "zero"
                          ? "bg-slate-800 text-emerald-400 border-emerald-500/30 hover:bg-slate-700"
                          : "bg-slate-800 text-amber-300 border-amber-500/30 hover:bg-slate-700"
                      }`}
                    >
                      {u.name.split(" (")[0]} ({u.country} • {u.isZero ? "$0" : `$${u.feeUsd}`})
                    </button>
                  ))}
                </div>
              </div>

              {/* ── DYNAMIC APPLICATION FEE VALIDATION & AGENT ASSIGNMENT BOX ── */}
              {feeInfo.isZeroFee ? (
                /* CASE 1: 0 Application Fee -> 20 CR Direct Submission */
                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-[#0B1228] to-emerald-500/10 border border-emerald-500/30 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Zero Official Application Fee ($0) • 20 CR Self-Direct</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong>{university}</strong>{matchedUniObj?.country ? ` (${matchedUniObj.country})` : ""} charges{" "}
                    <span className="text-emerald-300 font-bold">$0 (৳0) official university fee</span>. Submitting directly uses{" "}
                    <span className="text-cyan-300 font-bold">20 CR</span> platform credits (covered by your 20 Welcome Credits if unused).
                  </p>
                </div>
              ) : (
                /* CASE 2: Application Fee > 0 -> Admin Panel Agent Clearance Required */
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0B1228] via-[#07142D] to-[#0B1228] border border-amber-500/40 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-amber-400 font-bold">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>University Application Fee Required: {feeInfo.feeDisplay}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Admify platform service costs <strong className="text-cyan-300">40 CR</strong> for paid institutions, plus <strong>{university}</strong> requires an official institutional fee of <strong className="text-white">{feeInfo.feeDisplay}</strong>.
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      Paid Institution
                    </span>
                  </div>

                  {/* 3 Clearance Phases */}
                  {feeClearance.status === "unpaid" && (
                    <div className="p-4 rounded-xl bg-[#07142D] border border-slate-800 space-y-3">
                      <div className="flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          To submit to this university, contact our <strong>Admin Panel</strong>. Admin will immediately assign a dedicated <strong>Fee Collection Agent</strong> to receive and verify the university application fee on your behalf.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleRequestFeeAgent}
                        disabled={requestingAgent}
                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-[#050B1F] font-extrabold text-xs transition-all shadow-md shadow-cyan-500/20 flex items-center justify-center gap-2"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>{requestingAgent ? "Connecting with Admin Panel..." : "Connect with Admin Panel to Assign Fee Agent"}</span>
                      </button>
                    </div>
                  )}

                  {(feeClearance.status === "agent_assigned" || feeClearance.status === "rejected") && (
                    <div className="p-4 rounded-xl bg-[#07142D] border border-cyan-500/40 space-y-3.5">
                      {feeClearance.status === "rejected" && (
                        <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 space-y-1">
                          <p className="font-bold text-xs flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            Previous Payment Rejected by Admin ({feeClearance.orderId})
                          </p>
                          <p className="text-[11px]">
                            Reason: {feeClearance.rejectionReason || "Verification failed"}. Please submit a valid Transaction ID below.
                          </p>
                        </div>
                      )}
                      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 font-bold text-xs">
                            TA
                          </div>
                          <div>
                            <p className="font-extrabold text-white text-xs">
                              {feeClearance.assignedAgent?.name || "Tanvir Ahmed"}
                            </p>
                            <p className="text-[10px] text-cyan-300">
                              {feeClearance.assignedAgent?.department || "Admin Panel - Official Fee Collection Desk"}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          Agent Assigned
                        </span>
                      </div>

                      {/* Visual 3-Step Fee Clearance Progress */}
                      <div className="grid grid-cols-3 gap-2 text-[10px] font-bold">
                        <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-center">
                          1. Agent Assigned ✓
                        </div>
                        <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 text-center">
                          2. Transfer &amp; TrxID
                        </div>
                        <div className="p-2 rounded-xl bg-[#0B1228] border border-slate-800 text-slate-500 text-center">
                          3. Admin Approval
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-xl bg-[#0B1228] border border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-bold uppercase">Payable Fee:</span>
                            <span className="font-extrabold text-emerald-400">{feeInfo.feeDisplay}</span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">Official</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#0B1228] border border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-slate-400 block text-[10px] font-bold uppercase">Deposit Reference:</span>
                            <span className="font-mono font-bold text-cyan-300">{feeClearance.assignedAgent?.depositRef}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(feeClearance.assignedAgent?.depositRef || "");
                              toast.success("Reference copied!");
                            }}
                            className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[10px] text-white font-bold"
                          >
                            Copy
                          </button>
                        </div>
                      </div>

                      {/* Branded Method Selector */}
                      <div className="space-y-2 pt-1">
                        <label className="block text-[11px] font-bold text-slate-300">
                          Choose Payment Method &amp; Copy Account:
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {PAYMENT_CHANNELS.map((ch) => {
                            const selected = paymentMethod === ch.altId || paymentMethod === ch.id;
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => setPaymentMethod(ch.altId || ch.id)}
                                className={`p-2 rounded-xl border text-left transition-all ${
                                  selected
                                    ? ch.activeRingClass
                                    : "bg-[#0B1228] border-slate-800 hover:border-slate-600"
                                }`}
                              >
                                <span
                                  className="text-[11px] font-black block"
                                  style={{ color: selected ? "#fff" : ch.accentHex }}
                                >
                                  {ch.name}
                                </span>
                                <span className="text-[10px] font-mono text-slate-300 block truncate">
                                  {ch.accountNumber}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Deposit Verification Form */}
                      <div className="pt-2 border-t border-slate-800 space-y-2">
                        <label className="block text-[11px] font-bold text-slate-300">
                          Enter Deposit TrxID / Reference ({paymentMethod}):
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={trxInput}
                            onChange={(e) => setTrxInput(e.target.value)}
                            placeholder="e.g. BKASH99281X"
                            className="flex-1 bg-[#0B1228] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-cyan-500 font-mono"
                          />
                          <button
                            type="button"
                            onClick={handleConfirmDeposit}
                            disabled={confirmingDeposit}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 font-extrabold text-xs transition-all shadow-md shrink-0"
                          >
                            {confirmingDeposit ? "Submitting..." : "Submit Deposit Proof"}
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                        <span>Need assistance with payment?</span>
                        <Link
                          to="/student/messages"
                          target="_blank"
                          className="text-cyan-400 hover:underline flex items-center gap-1 font-bold"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Chat with Agent Tanvir</span>
                        </Link>
                      </div>
                    </div>
                  )}

                  {feeClearance.status === "pending_agent_verification" && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-amber-400 font-bold">
                          <Clock className="w-4 h-4 shrink-0" />
                          <span>Deposit Submitted — Pending Admin Approval</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => refreshClearanceStatus(university)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-[10px] font-bold text-amber-200 transition-all"
                        >
                          Check Approval Status
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                        <div>Order ID: <strong className="font-mono text-white">{feeClearance.orderId || "Submitted"}</strong></div>
                        <div>Payment Method: <strong className="text-white">{feeClearance.paymentMethod}</strong></div>
                        <div>Submitted TrxID: <strong className="font-mono text-cyan-300">{feeClearance.trxId}</strong></div>
                        <div>Amount: <strong className="text-white">{feeInfo.feeDisplay}</strong></div>
                      </div>
                      <p className="text-[10px] text-amber-300/90 pt-1">
                        Your deposit is now visible in the Admin Panel (Payments). Once Admin clicks Approve, this form automatically unlocks for direct university submission.
                      </p>
                    </div>
                  )}

                  {feeClearance.status === "verified" && (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/40 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>University Application Fee Verified & Cleared!</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                        <div>Verified By: <strong className="text-white">{feeClearance.verifiedBy}</strong></div>
                        <div>Official Receipt: <strong className="font-mono text-emerald-300">{feeClearance.receiptNumber}</strong></div>
                        <div>TrxID: <strong className="font-mono text-slate-300">{feeClearance.trxId}</strong></div>
                        <div>Amount: <strong className="text-white">{feeInfo.feeDisplay}</strong></div>
                      </div>
                      <p className="text-[10px] text-emerald-300 pt-1">
                        ✓ Your university fee has been collected by the admin agent and credited to {university}. You may now submit your direct application!
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Target Program & Intake */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold uppercase tracking-wider mb-1.5">
                    Target Program
                  </label>
                  <input
                    type="text"
                    required
                    list="uni-majors-list"
                    value={program}
                    onChange={(e) => setProgram(e.target.value)}
                    placeholder="Select or type target major"
                    className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-3 px-4 text-white font-medium focus:outline-none focus:border-cyan-500"
                  />
                  <datalist id="uni-majors-list">
                    {availableMajors.map((m, mi) => (
                      <option key={mi} value={m.name}>
                        {`${m.name} (${m.degree}) — ${m.tuitionFee || ""}`}
                      </option>
                    ))}
                  </datalist>
                  {availableMajors.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {availableMajors.map((m, mi) => (
                        <button
                          key={mi}
                          type="button"
                          onClick={() => setProgram(m.name)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all ${
                            program === m.name
                              ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                              : "bg-[#0B1228] border-slate-800 text-slate-400 hover:text-white"
                          }`}
                        >
                          {m.name} ({m.degree})
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-slate-400 font-bold uppercase tracking-wider mb-1.5">
                    Target Intake
                  </label>
                  <select
                    value={intake}
                    onChange={(e) => setIntake(e.target.value)}
                    className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-3 px-4 text-white font-medium focus:outline-none focus:border-cyan-500"
                  >
                    {availableIntakes.map((season) => (
                      <option key={season} value={season}>
                        {season}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Explicit Degree Level Selector (B.Sc. vs M.Sc. vs Ph.D.) */}
              <div className="p-3.5 rounded-2xl bg-[#0B1228] border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] text-slate-300 font-bold uppercase tracking-wider">
                    Target Degree Level (Choose B.Sc. / M.Sc. / Ph.D.) *
                  </label>
                  <span className="text-[10px] text-cyan-300 font-bold">
                    Selected: {degreeLevel}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {availableDegreeLevels.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDegreeLevel(lvl)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                        degreeLevel === lvl
                          ? "bg-cyan-500 text-[#050B1F] border-cyan-400 shadow-sm"
                          : "bg-[#07142D] border-slate-700/70 text-slate-300 hover:text-white hover:border-cyan-500/40"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Academic Results & English Proficiency (Required) */}
              <div className="p-4 rounded-2xl bg-[#0B1228] border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">
                      Academic Result &amp; English Proficiency (Required *)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Shared directly with Admin, Assigned Counselor, and University Admissions Desk
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Completed / Current Education *
                    </label>
                    <select
                      value={completedEducation}
                      onChange={(e) => setCompletedEducation(e.target.value)}
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white font-medium focus:outline-none focus:border-cyan-500"
                    >
                      <option value="HSC / A-Level / High School">HSC / A-Level / High School</option>
                      <option value="Diploma / Associate Degree">Diploma / Associate Degree</option>
                      <option value="Bachelor's / Undergraduate (Completed or Final Year)">Bachelor&apos;s / Undergraduate (Completed or Final Year)</option>
                      <option value="Master's / Postgraduate">Master&apos;s / Postgraduate</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Previous / Current Institution
                    </label>
                    <input
                      type="text"
                      value={previousInstitution}
                      onChange={(e) => setPreviousInstitution(e.target.value)}
                      placeholder="e.g. Daffodil Institute of IT / Dhaka Board"
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      GPA / CGPA Result *
                    </label>
                    <input
                      type="text"
                      required
                      value={academicGpa}
                      onChange={(e) => setAcademicGpa(e.target.value)}
                      placeholder="e.g. 3.72 or 5.00"
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white font-bold placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Grading Scale
                    </label>
                    <select
                      value={gpaScale}
                      onChange={(e) => setGpaScale(e.target.value)}
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white font-medium focus:outline-none focus:border-cyan-500"
                    >
                      <option value="4.0">4.0 Scale</option>
                      <option value="5.0">5.0 Scale (SSC/HSC)</option>
                      <option value="%">Percentage (%)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      English Test *
                    </label>
                    <select
                      value={englishTest}
                      onChange={(e) => setEnglishTest(e.target.value)}
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white font-medium focus:outline-none focus:border-cyan-500"
                    >
                      <option value="IELTS">IELTS Academic</option>
                      <option value="TOEFL iBT">TOEFL iBT</option>
                      <option value="PTE">PTE Academic</option>
                      <option value="Duolingo">Duolingo (DET)</option>
                      <option value="MOI">MOI (Medium of Instruction)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-semibold mb-1">
                      Test Score / Band *
                    </label>
                    <input
                      type="text"
                      required
                      value={englishScore}
                      onChange={(e) => setEnglishScore(e.target.value)}
                      placeholder={englishTest === "MOI" ? "MOI Verified" : "e.g. 7.0"}
                      className="w-full bg-[#07142D] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white font-bold placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Document Upload Fields (Required Before Submit) */}
              <div className="p-4 rounded-2xl bg-[#0B1228] border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
                      Required &amp; Dynamic Supporting Documents (PDF / JPG / PNG / WEBP • Max 10MB)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Tailored for {university}. All required documents must be uploaded before submission.
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${
                      documentFields.filter((f) => f.required && !f.uploadedDoc?.url).length === 0
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    {documentFields.filter((f) => f.uploadedDoc?.url).length} / {documentFields.length} Uploaded
                  </span>
                </div>

                <div className="space-y-2.5">
                  {documentFields.map((field) => {
                    const isUploaded = Boolean(field.uploadedDoc?.url);
                    const isMissingError =
                      showDocErrors &&
                      ((field.required && !isUploaded) ||
                        (field.isCustom && (!field.label.trim() || !isUploaded)));

                    return (
                      <div
                        key={field.id}
                        className={`p-3 rounded-xl border transition-all space-y-2 ${
                          isUploaded
                            ? "bg-emerald-500/5 border-emerald-500/35"
                            : isMissingError
                            ? "bg-rose-500/10 border-rose-500/50"
                            : "bg-[#07142D] border-slate-800"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex-1 min-w-0 flex items-center gap-2">
                            <FileText
                              className={`w-4 h-4 shrink-0 ${
                                isUploaded
                                  ? "text-emerald-400"
                                  : isMissingError
                                  ? "text-rose-400"
                                  : "text-cyan-400"
                              }`}
                            />
                            {field.isCustom ? (
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) => handleUpdateDocumentFieldLabel(field.id, e.target.value)}
                                placeholder="Enter document title (e.g. GRE Score, Portfolio)"
                                className="w-full bg-[#0B1228] border border-slate-700/70 rounded-lg py-1.5 px-2.5 text-white text-xs font-semibold focus:outline-none focus:border-cyan-500"
                              />
                            ) : (
                              <span className="font-bold text-white truncate">{field.label}</span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-semibold border border-slate-700">
                              {field.type}
                            </span>
                            {field.required ? (
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  isUploaded
                                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                    : "bg-rose-500/15 text-rose-300 border-rose-500/30"
                                }`}
                              >
                                {isUploaded ? "Uploaded ✓" : "Required *"}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                                Dynamic
                              </span>
                            )}

                            <input
                              ref={(el) => {
                                fileInputRefs.current[field.id] = el;
                              }}
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png,.webp"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleDocumentFileChange(field.id, file);
                              }}
                            />

                            <button
                              type="button"
                              disabled={field.uploading}
                              onClick={() => fileInputRefs.current[field.id]?.click()}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                                field.uploading
                                  ? "bg-slate-800 text-slate-400 cursor-wait"
                                  : isUploaded
                                  ? "bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700"
                                  : "bg-cyan-500 hover:bg-cyan-400 text-[#050B1F]"
                              }`}
                            >
                              {field.uploading ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>{isUploaded ? "Replace" : "Upload File"}</span>
                                </>
                              )}
                            </button>

                            {field.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleRemoveDocumentField(field.id)}
                                title="Remove custom document field"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {isUploaded ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 pl-6 text-[11px] text-emerald-300">
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate font-medium">
                                {field.uploadedDoc.originalName} ({formatFileSize(field.uploadedDoc.size)})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <a
                                href={getApiUrl(field.uploadedDoc.url)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
                              >
                                <Eye className="w-3 h-3" />
                                <span>Preview</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleClearDocumentFile(field.id)}
                                className="text-slate-400 hover:text-rose-400 font-semibold"
                              >
                                Clear
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className={`pl-6 text-[10px] ${isMissingError ? "text-rose-300 font-bold" : "text-slate-400"}`}>
                            {isMissingError
                              ? "Upload required — this application cannot be submitted without this file."
                              : "No file selected yet (Accepted: PDF, JPG, PNG, WEBP up to 10 MB)."}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add Dynamic Document Fields */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Add Extra Document Fields Dynamically
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAddDocumentField(null)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Custom Document Field</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DOC_PRESETS.filter(
                      (p) => !documentFields.some((f) => f.label.toLowerCase().trim() === p.label.toLowerCase().trim())
                    ).map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleAddDocumentField(preset)}
                        className="px-2 py-1 rounded-lg bg-[#07142D] hover:bg-slate-800 text-slate-300 border border-slate-700/70 text-[10px] font-semibold transition-all"
                      >
                        + {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase tracking-wider mb-1.5">
                  Application Statement / Applicant Notes
                </label>
                <textarea
                  rows={2}
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Any specific department or scholarship instructions for the university committee..."
                  className="w-full bg-[#0B1228] border border-slate-700/60 rounded-xl py-2.5 px-3 text-white focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <div className="text-[11px] text-slate-400">
                  {documentFields.filter((f) => f.required && !f.uploadedDoc?.url).length > 0 ? (
                    <span className="text-amber-300 font-semibold">
                      {documentFields.filter((f) => f.required && !f.uploadedDoc?.url).length} required document(s) pending upload
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-semibold">
                      ✓ All required documents uploaded ({documentFields.filter((f) => f.uploadedDoc?.url).length} attached)
                    </span>
                  )}
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowApplyModal(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      documentFields.some((f) => f.uploading) ||
                      (!feeInfo.isZeroFee && feeClearance.status !== "verified")
                    }
                    className={`px-6 py-2.5 rounded-xl font-extrabold text-xs shadow-md transition-all flex items-center gap-2 ${
                      submitting ||
                      documentFields.some((f) => f.uploading) ||
                      (!feeInfo.isZeroFee && feeClearance.status !== "verified")
                        ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                        : "bg-cyan-500 hover:bg-cyan-400 text-[#050B1F] shadow-cyan-500/20"
                    }`}
                  >
                    {submitting ? (
                      "Submitting Application..."
                    ) : !feeInfo.isZeroFee && feeClearance.status !== "verified" ? (
                      "Admin Fee Clearance Required"
                    ) : (
                      `Submit Direct Application (${feeInfo.isZeroFee ? "20 CR • $0 Uni Fee" : "40 CR • Fee Cleared"})`
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DirectApplicationsPage;

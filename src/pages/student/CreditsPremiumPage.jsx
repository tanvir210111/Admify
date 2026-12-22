import React, { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import { api, getApiUrl } from "../../lib/api";
import { studentService } from "../../services/studentService";
import { PAYMENT_CHANNELS, getPaymentChannelStyle } from "../../utils/paymentChannels";
import {
  Wallet,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Plus,
  Zap,
  X,
  Tag,
  Receipt,
  Copy,
  Upload,
  Eye,
  Lock,
  Loader2,
  Clock,
  CreditCard,
  Check,
} from "lucide-react";
import { CREDIT_PACKAGES, CREDIT_COSTS } from "../../utils/creditConstants";
import toast from "react-hot-toast";

const PACKAGE_PERKS = {
  starter: ["Try 1 Zero-Fee ($0) Direct App", "Valid 30 days from registration"],
  basic: ["Up to 5 Direct Applications", "OR 10 AI SOP/LOR generations"],
  standard: ["25 Zero-Fee Direct Applications", "Complete AI toolkit & probability checks"],
  premium: ["Unlocks 800 CR Agency Assistance", "Priority counselor guidance + AI suite"],
  ultimate: ["Covers 1,500 CR Full Managed Service", "500 CR extra buffer for applications"],
};

function CreditsPremiumPage() {
  const { user, updateUser } = useAuth();

  const [wallet, setWallet] = useState({
    availableCredits: user?.walletCredits ?? 0,
    freeCredits: user?.freeCredits ?? 0,
    paidCredits: user?.paidCredits ?? 0,
    freeCreditExpiresAt: user?.freeCreditExpiresAt ?? null,
    isFreeExpired: false,
    freeCreditsForfeited: false,
    totalPurchasedCredits: user?.totalPurchasedCredits ?? 0,
    totalUsedCredits: user?.totalUsedCredits ?? 0,
    creditTransactions: [],
    paymentOrders: [],
  });

  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [selectedPack, setSelectedPack] = useState(CREDIT_PACKAGES[2]); // Standard 500 CR default
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Checkout states
  const [paymentMethod, setPaymentMethod] = useState("bKash");
  const [transactionId, setTransactionId] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const proofInputRef = useRef(null);

  const loadWallet = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/wallet");
      if (res?.data) {
        setWallet(res.data);
        if (updateUser) {
          updateUser({
            walletCredits: res.data.availableCredits,
            freeCredits: res.data.freeCredits,
            paidCredits: res.data.paidCredits,
          });
        }
      }
    } catch (err) {
      console.warn("Wallet load warning:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleApplyCoupon = async (e) => {
    e?.preventDefault();
    if (!couponCode.trim()) {
      toast.error("Please enter a coupon code");
      return;
    }
    setValidatingCoupon(true);
    try {
      const res = await api.post("/api/wallet/coupon/validate", {
        couponCode: couponCode.trim(),
        packageId: selectedPack.id,
      });
      if (res?.data) {
        setAppliedCoupon(res.data);
        toast.success(`Coupon applied! ${res.data.discountPercent}% discount unlocked`);
      }
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.message || "Invalid or expired coupon");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleOpenBuyModal = (pkg) => {
    if (pkg.isFree) {
      toast("Free Starter credits are granted upon registration.", { icon: "ℹ️" });
      return;
    }
    setSelectedPack(pkg);
    setCouponCode("");
    setAppliedCoupon(null);
    setPaymentMethod("bKash");
    setTransactionId("");
    setAccountNumber("");
    setScreenshotUrl("");
    setShowBuyModal(true);
  };

  const handleUploadProofFile = async (file) => {
    if (!file) return;
    const allowed = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
    if (!allowed.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      toast.error("Only JPG, PNG, WEBP, or PDF files are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size exceeds 10 MB limit.");
      return;
    }
    setUploadingProof(true);
    try {
      const doc = await studentService.uploadDirectApplicationDocument(file, {
        label: `Payment Receipt (${paymentMethod})`,
        type: "Payment Proof",
      });
      setScreenshotUrl(doc.url);
      toast.success("Payment slip uploaded!");
    } catch (err) {
      toast.error(err.message || "Failed to upload screenshot");
    } finally {
      setUploadingProof(false);
    }
  };

  const basePrice = selectedPack.priceBdt;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalPrice = Math.max(0, basePrice - discountAmount);
  const activeChannel = useMemo(() => getPaymentChannelStyle(paymentMethod), [paymentMethod]);

  const handleSubmitPayment = async (e) => {
    e.preventDefault();
    if (!transactionId.trim()) {
      toast.error("Please provide the Transaction ID from your payment SMS/receipt");
      return;
    }

    setSubmittingPayment(true);
    try {
      const res = await api.post("/api/wallet/payment-order", {
        packageId: selectedPack.id,
        couponCode: appliedCoupon?.code || "",
        paymentMethod,
        transactionId: transactionId.trim(),
        accountNumber: accountNumber.trim(),
        screenshotUrl: screenshotUrl.trim(),
        paidAmount: finalPrice,
      });

      toast.success(
        res?.message || "Payment submitted! Admin will verify within 1-2 hours.",
        { duration: 5000 }
      );
      setShowBuyModal(false);
      loadWallet();
    } catch (err) {
      toast.error(err.message || "Failed to submit payment order");
    } finally {
      setSubmittingPayment(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard?.writeText(text);
    toast.success(`Copied: ${text}`);
  };

  const filteredOrders = useMemo(() => {
    const list = wallet.paymentOrders || [];
    if (orderFilter === "ALL") return list;
    return list.filter((p) => p.status === orderFilter);
  }, [wallet.paymentOrders, orderFilter]);

  const totalPendingBdt = useMemo(
    () =>
      (wallet.paymentOrders || [])
        .filter((p) => p.status === "PENDING_VERIFICATION")
        .reduce((sum, p) => sum + (Number(p.finalAmount) || 0), 0),
    [wallet.paymentOrders]
  );

  const freeRatio =
    wallet.availableCredits > 0
      ? Math.round((wallet.freeCredits / wallet.availableCredits) * 100)
      : 0;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Student Finance</span>
            <span className="text-slate-600">•</span>
            <span className="text-xs text-slate-400">Pay-As-You-Go • 1 CR = ৳100 BDT</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Wallet className="w-7 h-7 text-cyan-400" />
            Wallet &amp; Payment Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Zero recurring subscriptions. Instant credit top-ups via bKash, Nagad, Rocket &amp; City Bank with full audit transparency.
          </p>
        </div>

        <button
          onClick={() => handleOpenBuyModal(CREDIT_PACKAGES[2])}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 hover:brightness-110 text-white font-extrabold text-xs transition-all shadow-lg shadow-cyan-500/25"
        >
          <Plus className="w-4 h-4" />
          <span>Top Up Credits</span>
        </button>
      </div>

      {/* ── Hero Virtual Wallet Card + Summary Tiles ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Virtual Fintech Balance Card */}
        <div className="lg:col-span-5 p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#0F2147] via-[#0B1736] to-[#081024] border border-cyan-500/35 shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[210px]">
          <div className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-cyan-500/15 blur-2xl pointer-events-none" />
          <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-indigo-500/15 blur-2xl pointer-events-none" />

          <div className="relative flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-bold text-cyan-300 uppercase tracking-wider">
                <ShieldCheck className="w-3 h-3" /> Admify Student Wallet
              </span>
              <p className="text-3xl sm:text-4xl font-black text-white mt-3 tracking-tight">
                {wallet.availableCredits} <span className="text-base font-extrabold text-cyan-400">CR</span>
              </p>
              <p className="text-sm font-bold text-emerald-400 mt-0.5">
                ≈ ৳{(wallet.availableCredits * 100).toLocaleString("en-BD")} BDT Value
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400/20 to-blue-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="relative space-y-2 pt-4 mt-4 border-t border-white/10">
            <div className="flex justify-between text-[11px] text-slate-300 font-semibold">
              <span>Welcome ({wallet.freeCredits} CR)</span>
              <span>Paid ({wallet.paidCredits} CR)</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden flex">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{ width: `${freeRatio}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all"
                style={{ width: `${100 - freeRatio}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400">
              <span>Holder: {user?.name || "Student"}</span>
              <span className="text-cyan-300 font-bold">1 Credit = ৳100</span>
            </div>
          </div>
        </div>

        {/* 3 Breakdown Tiles */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-3xl bg-[#0B1228] border border-amber-500/30 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Welcome Gift</span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Sparkles className="w-4 h-4" />
              </div>
            </div>
            <div className="my-3">
              <p className="text-3xl font-black text-white">
                {wallet.freeCredits} <span className="text-xs text-amber-400 font-bold">CR</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {wallet.freeCreditsForfeited
                  ? "Replaced by permanent Paid Credits"
                  : wallet.isFreeExpired
                  ? "Expired (30-day window ended)"
                  : wallet.freeCreditExpiresAt
                  ? `Expires ${new Date(wallet.freeCreditExpiresAt).toLocaleDateString()}`
                  : "Valid for 30 days"}
              </p>
            </div>
            <div className="pt-2 border-t border-slate-800 text-[10px] text-amber-300 font-semibold">
              Covers 1 $0-fee application
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#0B1228] border border-emerald-500/30 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Paid Credits</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="my-3">
              <p className="text-3xl font-black text-white">
                {wallet.paidCredits} <span className="text-xs text-emerald-400 font-bold">CR</span>
              </p>
              <p className="text-xs text-emerald-400 font-bold mt-1">
                ৳{(wallet.paidCredits * 100).toLocaleString("en-BD")} BDT
              </p>
            </div>
            <div className="pt-2 border-t border-slate-800 text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Never expires
            </div>
          </div>

          <div className="p-5 rounded-3xl bg-[#0B1228] border border-purple-500/30 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Activity</span>
              <div className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <div className="my-3">
              <p className="text-3xl font-black text-white">
                {wallet.totalUsedCredits} <span className="text-xs text-purple-400 font-bold">Used</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Purchased: {wallet.totalPurchasedCredits} CR
              </p>
            </div>
            <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-300 font-semibold">
              {totalPendingBdt > 0
                ? `Pending review: ৳${totalPendingBdt.toLocaleString("en-BD")}`
                : "100% transparent audit ledger"}
            </div>
          </div>
        </div>
      </div>

      {/* ── Credit Packages Grid ──────────────────────────────────────── */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0B1228] border border-slate-800 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              Choose a Credit Package
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Accepted Channels: bKash Merchant, Nagad, Rocket &amp; City Bank PLC • Promo coupons supported
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PAYMENT_CHANNELS.map((ch) => (
              <span
                key={ch.id}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${ch.badgeClass}`}
              >
                {ch.name}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {CREDIT_PACKAGES.map((pkg) => {
            const isStarter = pkg.isFree;
            const isPopular = pkg.id === "standard";
            const isPremium = pkg.id === "premium";
            const isUltimate = pkg.id === "ultimate";
            const perks = PACKAGE_PERKS[pkg.id] || [];

            return (
              <div
                key={pkg.id}
                className={`p-5 rounded-2xl bg-[#07142D] border transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${
                  isPopular
                    ? "border-cyan-400 ring-2 ring-cyan-500/20 shadow-xl shadow-cyan-500/10"
                    : isPremium
                    ? "border-purple-500/50 hover:border-purple-400"
                    : isUltimate
                    ? "border-amber-500/50 hover:border-amber-400"
                    : "border-slate-800 hover:border-slate-600"
                }`}
              >
                {(isPopular || isPremium || isUltimate) && (
                  <div
                    className={`absolute top-0 left-0 right-0 h-1 ${
                      isPopular
                        ? "bg-gradient-to-r from-cyan-400 to-blue-500"
                        : isPremium
                        ? "bg-gradient-to-r from-purple-400 to-pink-500"
                        : "bg-gradient-to-r from-amber-400 to-orange-500"
                    }`}
                  />
                )}

                <div className="space-y-3 pt-1">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="text-sm font-extrabold text-white">{pkg.name}</h3>
                    {isPopular && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 uppercase">
                        Popular
                      </span>
                    )}
                    {isPremium && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-purple-500/20 text-purple-300 border border-purple-500/40 uppercase">
                        Agency Pack
                      </span>
                    )}
                    {isUltimate && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase">
                        Best Value
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white">{pkg.credits}</span>
                      <span className="text-xs font-bold text-cyan-400">CR</span>
                    </div>
                    <p className="text-sm font-black text-emerald-400 mt-1">
                      {isStarter ? "Free" : `৳${pkg.priceBdt.toLocaleString("en-BD")}`}{" "}
                      {!isStarter && <span className="text-[10px] text-slate-400 font-normal">BDT</span>}
                    </p>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-snug">{pkg.description}</p>

                  {perks.length > 0 && (
                    <ul className="space-y-1 pt-1">
                      {perks.map((perk, idx) => (
                        <li key={idx} className="text-[10px] text-slate-300 flex items-start gap-1.5">
                          <Check className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-800">
                  {isStarter ? (
                    <button
                      disabled
                      className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-800/80 text-slate-400 cursor-default"
                    >
                      Welcome Gift
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOpenBuyModal(pkg)}
                      className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                        isPopular
                          ? "bg-gradient-to-r from-cyan-500 to-blue-500 hover:brightness-110 text-[#050B1F] shadow-md shadow-cyan-500/20"
                          : "bg-slate-800 hover:bg-cyan-500 hover:text-[#050B1F] text-white"
                      }`}
                    >
                      Select &amp; Pay →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Platform Service Costs Reference ─────────────────────────── */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#0B1228] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-cyan-400" />
              Service Credit Costs Catalog
            </h2>
            <p className="text-xs text-slate-400">
              Credits deduct strictly upon successful completion. Browsing is always 0 CR.
            </p>
          </div>
          <span className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-3 py-1 rounded-full">
            1 CR = ৳100 BDT
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {Object.values(CREDIT_COSTS).map((srv) => (
            <div
              key={srv.code}
              className="p-3.5 rounded-2xl bg-[#07142D] border border-slate-800/80 flex items-center justify-between"
            >
              <div className="min-w-0 pr-3">
                <p className="text-xs font-bold text-white truncate">{srv.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{srv.description}</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-black text-cyan-400">{srv.credits} CR</span>
                <span className="text-[10px] text-slate-400 block">
                  ৳{(srv.credits * 100).toLocaleString("en-BD")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Payment History & Credit Usage Ledger ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment History */}
        <div className="p-6 rounded-3xl bg-[#0B1228] border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" />
              Payment History
            </h2>

            <div className="flex items-center gap-1">
              {[
                { key: "ALL", label: "All" },
                { key: "PENDING_VERIFICATION", label: "Pending" },
                { key: "APPROVED", label: "Approved" },
                { key: "REJECTED", label: "Rejected" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setOrderFilter(t.key)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    orderFilter === t.key
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/35"
                      : "bg-[#07142D] text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-slate-400 bg-[#07142D] rounded-2xl border border-slate-800">
              Loading payment records...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 bg-[#07142D] rounded-2xl border border-slate-800">
              No payment orders found in this view.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
              {filteredOrders.map((p) => {
                const statusColor =
                  p.status === "APPROVED"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : p.status === "REJECTED"
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/30";
                const channel = getPaymentChannelStyle(p.paymentMethod);

                return (
                  <div
                    key={p._id || p.orderId}
                    className="p-3.5 rounded-2xl bg-[#07142D] border border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-cyan-300 font-bold shrink-0">{p.orderId}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-white font-semibold truncate">{p.packageName}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusColor}`}>
                        {p.status === "PENDING_VERIFICATION" ? "Pending" : p.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${channel.badgeClass}`}>
                          {p.paymentMethod}
                        </span>
                        <span>
                          TrxID: <strong className="text-slate-200 font-mono">{p.transactionId}</strong>
                        </span>
                      </div>
                      <span className="text-emerald-400 font-extrabold">
                        ৳{p.finalAmount?.toLocaleString("en-BD")}{" "}
                        {p.orderType === "UNIVERSITY_APP_FEE" || p.packageId === "university_app_fee"
                          ? "(App Fee)"
                          : `(${p.credits} CR)`}
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-500 flex items-center justify-between border-t border-slate-800/80 pt-1.5">
                      <span>{new Date(p.submittedDate || p.createdAt).toLocaleString()}</span>
                      <div className="flex items-center gap-2">
                        {p.screenshotUrl && (
                          <a
                            href={getApiUrl(p.screenshotUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-bold"
                          >
                            <Eye className="w-3 h-3" /> Proof
                          </a>
                        )}
                        {p.verifiedDate && <span>Verified: {new Date(p.verifiedDate).toLocaleDateString()}</span>}
                      </div>
                    </div>

                    {p.status === "REJECTED" && p.rejectionReason && (
                      <p className="text-[11px] text-rose-400 bg-rose-500/10 p-2 rounded-xl border border-rose-500/20">
                        Reason: {p.rejectionReason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Credit Transaction Ledger */}
        <div className="p-6 rounded-3xl bg-[#0B1228] border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              Credit Usage &amp; Ledger
            </h2>
            <span className="text-[11px] text-slate-400">Live audit trail</span>
          </div>

          {wallet.creditTransactions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400 bg-[#07142D] rounded-2xl border border-slate-800">
              No credit transactions yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[430px] overflow-y-auto pr-1">
              {wallet.creditTransactions.map((tx) => {
                const isPositive = tx.credits > 0;
                return (
                  <div
                    key={tx._id || tx.transactionId}
                    className="p-3.5 rounded-2xl bg-[#07142D] border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          isPositive
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        }`}
                      >
                        {isPositive ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{tx.desc}</p>
                        <span className="text-[10px] text-slate-400">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : "Recent"}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`font-black ${isPositive ? "text-emerald-400" : "text-rose-400"}`}>
                        {isPositive ? `+${tx.credits} CR` : `${tx.credits} CR`}
                      </span>
                      <span className="text-[10px] text-slate-400 block">Bal: {tx.balanceAfter} CR</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── Branded Fintech Checkout Modal ───────────────────────────── */}
      {showBuyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto py-8">
          <div
            className="fixed inset-0 bg-[#050B1F]/85 backdrop-blur-md"
            onClick={() => setShowBuyModal(false)}
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-7 rounded-3xl bg-[#07142D] border border-slate-700/80 shadow-2xl space-y-5 my-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold mb-1">
                  <Lock className="w-3 h-3" /> Verified BDT Checkout
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-white">
                  {selectedPack.name} Pack • {selectedPack.credits} Credits
                </h3>
                <p className="text-xs text-slate-400">
                  Complete transfer via your preferred Bangladeshi payment channel &amp; submit TrxID
                </p>
              </div>
              <button
                onClick={() => setShowBuyModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Select Payment Method Brand Cards */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1. Choose Payment Channel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PAYMENT_CHANNELS.map((ch) => {
                  const selected = paymentMethod === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setPaymentMethod(ch.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        selected
                          ? ch.activeRingClass
                          : "bg-[#0B1228] border-slate-800 hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="text-xs font-black"
                          style={{ color: selected ? "#fff" : ch.accentHex }}
                        >
                          {ch.name}
                        </span>
                        {selected && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-1 truncate">{ch.type}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Active Channel Account Details & Instructions */}
            <div
              className="p-4 rounded-2xl bg-[#0B1228] border space-y-3"
              style={{ borderColor: `${activeChannel.accentHex}55` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Send Exactly ৳{finalPrice.toLocaleString("en-BD")} BDT to {activeChannel.label}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-base sm:text-lg font-mono font-black text-white">
                      {activeChannel.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(activeChannel.copyValue)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-white transition-all"
                    >
                      <Copy className="w-3 h-3" /> Copy
                    </button>
                  </div>
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    {activeChannel.accountTitle}
                    {activeChannel.routing ? ` • ${activeChannel.routing}` : ""}
                  </span>
                </div>

                <div className="text-right px-3 py-2 rounded-xl bg-[#07142D] border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Payable Total</span>
                  <span className="text-lg font-black text-emerald-400">
                    ৳{finalPrice.toLocaleString("en-BD")}
                  </span>
                </div>
              </div>

              <ol className="space-y-1 text-[11px] text-slate-300 border-t border-slate-800/80 pt-2.5">
                {activeChannel.steps.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-white/10 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 text-cyan-300">
                      {i + 1}
                    </span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Promo Coupon + Receipt Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300">Promo Coupon (Optional)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="COUPON CODE"
                    className="flex-1 bg-[#0B1228] border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-white uppercase placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    disabled={validatingCoupon}
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs shrink-0"
                  >
                    {validatingCoupon ? "..." : "Apply"}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#0B1228] border border-slate-800 space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>{selectedPack.credits} Credits Base:</span>
                  <span>৳{basePrice.toLocaleString("en-BD")}</span>
                </div>
                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <span>Discount ({appliedCoupon.discountPercent}%):</span>
                    <span>-৳{discountAmount.toLocaleString("en-BD")}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-slate-800 font-extrabold text-white">
                  <span>Final Payable:</span>
                  <span className="text-cyan-400">৳{finalPrice.toLocaleString("en-BD")} BDT</span>
                </div>
              </div>
            </div>

            {/* Step 3: Submission Form + Screenshot Upload */}
            <form onSubmit={handleSubmitPayment} className="space-y-3 border-t border-slate-800 pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Transaction ID (TrxID) *</label>
                  <input
                    type="text"
                    required
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 9K28DJ93X1"
                    className="w-full bg-[#0B1228] border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-300">Sender Number / Bank A/C</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 017XXXXXXXX"
                    className="w-full bg-[#0B1228] border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Payment Screenshot File Upload or Link */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300">
                  Payment Slip / Screenshot Proof (Optional — Recommended)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadProofFile(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingProof}
                    onClick={() => proofInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-bold"
                  >
                    {uploadingProof ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Screenshot</span>
                      </>
                    )}
                  </button>

                  <input
                    type="text"
                    value={screenshotUrl}
                    onChange={(e) => setScreenshotUrl(e.target.value)}
                    placeholder="Or paste receipt image URL..."
                    className="flex-1 min-w-[180px] bg-[#0B1228] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                  />

                  {screenshotUrl && (
                    <a
                      href={getApiUrl(screenshotUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </a>
                  )}
                </div>
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" /> Verified by Admin within 1–2 hours
                </span>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowBuyModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPayment || uploadingProof}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white font-extrabold text-xs shadow-lg shadow-cyan-500/20 disabled:opacity-60"
                  >
                    {submittingPayment
                      ? "Submitting..."
                      : `Confirm & Submit ৳${finalPrice.toLocaleString("en-BD")} Payment`}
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

export default CreditsPremiumPage;

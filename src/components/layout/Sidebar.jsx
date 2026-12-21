import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  User,
  GraduationCap,
  FolderOpen,
  Sparkles,
  Building2,
  GitCompare,
  Award,
  Calculator,
  DollarSign,
  FileEdit,
  ScrollText,
  Send,
  Users2,
  FileCheck2,
  MessageSquare,
  Bot,
  Bell,
  Wallet,
  AlertTriangle,
  Settings,
  LogOut,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "../../context/AuthContext";
import { useStudentBadges, formatBadgeCount } from "../../context/StudentBadgeContext";
import { useTheme } from "../../context/ThemeContext";

// Clean, uncluttered navigation items
const navigationItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/student/dashboard" },
  { icon: Sparkles, label: "AI Recommendations", path: "/student/recommendations", countKey: "recommendations" },
  { icon: Building2, label: "Universities", path: "/student/universities" },
  { icon: GitCompare, label: "Compare Universities", path: "/student/compare" },
  { icon: Award, label: "Scholarships", path: "/student/scholarships", countKey: "scholarships" },
  { icon: Calculator, label: "Admission Probability", path: "/student/probability" },
  { icon: DollarSign, label: "Cost Estimator", path: "/student/cost-estimator" },
  { icon: Send, label: "Direct Applications", path: "/student/direct-applications", countKey: "directApplications" },
  { icon: Users2, label: "Agency Assistance", path: "/student/agency-assistance", countKey: "agencyAssistance" },
  { icon: FileCheck2, label: "Application Tracking", path: "/student/applications", countKey: "applications" },
  { icon: FileEdit, label: "SOP Generator", path: "/student/sop-generator" },
  { icon: ScrollText, label: "LOR Generator", path: "/student/lor-generator" },
  { icon: Bot, label: "Chatbot", path: "/student/chatbot" },
  { icon: MessageSquare, label: "Messages", path: "/student/messages", countKey: "messages" },
  { icon: FolderOpen, label: "Documents", path: "/student/documents", countKey: "documents" },
  { icon: User, label: "Profile", path: "/student/profile" },
  { icon: GraduationCap, label: "Academic Profile", path: "/student/academic-profile" },
  { icon: Bell, label: "Notifications", path: "/student/notifications", countKey: "notifications" },
  { 
    icon: Wallet, 
    label: "Wallet & Credits", 
    path: "/student/wallet",
    altPaths: ["/student/credits"]
  },
  { icon: AlertTriangle, label: "Reports & Complaints", path: "/student/reports", countKey: "reports" },
  { icon: Settings, label: "Settings", path: "/student/settings" },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { sidebarCounts } = useStudentBadges();
  const { isLight } = useTheme();

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const fullName = user?.user_metadata?.full_name || user?.name || "Student";

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#050B1F]/80 backdrop-blur-md z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Balanced, Clean Sidebar (w-64 = 256px) */}
      <aside
        className={`fixed top-0 left-0 w-64 h-screen flex flex-col pt-5 pb-3 z-50 border-r transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          isLight
            ? "bg-white border-slate-200 shadow-sm"
            : "bg-[#07142D] border-slate-800/80 shadow-2xl"
        }`}
      >
        {/* Brand Header */}
        <div className="px-4 mb-4 flex items-center justify-between">
          <Link
            to="/student/dashboard"
            onClick={() => {
              if (window.innerWidth < 1024) onClose();
            }}
            className="flex items-center gap-2.5 group"
          >
            {isLight ? (
              <img src="/logo-mark-light.png" alt="Admify Logo" className="w-8 h-8 object-contain shrink-0" />
            ) : (
              <div className="w-8 h-8 rounded-xl bg-[#0B1228] border border-cyan-500/30 flex items-center justify-center shadow-md p-1.5 overflow-hidden shrink-0 group-hover:border-cyan-400 transition-colors">
                <Sparkles className="w-4 h-4 text-cyan-400" />
              </div>
            )}
            <div>
              <span className={`text-base font-extrabold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
                Admify
              </span>
              <p className={`text-[10px] font-medium ${isLight ? "text-blue-600" : "text-slate-400"}`}>Student Portal</p>
            </div>
          </Link>

          <button
            onClick={onClose}
            className={`lg:hidden p-1 rounded-lg transition-colors ${isLight ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100" : "text-slate-400 hover:text-white hover:bg-slate-800"}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean, Relaxed Navigation List — Comfortable line-height & no crowding */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto custom-scrollbar pr-2 pb-6">
          {navigationItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.altPaths && item.altPaths.some((p) => location.pathname === p));

            const Icon = item.icon;
            const rawCount = item.countKey ? sidebarCounts[item.countKey] : 0;
            const badgeText = formatBadgeCount(rawCount);

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 1024) onClose();
                }}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all duration-150 select-none ${
                  isActive
                    ? isLight
                      ? "bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/80 shadow-xs"
                      : "bg-purple-600/15 text-purple-300 font-semibold border border-purple-500/30 shadow-sm"
                    : isLight
                      ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/60"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive
                      ? isLight ? "text-indigo-600" : "text-purple-400"
                      : isLight ? "text-slate-400 group-hover:text-slate-700" : "text-slate-400 group-hover:text-slate-200"
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
                {badgeText && (
                  <span className={`ml-auto px-2 py-0.5 text-[10px] font-extrabold rounded-full border ${
                    isLight
                      ? "bg-indigo-100 text-indigo-700 border-indigo-200"
                      : "bg-violet-500/20 text-violet-300 border-violet-500/30 shadow-[0_0_10px_rgba(139,92,246,0.2)]"
                  }`}>
                    {badgeText}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Footer Profile & Logout */}
        <div className={`p-2.5 mx-3 mt-1 rounded-2xl border flex items-center justify-between ${
          isLight ? "bg-slate-50 border-slate-200" : "bg-[#0B1228] border-slate-800"
        }`}>
          <Link
            to="/student/profile"
            onClick={() => {
              if (window.innerWidth < 1024) onClose();
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 group"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 p-[1.5px] shrink-0">
              <div className={`w-full h-full rounded-full flex items-center justify-center text-xs font-bold overflow-hidden ${
                isLight ? "bg-white text-slate-900" : "bg-[#07142D] text-white"
              }`}>
                {fullName.charAt(0).toUpperCase()}
              </div>
            </div>
            <div className="truncate">
              <p className={`text-xs font-bold truncate transition-colors ${
                isLight ? "text-slate-900 group-hover:text-blue-600" : "text-white group-hover:text-cyan-300"
              }`}>
                {fullName}
              </p>
              <p className={`text-[10px] truncate ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Global Student
              </p>
            </div>
          </Link>

          <button
            onClick={handleLogout}
            title="Sign out"
            className={`p-1.5 rounded-lg transition-colors shrink-0 ml-1 ${
              isLight ? "text-slate-500 hover:text-rose-600 hover:bg-rose-50" : "text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
            }`}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </>
  );
}

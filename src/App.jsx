import React, { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Toaster } from "react-hot-toast";
import LandingPage from "./pages/LandingPage";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";

const ChatWidget = lazy(() => import("./components/chat/ChatWidget"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ActivateAgency = lazy(() => import("./pages/ActivateAgency"));
const ActivateUniversityRep = lazy(() => import("./pages/ActivateUniversityRep"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));

const DashboardLayout = lazy(() => import("./components/layout/DashboardLayout"));
const StudentDashboard = lazy(() => import("./pages/dashboards/StudentDashboard"));
const AgentDashboard = lazy(() => import("./pages/dashboards/AgentDashboard"));
const AdminDashboard = lazy(() => import("./pages/dashboards/AdminDashboard"));

// ── Agency Portal Layout and Page Imports ───────────────────────────────────
const AgencyLayout = lazy(() => import("./components/agency/AgencyLayout"));
const AgyDashboard = lazy(() => import("./pages/agency/AgencyDashboard"));
const AgyAgents = lazy(() => import("./pages/agency/AgencyAgents"));
const AgyStudents = lazy(() => import("./pages/agency/AgencyStudents"));
const AgyApplications = lazy(() => import("./pages/agency/AgencyApplications"));
const AgyServiceRequests = lazy(() => import("./pages/agency/AgencyServiceRequests"));
const AgyUniversityPartnerships = lazy(() => import("./pages/agency/AgencyUniversityPartnerships"));
const AgyMessages = lazy(() => import("./pages/agency/AgencyMessages"));
const AgyDocuments = lazy(() => import("./pages/agency/AgencyDocuments"));
const AgyPerformance = lazy(() => import("./pages/agency/AgencyPerformance"));
const AgyNotifications = lazy(() => import("./pages/agency/AgencyNotifications"));
const AgyReports = lazy(() => import("./pages/agency/AgencyReports"));
const AgyServiceHistory = lazy(() => import("./pages/agency/AgencyServiceHistory"));
const AgyProfile = lazy(() => import("./pages/agency/AgencyProfile"));
const AgySettings = lazy(() => import("./pages/agency/AgencySettings"));

// ── Admin Portal Layout and Page Imports ────────────────────────────────────
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const AdmDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdmUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdmStudents = lazy(() => import("./pages/admin/AdminStudents"));
const AdmAgencies = lazy(() => import("./pages/admin/AdminAgencies"));
const AdmAgents = lazy(() => import("./pages/admin/AdminAgents"));
const AdmLiveAgents = lazy(() => import("./pages/admin/AdminLiveAgents"));
const AdmUniReps = lazy(() => import("./pages/admin/AdminUniReps"));
const AdmUniversities = lazy(() => import("./pages/admin/AdminUniversities"));
const AdmScholarships = lazy(() => import("./pages/admin/AdminScholarships"));
const AdmApplications = lazy(() => import("./pages/admin/AdminApplications"));
const AdmPartnerships = lazy(() => import("./pages/admin/AdminPartnerships"));
const AdmRecommendations = lazy(() => import("./pages/admin/AdminRecommendations"));
const AdmSopLor = lazy(() => import("./pages/admin/AdminSopLor"));
const AdmWallet = lazy(() => import("./pages/admin/AdminWallet"));
const AdmCoupons = lazy(() => import("./pages/admin/AdminCoupons"));
const AdmCountries = lazy(() => import("./pages/admin/AdminCountries"));
const AdmPayments = lazy(() => import("./pages/admin/AdminPayments"));
const AdmNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdmReports = lazy(() => import("./pages/admin/AdminReports"));
const AdmSupport = lazy(() => import("./pages/admin/AdminSupport"));
const AdmConversations = lazy(() => import("./pages/admin/AdminConversations"));
const AdmAI = lazy(() => import("./pages/admin/AdminAI"));
const AdmAuditLogs = lazy(() => import("./pages/admin/AdminAuditLogs"));
const AdmAdmins = lazy(() => import("./pages/admin/AdminAdmins"));
const AdmSettings = lazy(() => import("./pages/admin/AdminSettings"));

// ── Agent Portal Layout and Page Imports ────────────────────────────────────
const AgentLayout = lazy(() => import("./components/agent/AgentLayout"));
const AgeDashboard = lazy(() => import("./pages/agent/AgentDashboard"));
const AgeStudents = lazy(() => import("./pages/agent/AgentStudents"));
const AgeApplications = lazy(() => import("./pages/agent/AgentApplications"));
const AgeDocuments = lazy(() => import("./pages/agent/AgentDocuments"));
const AgeSopLor = lazy(() => import("./pages/agent/AgentSopLor"));
const AgeUniversities = lazy(() => import("./pages/agent/AgentUniversities"));
const AgeMessages = lazy(() => import("./pages/agent/AgentMessages"));
const AgeTasks = lazy(() => import("./pages/agent/AgentTasks"));
const AgePerformance = lazy(() => import("./pages/agent/AgentPerformance"));
const AgeNotifications = lazy(() => import("./pages/agent/AgentNotifications"));
const AgeReports = lazy(() => import("./pages/agent/AgentReports"));
const AgeAgency = lazy(() => import("./pages/agent/AgentAgency"));
const AgeProfile = lazy(() => import("./pages/agent/AgentProfile"));
const AgeSettings = lazy(() => import("./pages/agent/AgentSettings"));

// ── University Representative Portal Layout and Page Imports ────────────────
const UniRepLayout = lazy(() => import("./components/university-rep/UniRepLayout"));
const UniRepDashboard = lazy(() => import("./pages/university-rep/UniRepDashboard"));
const UniRepUniversity = lazy(() => import("./pages/university-rep/UniRepUniversity"));
const UniRepPrograms = lazy(() => import("./pages/university-rep/UniRepPrograms"));
const UniRepPartnerships = lazy(() => import("./pages/university-rep/UniRepPartnerships"));
const UniRepAgencies = lazy(() => import("./pages/university-rep/UniRepAgencies"));
const UniRepApplications = lazy(() => import("./pages/university-rep/UniRepApplications"));
const UniRepDocuments = lazy(() => import("./pages/university-rep/UniRepDocuments"));
const UniRepMessages = lazy(() => import("./pages/university-rep/UniRepMessages"));
const UniRepAnnouncements = lazy(() => import("./pages/university-rep/UniRepAnnouncements"));
const UniRepScholarships = lazy(() => import("./pages/university-rep/UniRepScholarships"));
const UniRepIntakes = lazy(() => import("./pages/university-rep/UniRepIntakes"));
const UniRepAnalytics = lazy(() => import("./pages/university-rep/UniRepAnalytics"));
const UniRepNotifications = lazy(() => import("./pages/university-rep/UniRepNotifications"));
const UniRepReports = lazy(() => import("./pages/university-rep/UniRepReports"));
const UniRepProfile = lazy(() => import("./pages/university-rep/UniRepProfile"));
const UniRepSettings = lazy(() => import("./pages/university-rep/UniRepSettings"));

const SettingsPage = lazy(() => import("./pages/dashboards/SettingsPage"));

// ── Redesigned Student Portal Pages ──────────────────────────────────────────
const StudentProfilePage = lazy(() => import("./pages/student/StudentProfilePage"));
const AcademicProfilePage = lazy(() => import("./pages/student/AcademicProfilePage"));
const StudentDocumentsPage = lazy(() => import("./pages/student/StudentDocumentsPage"));
const AIRecommendationsPage = lazy(() => import("./pages/student/AIRecommendationsPage"));
const UniversityDiscoveryPage = lazy(() => import("./pages/student/UniversityDiscoveryPage"));
const UniversityComparePage = lazy(() => import("./pages/student/UniversityComparePage"));
const ScholarshipsSystemPage = lazy(() => import("./pages/student/ScholarshipsSystemPage"));
const AdmissionProbabilityPage = lazy(() => import("./pages/student/AdmissionProbabilityPage"));
const CostEstimatorPage = lazy(() => import("./pages/student/CostEstimatorPage"));
const SopGeneratorPage = lazy(() => import("./pages/student/SopGeneratorPage"));
const LorGeneratorPage = lazy(() => import("./pages/student/LorGeneratorPage"));
const DirectApplicationsPage = lazy(() => import("./pages/student/DirectApplicationsPage"));
const AgencyAssistancePage = lazy(() => import("./pages/student/AgencyAssistancePage"));
const ApplicationTrackingPage = lazy(() => import("./pages/student/ApplicationTrackingPage"));
const StudentMessagesPage = lazy(() => import("./pages/student/StudentMessagesPage"));
const NotificationsCenterPage = lazy(() => import("./pages/student/NotificationsCenterPage"));
const CreditsPremiumPage = lazy(() => import("./pages/student/CreditsPremiumPage"));
const StudentReportsPage = lazy(() => import("./pages/student/StudentReportsPage"));
const StudentChatbotPage = lazy(() => import("./pages/student/StudentChatbotPage"));

const MarketingLayout = lazy(() => import("./components/layout/MarketingLayout"));
const FeaturesPage = lazy(() => import("./pages/marketing/FeaturesPage"));
const PricingPage = lazy(() => import("./pages/marketing/PricingPage"));
const UniversitySearchPage = lazy(() => import("./pages/marketing/UniversitySearchPage"));
const UniversityDetailPage = lazy(() => import("./pages/marketing/UniversityDetailPage"));
const AIDocumentPrepPage = lazy(() => import("./pages/marketing/AIDocumentPrepPage"));
const AboutUsPage = lazy(() => import("./pages/marketing/AboutUsPage"));
const CareersPage = lazy(() => import("./pages/marketing/CareersPage"));
const BlogPage = lazy(() => import("./pages/marketing/BlogPage"));
const ContactPage = lazy(() => import("./pages/marketing/ContactPage"));

function PageLoader() {
  const { isLight } = useTheme();
  return (
    <div className={`min-h-screen flex items-center justify-center ${isLight ? "bg-[#F4F7FB]" : "bg-[#050B1F]"}`}>
      <div className="flex flex-col items-center gap-3">
        <div className={`w-9 h-9 rounded-full border-2 border-t-transparent animate-spin ${isLight ? "border-blue-600" : "border-cyan-400"}`} />
        <span className={`text-xs font-semibold tracking-wider uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
          Loading...
        </span>
      </div>
    </div>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <Toaster position="top-right" />
          <Router>
          <Suspense fallback={<PageLoader />}>
          <Routes>
        <Route path="/" element={<LandingPage />} />

        {/* Marketing/Product pages wrapped in MarketingLayout */}
        <Route element={<MarketingLayout />}>
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/university-search" element={<UniversitySearchPage />} />
          <Route path="/universities" element={<UniversitySearchPage />} />
          <Route path="/university/:id" element={<UniversityDetailPage />} />
          <Route path="/ai-document-prep" element={<AIDocumentPrepPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/careers" element={<CareersPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/activate-agency" element={<ActivateAgency />} />
        <Route path="/activate-university-rep" element={<ActivateUniversityRep />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/student/admin/login" element={<AdminLogin />} />

        {/* Dashboard Routes wrapped in ProtectedRoute (Role-protected: student only) */}
        <Route element={<ProtectedRoute allowedRoles={['student']} />}>
          <Route path="/student" element={<DashboardLayout />}>
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />

            {/* MY PROFILE */}
            <Route path="profile" element={<StudentProfilePage />} />
            <Route path="academic-profile" element={<AcademicProfilePage />} />
            <Route path="documents" element={<StudentDocumentsPage />} />

            {/* DISCOVER */}
            <Route path="recommendations" element={<AIRecommendationsPage />} />
            <Route path="universities" element={<UniversityDiscoveryPage />} />
            <Route path="universities/:id" element={<UniversityDetailPage />} />
            <Route path="university/:id" element={<UniversityDetailPage />} />
            <Route path="compare" element={<UniversityComparePage />} />
            <Route path="scholarships" element={<ScholarshipsSystemPage />} />
            <Route path="probability" element={<AdmissionProbabilityPage />} />
            <Route path="cost-estimator" element={<CostEstimatorPage />} />

            {/* AI TOOLS */}
            <Route path="sop-generator" element={<SopGeneratorPage />} />
            <Route path="lor-generator" element={<LorGeneratorPage />} />
            <Route path="sop" element={<SopGeneratorPage />} />
            <Route path="lor" element={<LorGeneratorPage />} />

            {/* APPLICATIONS */}
            <Route path="direct-applications" element={<DirectApplicationsPage />} />
            <Route path="agency-assistance" element={<AgencyAssistancePage />} />
            <Route path="applications" element={<ApplicationTrackingPage />} />

            {/* COMMUNICATION: Exactly 2 Core Features (Chatbot & Messages) */}
            <Route path="chatbot" element={<StudentChatbotPage />} />
            <Route path="admify-ai" element={<StudentChatbotPage />} />
            <Route path="ai-chat" element={<StudentChatbotPage />} />
            <Route path="live-chat" element={<StudentChatbotPage />} />
            <Route path="messages" element={<StudentMessagesPage />} />
            <Route path="notifications" element={<NotificationsCenterPage />} />

            {/* ACCOUNT & CREDITS */}
            <Route path="wallet" element={<CreditsPremiumPage />} />
            <Route path="credits" element={<CreditsPremiumPage />} />
            <Route path="subscription" element={<CreditsPremiumPage />} />
            <Route path="pricing" element={<CreditsPremiumPage />} />
            <Route path="reports" element={<StudentReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Agent Portal Nested Routes (Role-protected: active agent only) */}
        <Route element={<ProtectedRoute allowedRoles={['agent']} />}>
          <Route path="/agent" element={<AgentLayout />}>
            <Route index element={<Navigate to="/agent/dashboard" replace />} />
            <Route path="dashboard" element={<AgeDashboard />} />
            <Route path="students" element={<AgeStudents />} />
            <Route path="applications" element={<AgeApplications />} />
            <Route path="documents" element={<AgeDocuments />} />
            <Route path="sop-lor" element={<AgeSopLor />} />
            <Route path="universities" element={<AgeUniversities />} />
            <Route path="messages" element={<AgeMessages />} />
            <Route path="tasks" element={<AgeTasks />} />
            <Route path="performance" element={<AgePerformance />} />
            <Route path="notifications" element={<AgeNotifications />} />
            <Route path="reports" element={<AgeReports />} />
            <Route path="agency" element={<AgeAgency />} />
            <Route path="profile" element={<AgeProfile />} />
            <Route path="settings" element={<AgeSettings />} />
          </Route>
        </Route>

        {/* Agency Portal Nested Routes (Role-protected: active agency only) */}
        <Route element={<ProtectedRoute allowedRoles={['agency']} />}>
          <Route path="/agency" element={<AgencyLayout />}>
            <Route index element={<Navigate to="/agency/dashboard" replace />} />
            <Route path="dashboard" element={<AgyDashboard />} />
            <Route path="agents" element={<AgyAgents />} />
            <Route path="students" element={<AgyStudents />} />
            <Route path="applications" element={<AgyApplications />} />
            <Route path="service-requests" element={<AgyServiceRequests />} />
            <Route path="university-partnerships" element={<AgyUniversityPartnerships />} />
            <Route path="messages" element={<AgyMessages />} />
            <Route path="documents" element={<AgyDocuments />} />
            <Route path="performance" element={<AgyPerformance />} />
            <Route path="notifications" element={<AgyNotifications />} />
            <Route path="reports" element={<AgyReports />} />
            <Route path="service-history" element={<AgyServiceHistory />} />
            <Route path="profile" element={<AgyProfile />} />
            <Route path="settings" element={<AgySettings />} />
          </Route>
        </Route>

        {/* Uni Rep Portal Nested Routes (Role-protected: active university_rep only) */}
        <Route element={<ProtectedRoute allowedRoles={['university_rep', 'university']} />}>
          <Route path="/university-rep" element={<UniRepLayout />}>
            <Route index element={<Navigate to="/university-rep/dashboard" replace />} />
            <Route path="dashboard" element={<UniRepDashboard />} />
            <Route path="university" element={<UniRepUniversity />} />
            <Route path="programs" element={<UniRepPrograms />} />
            <Route path="partnerships" element={<UniRepPartnerships />} />
            <Route path="agencies" element={<UniRepAgencies />} />
            <Route path="applications" element={<UniRepApplications />} />
            <Route path="documents" element={<UniRepDocuments />} />
            <Route path="messages" element={<UniRepMessages />} />
            <Route path="announcements" element={<UniRepAnnouncements />} />
            <Route path="scholarships" element={<UniRepScholarships />} />
            <Route path="intakes" element={<UniRepIntakes />} />
            <Route path="analytics" element={<UniRepAnalytics />} />
            <Route path="notifications" element={<UniRepNotifications />} />
            <Route path="reports" element={<UniRepReports />} />
            <Route path="profile" element={<UniRepProfile />} />
            <Route path="settings" element={<UniRepSettings />} />
          </Route>
          {/* Legacy / Alias Route Redirect */}
          <Route path="/university" element={<Navigate to="/university-rep/dashboard" replace />} />
          <Route path="/university/*" element={<Navigate to="/university-rep/dashboard" replace />} />
        </Route>

        {/* Admin Portal Nested Routes (Role-protected: admin only) */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} redirectTo="/admin/login" />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdmDashboard />} />
            <Route path="users" element={<AdmUsers />} />
            <Route path="students" element={<AdmStudents />} />
            <Route path="agencies" element={<AdmAgencies />} />
            <Route path="agents" element={<AdmAgents />} />
            <Route path="live-agents" element={<AdmLiveAgents />} />
            <Route path="university-representatives" element={<AdmUniReps />} />
            <Route path="universities" element={<AdmUniversities />} />
            <Route path="partnerships" element={<AdmPartnerships />} />
            <Route path="applications" element={<AdmApplications />} />
            <Route path="payments" element={<AdmPayments />} />
            <Route path="wallet" element={<AdmWallet />} />
            <Route path="credits" element={<AdmWallet />} />
            <Route path="coupons" element={<AdmCoupons />} />
            <Route path="scholarships" element={<AdmScholarships />} />
            <Route path="countries" element={<AdmCountries />} />
            <Route path="reports" element={<AdmReports />} />
            <Route path="support" element={<AdmSupport />} />
            <Route path="conversations" element={<AdmConversations />} />
            <Route path="notifications" element={<AdmNotifications />} />
            <Route path="ai" element={<AdmAI />} />
            <Route path="audit-logs" element={<AdmAuditLogs />} />
            <Route path="admins" element={<AdmAdmins />} />
            <Route path="settings" element={<AdmSettings />} />
            <Route path="recommendations" element={<AdmRecommendations />} />
            <Route path="sop-lor" element={<AdmSopLor />} />
          </Route>
        </Route>

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>

        {/* Global 24/7 Chat Widget — visible on all pages */}
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
      </Router>
      </AuthProvider>
    </ThemeProvider>
    </MotionConfig>
  );
}

export default App;

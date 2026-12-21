import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AuthLayout from "../components/layout/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getRoleDashboard, isPathAllowedForRole } from "../components/auth/ProtectedRoute";
import toast from "react-hot-toast";

function Login() {
  const { user, login } = useAuth();
  const { isLight } = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [password, setPassword] = useState("");
  
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('admify_remembered_email') || "";
    } catch {
      return "";
    }
  });
  const [role, setRole] = useState(() => {
    try {
      return localStorage.getItem('admify_remembered_role') || "student";
    } catch {
      return "student";
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem('admify_remembered_email'));
    } catch {
      return false;
    }
  });
  
  const navigate = useNavigate();
  const location = useLocation();

  // If already authenticated with a valid role in this tab, redirect to appropriate role dashboard
  React.useEffect(() => {
    if (user) {
      const canonicalRole = (user.role || user.user_metadata?.role || '').toLowerCase().trim();
      if (canonicalRole) {
        navigate(getRoleDashboard(canonicalRole), { replace: true });
      }
    }
  }, [user, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const res = await login(email, password, role);

      const token = res?.data?.token || res?.token;
      const canonicalUser = res?.user || res?.data?.user;
      const canonicalRole = (canonicalUser?.role || canonicalUser?.user_metadata?.role || '').toLowerCase().trim();

      if (!token || !canonicalRole) {
        throw new Error(res?.message || "Invalid email or password.");
      }

      // Safe Remember Me: Persist remembered login email/role preference only (no active auth tokens in localStorage)
      try {
        if (rememberMe) {
          localStorage.setItem('admify_remembered_email', email.trim());
          localStorage.setItem('admify_remembered_role', role);
        } else {
          localStorage.removeItem('admify_remembered_email');
          localStorage.removeItem('admify_remembered_role');
        }
      } catch {
        // Ignore localStorage access failures (e.g. private browsing restrictions)
      }

      toast.success("Welcome back!");

      // Authoritative destination derived purely from the authenticated backend role
      const defaultDashboard = getRoleDashboard(canonicalRole);

      // Only redirect to 'from' if it is an authorized route for this authenticated role
      const requestedPath = location.state?.from?.pathname;
      if (requestedPath && isPathAllowedForRole(requestedPath, canonicalRole)) {
        navigate(requestedPath, { replace: true });
      } else {
        navigate(defaultDashboard, { replace: true });
      }
    } catch (error) {
      if (error?.status === 401 || error?.data?.status === 401) {
        toast.error("Invalid email or password.");
      } else if (error?.status === 403 || error?.data?.status === 403) {
        toast.error(error?.data?.message || error?.message || "Account access restricted.");
      } else {
        toast.error(error?.data?.message || error?.message || "An unexpected error occurred during login.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const roles = ["student", "agent", "agency", "university"];

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to continue your global journey."
    >
      <form onSubmit={handleLogin} className="space-y-5">
        {/* Role Selection */}
        <div className={`flex p-1.5 rounded-xl border mb-6 overflow-x-auto custom-scrollbar relative ${
          isLight ? "bg-slate-100 border-slate-200" : "bg-slate-800/50 border-slate-700/50"
        }`}>
          {roles.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 py-2 px-3 text-sm rounded-lg capitalize whitespace-nowrap transition-colors relative z-10 cursor-pointer ${
                isLight
                  ? role === r
                    ? "text-blue-700 font-bold"
                    : "text-slate-600 hover:text-slate-900 font-medium"
                  : role === r
                    ? "text-white font-semibold"
                    : "text-slate-400 hover:text-slate-200 font-medium"
              }`}
            >
              {role === r && (
                <motion.div
                  layoutId="active-login-role"
                  className={`absolute inset-0 rounded-lg z-0 ${
                    isLight
                      ? "bg-white border border-slate-200/90 shadow-xs"
                      : "bg-primary-600 shadow-md"
                  }`}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10">{r === "university" ? "Uni Rep" : r}</span>
            </button>
          ))}
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="relative group">
            <Mail className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors z-10 ${
              isLight ? "text-slate-500 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-primary-400"
            }`} />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className={`w-full relative z-0 border rounded-xl py-3.5 pl-12 pr-4 focus:outline-none transition-colors ${
                isLight
                  ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
                  : "bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 shadow-inner"
              }`}
            />
          </div>

          <div className="relative group">
            <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors z-10 ${
              isLight ? "text-slate-500 group-focus-within:text-blue-600" : "text-slate-500 group-focus-within:text-primary-400"
            }`} />
            <input
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className={`w-full relative z-0 border rounded-xl py-3.5 pl-12 pr-12 focus:outline-none transition-colors ${
                isLight
                  ? "bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-blue-600 focus:ring-3 focus:ring-blue-600/15"
                  : "bg-slate-800/50 border-slate-700/50 text-white placeholder:text-slate-500 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 shadow-inner"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors z-10 p-1 cursor-pointer ${
                isLight ? "text-slate-500 hover:text-blue-600" : "text-slate-500 hover:text-primary-400"
              }`}
            >
              {showPassword ? (
                <EyeOff className="w-5 h-5" />
              ) : (
                <Eye className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Options */}
        <div className="flex items-center justify-between text-sm mt-2">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember-me"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className={`w-4 h-4 rounded cursor-pointer ${
                isLight
                  ? "border-slate-300 text-blue-600 focus:ring-blue-500 bg-white"
                  : "border-slate-600 text-primary-500 focus:ring-primary-500 focus:ring-offset-slate-900 bg-slate-800/50"
              }`}
            />
            <label
              htmlFor="remember-me"
              onClick={(e) => e.stopPropagation()}
              className={`transition-colors cursor-pointer select-none ${
                isLight ? "text-slate-700 hover:text-slate-900 font-medium" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Remember me
            </label>
          </div>
          <Link
            to="/forgot-password"
            className={`transition-colors font-semibold hover:underline underline-offset-4 ${
              isLight ? "text-blue-600 hover:text-blue-700" : "text-primary-400 hover:text-primary-300"
            }`}
          >
            Forgot Password?
          </Link>
        </div>

        {/* Submit */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          disabled={isLoading}
          className={`w-full py-3.5 mt-2 text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden relative cursor-pointer ${
            isLight
              ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg"
              : "bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-500 hover:to-blue-500 shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_25px_rgba(124,58,237,0.5)] border border-primary-500/30"
          }`}
        >
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"
              />
            ) : (
              <motion.div
                key="text"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center gap-2"
              >
                Sign In <ArrowRight className="w-5 h-5" />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {/* Divider */}
        <div className="relative my-6 flex items-center py-2">
          <div className={`flex-grow border-t ${isLight ? "border-slate-200" : "border-slate-800"}`}></div>
          <span className={`flex-shrink-0 mx-4 text-sm ${isLight ? "text-slate-500 font-medium" : "text-slate-500"}`}>
            Or continue with
          </span>
          <div className={`flex-grow border-t ${isLight ? "border-slate-200" : "border-slate-800"}`}></div>
        </div>

        {/* Social Logins */}
        <div className="grid grid-cols-2 gap-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            className={`flex items-center justify-center gap-2 py-3 border rounded-xl transition-colors cursor-pointer ${
              isLight
                ? "bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900 shadow-xs"
                : "bg-slate-800/50 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:border-slate-500 hover:text-white"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 fill-current"
              aria-hidden="true"
            >
              <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
            </svg>
            <span className="text-sm font-medium">Google</span>
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            className={`flex items-center justify-center gap-2 py-3 border rounded-xl transition-colors cursor-pointer ${
              isLight
                ? "bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900 shadow-xs"
                : "bg-slate-800/50 border-slate-700/50 text-slate-400 hover:bg-slate-800 hover:border-slate-500 hover:text-white"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 fill-current"
              aria-hidden="true"
            >
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
            <span className="text-sm font-medium">LinkedIn</span>
          </motion.button>
        </div>

        {/* Footer */}
        <p className={`text-center text-sm mt-8 ${isLight ? "text-slate-600" : "text-slate-500"}`}>
          Don't have an account?{" "}
          <Link
            to="/register"
            className={`font-bold transition-colors hover:underline underline-offset-4 ${
              isLight ? "text-blue-600 hover:text-blue-700" : "text-primary-400 hover:text-primary-300"
            }`}
          >
            Create account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Login;

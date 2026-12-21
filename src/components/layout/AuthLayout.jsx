import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import ThemeToggle from "../ui/ThemeToggle";
import { useTheme } from "../../context/ThemeContext";
function AuthLayout({ children, title, subtitle }) {
  const { isLight } = useTheme();
  const particles = useMemo(() => {
    return Array.from({ length: 15 }).map((_, i) => ({
      id: i,
      size: Math.random() * 6 + 2,
      top: Math.random() * 100,
      left: Math.random() * 100,
      duration: Math.random() * 4 + 3,
      delay: Math.random() * 2,
      color:
        i % 3 === 0
          ? "bg-primary-400"
          : i % 3 === 1
            ? "bg-blue-400"
            : "bg-purple-400",
    }));
  }, []);
  return (
    <div className={`min-h-screen flex items-center justify-center p-4 md:p-6 relative overflow-hidden font-sans transition-colors duration-300 ${isLight ? "bg-[#F4F7FB]" : "bg-slate-950"}`}>
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
      {" "}
      {/* Animated Background (lightweight GPU radial gradients, zero blur filter lag) */}
      <div
        className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
        style={{
          backgroundImage: isLight
            ? "radial-gradient(50% 50% at 10% 10%, rgba(186, 230, 253, 0.5) 0%, transparent 70%), radial-gradient(45% 45% at 90% 90%, rgba(199, 210, 254, 0.45) 0%, transparent 70%)"
            : "radial-gradient(50% 50% at 10% 10%, rgba(109, 40, 217, 0.16) 0%, transparent 70%), radial-gradient(45% 45% at 90% 90%, rgba(30, 58, 138, 0.18) 0%, transparent 70%)",
        }}
      >
        <div className={`absolute inset-0 bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_80%_80%_at_50%_50%,#000_20%,transparent_100%)] pointer-events-none ${isLight ? "bg-[linear-gradient(rgba(15,23,42,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.035)_1px,transparent_1px)]" : "bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]"}`} />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md relative z-10"
      >
        {" "}
        {/* Logo */}{" "}
        <div className="flex justify-center mb-8">
          {" "}
          <Link to="/" className="flex items-center gap-3 group">
            {isLight ? (
              <motion.img
                whileHover={{ scale: 1.06 }}
                transition={{ duration: 0.2 }}
                src="/logo-mark-light.png"
                alt="Admify Logo"
                className="w-11 h-11 object-contain shrink-0"
              />
            ) : (
              <motion.div
                whileHover={{ scale: 1.08 }}
                transition={{ duration: 0.3 }}
                className="w-11 h-11 rounded-xl bg-[#070b1a] border border-cyan-500/40 p-1.5 flex items-center justify-center shadow-[0_0_20px_rgba(6,182,212,0.4)] group-hover:shadow-[0_0_30px_rgba(6,182,212,0.7)] overflow-hidden shrink-0"
              >
                <img
                  src="/logo-mark.png"
                  alt="Admify Logo"
                  className="w-full h-full object-contain"
                />
              </motion.div>
            )}
            <span className={`text-3xl font-extrabold tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>
              Admify
            </span>
          </Link>{" "}
        </div>{" "}
        {/* Card */}{" "}
        <div className={`p-8 sm:p-10 rounded-[2rem] relative overflow-hidden ${isLight ? "bg-white border border-slate-200/90 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.12)]" : "glass border border-slate-700/50 shadow-2xl shadow-primary-900/20 bg-slate-900 backdrop-blur-xl"}`}>
          {" "}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-center mb-8"
          >
            {" "}
            <h1 className={`text-2xl sm:text-3xl font-bold mb-2 ${isLight ? "text-slate-900" : "text-white"}`}>
              {title}
            </h1>{" "}
            <p className={`text-sm sm:text-base ${isLight ? "text-slate-600" : "text-slate-500"}`}>
              {subtitle}
            </p>{" "}
          </motion.div>{" "}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            {" "}
            {children}{" "}
          </motion.div>{" "}
        </div>{" "}
      </motion.div>{" "}
    </div>
  );
}
export default AuthLayout;

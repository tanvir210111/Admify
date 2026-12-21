import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll } from "framer-motion";
import ThemeToggle from "../ui/ThemeToggle";
import { useTheme } from "../../context/ThemeContext";

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { isLight } = useTheme();
  const { scrollY } = useScroll();
  useEffect(() => {
    return scrollY.onChange((latest) => {
      setScrolled(latest > 50);
    });
  }, [scrollY]);
  return (
    <motion.nav
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 px-6 flex justify-between items-center transition-[background-color,padding,box-shadow,border-color] duration-200 ease-out ${
        scrolled
          ? isLight
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm py-3"
            : "bg-slate-950/95 backdrop-blur-md border-b border-slate-800 shadow-lg shadow-black/20 py-3"
          : "bg-transparent py-5"
      }`}
    >
      <div className="container mx-auto flex justify-between items-center">
        <Link
          to="/"
          className={`text-2xl font-extrabold flex items-center gap-2.5 tracking-tight ${
            isLight
              ? "text-slate-900"
              : "bg-gradient-to-r from-primary-400 to-blue-400 bg-clip-text text-transparent"
          }`}
        >
          {isLight ? (
            <img
              src="/logo-mark-light.png"
              alt="Admify Logo"
              className="w-9 h-9 object-contain shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-[#070b1a] border border-cyan-500/35 flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.35)] overflow-hidden p-1 shrink-0">
              <img
                src="/logo-mark.png"
                alt="Admify Logo"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <span>Admify</span>
        </Link>
        <div className="hidden md:flex gap-8 items-center text-sm font-semibold">
          <Link
            to="/features"
            className={`${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"} transition-colors`}
          >
            Features
          </Link>
          <Link
            to="/university-search"
            className={`${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"} transition-colors`}
          >
            Universities
          </Link>
          <Link
            to="/pricing"
            className={`${isLight ? "text-slate-600 hover:text-slate-900" : "text-slate-300 hover:text-white"} transition-colors`}
          >
            Pricing
          </Link>
        </div>
        <div className="flex gap-3 sm:gap-4 items-center">
          <ThemeToggle />
          <Link to="/login">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`px-4 py-2 transition-colors font-semibold text-sm md:text-base cursor-pointer ${
                isLight ? "text-slate-700 hover:text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              Sign In
            </motion.button>
          </Link>
          <Link to="/register">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`px-5 py-2 rounded-xl font-bold transition-[background-color,box-shadow,transform] duration-200 ease-out text-sm md:text-base cursor-pointer ${
                isLight
                  ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                  : "bg-primary-600 text-white shadow-[0_0_15px_rgba(124,58,237,0.4)] hover:shadow-[0_0_25px_rgba(124,58,237,0.6)] border border-primary-500/50"
              }`}
            >
              Get Started
            </motion.button>
          </Link>
        </div>
      </div>
    </motion.nav>
  );
}
export default Navbar;

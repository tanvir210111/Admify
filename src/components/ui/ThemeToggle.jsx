import React from "react";
import { Sun, Moon } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function ThemeToggle({ className = "" }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      data-theme-toggle="true"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isLight}
      title={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
      aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
      className={`relative inline-flex items-center justify-between w-[62px] h-8 p-1 rounded-full border transition-colors duration-200 cursor-pointer shrink-0 select-none ${
        isLight
          ? "bg-slate-100 border-slate-300 hover:border-slate-400"
          : "bg-slate-800 border-slate-700 hover:border-slate-600"
      } ${className}`}
    >
      <span className="relative z-10 w-6 h-6 flex items-center justify-center">
        <Sun
          className={`w-3.5 h-3.5 transition-colors duration-200 ${
            isLight ? "text-amber-600" : "text-slate-500"
          }`}
        />
      </span>

      <span className="relative z-10 w-6 h-6 flex items-center justify-center">
        <Moon
          className={`w-3.5 h-3.5 transition-colors duration-200 ${
            !isLight ? "text-indigo-300" : "text-slate-400"
          }`}
        />
      </span>

      <span
        className={`absolute top-1 w-6 h-6 rounded-full shadow-sm transition-all duration-200 ${
          isLight
            ? "left-1 bg-white border border-slate-200"
            : "left-[33px] bg-slate-900 border border-indigo-400/50"
        }`}
      />
    </button>
  );
}

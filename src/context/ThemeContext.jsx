import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const ThemeContext = createContext({
  theme: "light",
  isLight: true,
  toggleTheme: () => {},
  setTheme: () => {},
});

const THEME_STORAGE_KEY = "admify_theme";

function applyHtmlThemeClass(nextTheme) {
  const root = document.documentElement;
  root.classList.remove("light-theme", "dark-theme");
  root.classList.add(nextTheme === "dark" ? "dark-theme" : "light-theme");
  root.style.colorScheme = nextTheme === "dark" ? "dark" : "light";
}

function SunriseTransitionOverlay({ mode }) {
  if (!mode) return null;
  const isSunrise = mode === "to-light";

  return (
    <motion.div
      key={mode}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden select-none"
      aria-hidden="true"
    >
      {isSunrise ? (
        <>
          {/* Warm expanding sunlight glow rising from bottom horizon */}
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: "35%" }}
            animate={{
              opacity: [0, 0.72, 0.45, 0],
              scale: [0.5, 1.35, 2.2, 2.8],
              y: ["35%", "0%", "-15%", "-25%"],
            }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 78%, rgba(255, 251, 235, 0.96) 0%, rgba(254, 240, 138, 0.68) 22%, rgba(253, 186, 116, 0.36) 46%, rgba(255, 255, 255, 0.14) 72%, transparent 90%)",
            }}
          />

          {/* Rising Sun Orb */}
          <motion.div
            initial={{ y: "48vh", scale: 0.55, opacity: 0 }}
            animate={{
              y: ["48vh", "12vh", "-26vh"],
              scale: [0.55, 1.18, 1.0],
              opacity: [0, 1, 0],
            }}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 -translate-x-1/2 bottom-1/3 flex items-center justify-center"
          >
            {/* Outer warm sun rays aura */}
            <motion.div
              animate={{ rotate: 90 }}
              transition={{ duration: 1.0, ease: "linear" }}
              className="w-56 h-56 rounded-full flex items-center justify-center"
              style={{
                background:
                  "radial-gradient(circle, rgba(254,240,138,0.65) 0%, rgba(251,191,36,0.28) 48%, transparent 74%)",
              }}
            >
              {/* Crisp sun disc */}
              <div
                className="w-24 h-24 rounded-full"
                style={{
                  background: "linear-gradient(145deg, #fffbeb 0%, #fde047 45%, #f59e0b 100%)",
                  boxShadow:
                    "0 0 60px 24px rgba(253, 224, 71, 0.78), 0 0 140px 60px rgba(251, 191, 36, 0.45)",
                }}
              />
            </motion.div>
          </motion.div>
        </>
      ) : (
        <>
          {/* Soft twilight dusk wash for Dark Mode */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.5, 0] }}
            transition={{ duration: 0.85, ease: "easeInOut" }}
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 35%, rgba(30, 41, 82, 0.55) 0%, rgba(5, 11, 31, 0.78) 75%)",
            }}
          />
          <motion.div
            initial={{ y: "36vh", scale: 0.65, opacity: 0 }}
            animate={{ y: ["36vh", "4vh", "-18vh"], scale: [0.65, 1.05, 0.9], opacity: [0, 0.95, 0] }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 -translate-x-1/2 bottom-1/3"
          >
            <div
              className="w-20 h-20 rounded-full"
              style={{
                background: "linear-gradient(145deg, #e0e7ff 0%, #818cf8 65%, #3730a3 100%)",
                boxShadow: "0 0 55px 18px rgba(129, 140, 248, 0.45)",
              }}
            />
          </motion.div>
        </>
      )}
    </motion.div>
  );
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const [transitionMode, setTransitionMode] = useState(null);
  const timersRef = useRef([]);

  useEffect(() => {
    applyHtmlThemeClass(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const switchThemeAnimated = (target) => {
    if (target === theme) return;

    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];

    const root = document.documentElement;
    root.classList.add("admify-theme-animating");
    setTransitionMode(target === "light" ? "to-light" : "to-dark");

    // Trigger theme flip gently after the sun/moon begins ascending (~140ms)
    const t1 = setTimeout(() => {
      setThemeState(target);
      applyHtmlThemeClass(target);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, target);
      } catch {}
    }, 140);

    // Clean up overlay & temporary smooth-color transition lock after animation completes
    const t2 = setTimeout(() => {
      setTransitionMode(null);
      root.classList.remove("admify-theme-animating");
    }, 1050);

    timersRef.current = [t1, t2];
  };

  const toggleTheme = () => {
    switchThemeAnimated(theme === "light" ? "dark" : "light");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isLight: theme === "light",
        toggleTheme,
        setTheme: switchThemeAnimated,
      }}
    >
      {children}
      <AnimatePresence>
        {transitionMode && <SunriseTransitionOverlay mode={transitionMode} />}
      </AnimatePresence>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

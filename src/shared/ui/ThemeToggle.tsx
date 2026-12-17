"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      window.localStorage.setItem("cicipin-theme", next ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={toggleTheme}
      aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-colors duration-150 hover:bg-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      {dark ? (
        <Sun size={18} strokeWidth={2} aria-hidden="true" />
      ) : (
        <Moon size={18} strokeWidth={2} aria-hidden="true" />
      )}
    </motion.button>
  );
}

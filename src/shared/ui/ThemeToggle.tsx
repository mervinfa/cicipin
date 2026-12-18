"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { motion } from "motion/react";

function readInitialTheme(): boolean {
  if (typeof window === "undefined") return false;
  if (document.documentElement.classList.contains("dark")) return true;
  try {
    const saved = window.localStorage.getItem("cicipin-theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const initial = readInitialTheme();
    document.documentElement.classList.toggle("dark", initial);
    setDark(initial);

    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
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

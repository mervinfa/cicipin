"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { cn } from "@/shared/lib/cn";

type CraftCardProps = {
  variant?: "default" | "highlight";
  className?: string;
  children: ReactNode;
};

export function CraftCard({
  variant = "default",
  className,
  children,
}: CraftCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "rounded-2xl border border-line p-4 shadow-[var(--shadow-craft)]",
        variant === "highlight"
          ? "bg-lemon text-ink dark:bg-card dark:text-fg dark:border-tangerine/45"
          : "bg-card text-fg",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/shared/lib/cn";

const craftButtonVariants = cva(
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line px-4 py-2 text-sm font-bold shadow-[var(--shadow-craft-sm)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-tangerine text-ink",
        secondary: "bg-card text-fg hover:bg-base",
        accent: "bg-cyan text-ink",
        pink: "bg-pink text-ink",
        mint: "bg-mint text-ink",
      },
    },
    defaultVariants: {
      variant: "primary",
    },
  },
);

type CraftButtonProps = Omit<HTMLMotionProps<"button">, "children"> &
  VariantProps<typeof craftButtonVariants> & {
    isLoading?: boolean;
    children: React.ReactNode;
  };

export function CraftButton({
  variant,
  isLoading = false,
  disabled,
  className,
  children,
  ...props
}: CraftButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || isLoading}
      className={cn(craftButtonVariants({ variant }), className)}
      {...props}
    >
      {isLoading ? "Memproses..." : children}
    </motion.button>
  );
}

"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { motion, type HTMLMotionProps } from "motion/react";
import { cn } from "@/shared/lib/cn";

const craftButtonVariants = cva(
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-ink px-4 py-2 text-sm font-bold text-ink shadow-[var(--shadow-craft)] transition-colors duration-150 active:shadow-[var(--shadow-craft-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-tangerine",
        secondary: "bg-white",
        accent: "bg-cyan",
        pink: "bg-pink",
        mint: "bg-mint",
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
      whileTap={{ scale: 0.97, x: 2, y: 2 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || isLoading}
      className={cn(craftButtonVariants({ variant }), className)}
      {...props}
    >
      {isLoading ? "Memproses..." : children}
    </motion.button>
  );
}

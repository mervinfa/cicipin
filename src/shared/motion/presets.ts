export const spring = { type: "spring", stiffness: 380, damping: 34 } as const;
export const easeOut = { duration: 0.2, ease: [0.22, 1, 0.36, 1] } as const;

export const fadeUp = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 8 },
};


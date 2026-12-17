"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { Bell, Map, MessagesSquare, Search, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";

const navItems = [
  { href: "/", label: "Peta", icon: Map },
  { href: "/cari", label: "Cari", icon: Search },
  { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
  { href: "/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

export function BottomNav() {
  const pathname = usePathname();
  const activeIconRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = activeIconRef.current;
    if (!el) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    animate(el, {
      scale: [0.82, 1.16, 1],
      duration: 280,
      ease: "outBack",
    });
  }, [pathname]);

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5 gap-1 px-2 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <li key={item.href} className="relative">
              <Link
                href={item.href}
                className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  active ? "text-ink" : "text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-line bg-cyan shadow-[var(--shadow-craft-sm)]"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  ref={active ? activeIconRef : undefined}
                  whileTap={{ scale: 0.88 }}
                  className="relative z-10 flex flex-col items-center gap-0.5"
                >
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </motion.span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

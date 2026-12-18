"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map, MessagesSquare, Radar, Search, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { useMe } from "@/features/auth";

export function BottomNav() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const showRadar = !(me?.role === "VENDOR" && me.vendor?.mobility === "STATIONARY");

  const triggerRadarFocus = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cicipin:radar-focus"));
    }
  };

  const leftItems = [
    { href: "/", label: "Peta", icon: Map },
    { href: "/cari", label: "Cari", icon: Search },
  ];

  const rightItems = [
    { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
    {
      href: me?.role === "VENDOR" ? "/vendor/pesanan" : "/pesanan",
      label: "Pesanan",
      icon: ShoppingBag,
    },
  ];

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-nav pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul
        className={`grid items-end gap-1 px-2 py-1.5 ${
          showRadar ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {leftItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <li key={item.href} className="relative">
              <Link
                href={item.href}
                className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors ${
                  active ? "text-ink" : "text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active"
                    transition={{ type: "spring", stiffness: 520, damping: 36, mass: 0.6 }}
                    className="absolute inset-0 rounded-xl border border-line bg-cyan shadow-[var(--shadow-craft-sm)]"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.92 }}
                  className="relative z-10 flex flex-col items-center gap-0.5"
                >
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </motion.span>
              </Link>
            </li>
          );
        })}

        {/* Tombol Utama Tengah: Live Radar */}
        {showRadar && (
          <li className="relative flex justify-center">
            <Link
              href="/"
              onClick={triggerRadarFocus}
              aria-label="Live Radar"
              className="flex flex-col items-center justify-center gap-0.5"
            >
              <motion.span
                whileTap={{ scale: 0.9 }}
                className="-mt-4 flex size-13 items-center justify-center rounded-full border-2 border-ink bg-tangerine text-ink shadow-[var(--shadow-craft)] transition-transform"
              >
                <Radar size={24} strokeWidth={2.25} aria-hidden="true" />
              </motion.span>
              <span className="text-[10px] font-extrabold text-fg">Radar</span>
            </Link>
          </li>
        )}

        {rightItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <li key={item.href} className="relative">
              <Link
                href={item.href}
                className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors ${
                  active ? "text-ink" : "text-fg"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-active"
                    transition={{ type: "spring", stiffness: 520, damping: 36, mass: 0.6 }}
                    className="absolute inset-0 rounded-xl border border-line bg-cyan shadow-[var(--shadow-craft-sm)]"
                    aria-hidden="true"
                  />
                )}
                <motion.span
                  whileTap={{ scale: 0.92 }}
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

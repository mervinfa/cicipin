"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Bell,
  Heart,
  Map,
  MessagesSquare,
  Radar,
  ShoppingBag,
  Store,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import { useMe } from "@/features/auth";
import { Logo } from "@/shared/ui";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";
import { ProfileDrawer } from "./ProfileDrawer";

export function SideNav() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const photoUrl = me?.vendor?.photoUrl;

  const triggerRadarFocus = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("cicipin:radar-focus"));
    }
  };

  const topItems = [
    { href: "/", label: "Peta", icon: Map },
    { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
  ];

  const bottomItems = [
    { href: "/pesanan", label: "Pesanan", icon: ShoppingBag },
    ...(me?.role !== "VENDOR"
      ? [{ href: "/favorit", label: "Favorit", icon: Heart }]
      : []),
    ...(me?.role === "VENDOR"
      ? [
          { href: "/vendor/dashboard", label: "Lapak", icon: Store },
          { href: "/vendor/menu", label: "Menu", icon: UtensilsCrossed },
          { href: "/vendor/pesanan", label: "Order", icon: ShoppingBag },
        ]
      : []),
  ];

  return (
    <aside
      aria-label="Navigasi samping"
      className="hidden w-20 shrink-0 flex-col items-center justify-between border-r border-line bg-nav py-3 md:flex"
    >
      <div className="flex w-full flex-col items-center gap-2">
        <Link
          href="/"
          aria-label="Beranda Cicipin"
          className="flex items-center justify-center rounded-xl transition-transform hover:scale-105 active:scale-95"
        >
          <Logo variant="icon" className="size-14" />
        </Link>

        <nav aria-label="Menu samping" className="w-full px-1.5">
          <ul className="flex flex-col gap-1">
            {/* Paling Atas: Live Radar */}
            <li className="my-1 flex justify-center">
              <Link
                href="/"
                onClick={triggerRadarFocus}
                aria-label="Live Radar"
                className="flex flex-col items-center gap-0.5"
              >
                <motion.span
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.92 }}
                  className={`flex size-12 items-center justify-center rounded-2xl border-2 border-ink bg-tangerine text-ink shadow-[var(--shadow-craft)] ${
                    pathname === "/" ? "ring-2 ring-cyan" : ""
                  }`}
                >
                  <Radar size={22} strokeWidth={2.25} aria-hidden="true" />
                </motion.span>
                <span className="text-[10px] font-extrabold text-fg">Radar</span>
              </Link>
            </li>

            {topItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href} className="relative">
                  <Link
                    href={item.href}
                    className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold transition-colors ${
                      active ? "text-ink" : "text-fg hover:bg-base/70"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="side-nav-active"
                        transition={{ type: "spring", stiffness: 520, damping: 36, mass: 0.6 }}
                        className="absolute inset-0 rounded-xl border border-line bg-cyan shadow-[var(--shadow-craft-sm)]"
                        aria-hidden="true"
                      />
                    )}
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      className="relative z-10 flex flex-col items-center gap-0.5"
                    >
                      <Icon size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{item.label}</span>
                    </motion.span>
                  </Link>
                </li>
              );
            })}

            {bottomItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href} className="relative">
                  <Link
                    href={item.href}
                    className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold transition-colors ${
                      active ? "text-ink" : "text-fg hover:bg-base/70"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="side-nav-active"
                        transition={{ type: "spring", stiffness: 520, damping: 36, mass: 0.6 }}
                        className="absolute inset-0 rounded-xl border border-line bg-cyan shadow-[var(--shadow-craft-sm)]"
                        aria-hidden="true"
                      />
                    )}
                    <motion.span
                      whileTap={{ scale: 0.92 }}
                      className="relative z-10 flex flex-col items-center gap-0.5"
                    >
                      <Icon size={18} strokeWidth={2} aria-hidden="true" />
                      <span>{item.label}</span>
                    </motion.span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="flex flex-col items-center gap-2">
        <Link
          href="/notifikasi"
          aria-label="Notifikasi"
          className={`inline-flex size-11 items-center justify-center rounded-full border border-line shadow-[var(--shadow-craft-sm)] transition-transform duration-150 active:scale-95 ${
            pathname === "/notifikasi"
              ? "bg-cyan text-ink"
              : "bg-card text-fg hover:bg-base"
          }`}
        >
          <Bell size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
        <ThemeToggle />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={me ? `Menu profil ${me.name}` : "Menu profil"}
          className="inline-flex size-11 items-center justify-center overflow-hidden rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform duration-150 active:scale-95"
        >
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={me.name}
              className="h-full w-full object-cover"
            />
          ) : me ? (
            <span className="flex h-full w-full items-center justify-center bg-cyan text-sm font-extrabold text-ink">
              {me.name.slice(0, 1).toUpperCase()}
            </span>
          ) : (
            <User size={18} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>

      <ProfileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        side="left"
      />
    </aside>
  );
}

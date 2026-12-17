"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Flame,
  Heart,
  Map,
  MessagesSquare,
  Search,
  ShoppingBag,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { motion } from "motion/react";
import { Logo } from "@/shared/ui/Logo";

type SideNavProps = {
  role?: "CUSTOMER" | "VENDOR";
};

const customerItems = [
  { href: "/", label: "Peta", icon: Map },
  { href: "/cari", label: "Cari", icon: Search },
  { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
  { href: "/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/favorit", label: "Favorit", icon: Heart },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

const vendorItems = [
  { href: "/vendor/dashboard", label: "Lapak", icon: Store },
  { href: "/vendor/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/vendor/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/vendor/permintaan", label: "Permintaan", icon: Flame },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

export function SideNav({ role = "CUSTOMER" }: SideNavProps) {
  const pathname = usePathname();
  const items = role === "VENDOR" ? vendorItems : customerItems;

  return (
    <aside
      aria-label="Navigasi samping"
      className="hidden w-56 shrink-0 flex-col gap-4 border-r border-line bg-nav p-4 md:flex"
    >
      <Link href="/" className="inline-flex min-h-11 items-center px-2">
        <Logo />
      </Link>
      <nav aria-label="Menu samping">
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <li key={item.href} className="relative">
                <Link
                  href={item.href}
                  className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                    active ? "text-ink" : "text-fg hover:bg-base"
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
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.97 }}
                    className="relative z-10 flex items-center gap-3"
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
    </aside>
  );
}

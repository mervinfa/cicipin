"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Heart,
  Map,
  MessagesSquare,
  Search,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useMe } from "@/features/auth";
import { ThemeToggle } from "@/shared/ui/ThemeToggle";

const customerItems = [
  { href: "/", label: "Peta", icon: Map },
  { href: "/cari", label: "Cari", icon: Search },
  { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
  { href: "/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/favorit", label: "Favorit", icon: Heart },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

export function SideNav() {
  const pathname = usePathname();
  const { data: me } = useMe();

  const items =
    me?.role === "VENDOR"
      ? [
          ...customerItems,
          { href: "/vendor/dashboard", label: "Lapak", icon: Store },
        ]
      : customerItems;

  const photoUrl = me?.vendor?.photoUrl;

  return (
    <aside
      aria-label="Navigasi samping"
      className="hidden w-20 shrink-0 flex-col items-center justify-between border-r border-line bg-nav py-3 md:flex"
    >
      <div className="flex w-full flex-col items-center gap-3">
        <Link
          href="/"
          aria-label="Beranda Cicipin"
          className="flex size-11 items-center justify-center rounded-xl border border-line bg-tangerine font-logo text-xl font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
        >
          c
        </Link>

        <nav aria-label="Menu samping" className="w-full px-1.5">
          <ul className="flex flex-col gap-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href} className="relative">
                  <Link
                    href={item.href}
                    className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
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
        <ThemeToggle />
        <Link
          href="/profil"
          aria-label={me ? `Profil ${me.name}` : "Profil"}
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
        </Link>
      </div>
    </aside>
  );
}

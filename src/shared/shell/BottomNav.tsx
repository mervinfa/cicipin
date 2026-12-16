"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Map, MessagesSquare, Search, ShoppingBag } from "lucide-react";

const navItems = [
  { href: "/", label: "Peta", icon: Map },
  { href: "/cari", label: "Cari", icon: Search },
  { href: "/komunitas", label: "Komunitas", icon: MessagesSquare },
  { href: "/pesanan", label: "Pesanan", icon: ShoppingBag },
  { href: "/notifikasi", label: "Notifikasi", icon: Bell },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5 px-2 py-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1 py-1 text-[11px] font-bold text-ink transition-colors duration-150 ${
                  active ? "border-ink bg-cyan" : "border-transparent"
                }`}
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

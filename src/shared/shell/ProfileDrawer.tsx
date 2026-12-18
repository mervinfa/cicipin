"use client";

import Link from "next/link";
import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Flame,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  ShieldAlert,
  Store,
  User,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { signOut } from "next-auth/react";
import { useMe } from "@/features/auth";

export function ProfileButton({ side = "right" }: { side?: "left" | "right" }) {
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const photoUrl = me?.vendor?.photoUrl;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={me ? `Menu profil ${me.name}` : "Menu profil"}
        className="inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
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
      <ProfileDrawer open={open} onClose={() => setOpen(false)} side={side} />
    </>
  );
}

export function ProfileDrawer({
  open,
  onClose,
  side = "left",
}: {
  open: boolean;
  onClose: () => void;
  side?: "left" | "right";
}) {
  const { data: me } = useMe();
  const photoUrl = me?.vendor?.photoUrl;
  const fromX = side === "left" ? -320 : 320;

  const content = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            aria-hidden="true"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu profil"
            initial={{ x: fromX, opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: fromX, opacity: 0.8 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            className={`relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between border-line bg-card p-5 text-fg shadow-[var(--shadow-craft)] ${
              side === "left" ? "mr-auto border-r" : "ml-auto border-l"
            }`}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-fg">Akun</span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup menu profil"
                  className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-base text-fg transition-transform active:scale-95"
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {me ? (
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-base p-3.5">
                  <div className="size-12 shrink-0 overflow-hidden rounded-full border border-line bg-cyan">
                    {photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={photoUrl}
                        alt={me.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-base font-extrabold text-ink">
                        {me.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-fg">{me.name}</p>
                    <p className="truncate text-xs text-muted">{me.email}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-base p-3.5">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-cyan text-ink">
                    <User size={20} strokeWidth={2} aria-hidden="true" />
                  </div>
                  <p className="text-sm font-bold text-fg">Belum masuk</p>
                </div>
              )}

              <nav className="flex flex-col gap-2">
                {me ? (
                  <>
                    <Link
                      href="/profil"
                      onClick={onClose}
                      className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-cyan hover:text-ink"
                    >
                      <Pencil size={16} strokeWidth={2} aria-hidden="true" />
                      Edit Profil
                    </Link>
                    {me.role === "ADMIN" ? (
                      <Link
                        href="/admin"
                        onClick={onClose}
                        className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-tangerine px-3.5 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
                      >
                        <ShieldAlert size={16} strokeWidth={2} aria-hidden="true" />
                        Panel Admin
                      </Link>
                    ) : me.role === "VENDOR" ? (
                      <>
                        <Link
                          href="/vendor/dashboard"
                          onClick={onClose}
                          className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-cyan hover:text-ink"
                        >
                          <Store size={16} strokeWidth={2} aria-hidden="true" />
                          Dashboard
                        </Link>
                        <Link
                          href="/vendor/menu"
                          onClick={onClose}
                          className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-cyan hover:text-ink"
                        >
                          <UtensilsCrossed size={16} strokeWidth={2} aria-hidden="true" />
                          Menu
                        </Link>
                        <Link
                          href="/vendor/permintaan"
                          onClick={onClose}
                          className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-pink hover:text-ink"
                        >
                          <Flame size={16} strokeWidth={2} aria-hidden="true" />
                          Heatmap Permintaan
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/?sheet=demand"
                          onClick={() => {
                            onClose();
                            window.dispatchEvent(
                              new CustomEvent("cicipin:open-map-sheet", { detail: "demand" }),
                            );
                          }}
                          className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-pink hover:text-ink"
                        >
                          <Flame size={16} strokeWidth={2} aria-hidden="true" />
                          Request Jajan
                        </Link>
                        <Link
                          href="/?sheet=crowd"
                          onClick={() => {
                            onClose();
                            window.dispatchEvent(
                              new CustomEvent("cicipin:open-map-sheet", { detail: "crowd" }),
                            );
                          }}
                          className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-sm font-bold text-fg transition-colors hover:bg-lemon hover:text-ink"
                        >
                          <MapPin size={16} strokeWidth={2} aria-hidden="true" />
                          Lapor Pedagang
                        </Link>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        void signOut({ callbackUrl: "/" });
                      }}
                      className="inline-flex min-h-11 items-center gap-3 rounded-xl border border-line bg-base px-3.5 text-left text-sm font-bold text-danger transition-colors hover:bg-danger/10"
                    >
                      <LogOut size={16} strokeWidth={2} aria-hidden="true" />
                      Keluar
                    </button>
                  </>
                ) : (
                  <Link
                    href="/login"
                    onClick={onClose}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
                  >
                    <LogIn size={16} strokeWidth={2} aria-hidden="true" />
                    Masuk
                  </Link>
                )}
              </nav>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === "undefined") return null;
  return createPortal(content, document.body);
}

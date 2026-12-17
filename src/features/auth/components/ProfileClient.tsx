"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, LogOut, Radar, Store, Upload, User } from "lucide-react";
import { motion } from "motion/react";
import { signOut } from "next-auth/react";
import {
  Badge,
  CraftButton,
  CraftCard,
  CraftInput,
  Skeleton,
  ThemeToggle,
} from "@/shared/ui";
import { useMe } from "../hooks/useMe";

export function ProfileClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me, isLoading } = useMe();

  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [addressNote, setAddressNote] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (me && !initialized) {
      setName(me.name);
      if (me.vendor) {
        setBusinessName(me.vendor.businessName);
        setDescription(me.vendor.description ?? "");
        setAddressNote(me.vendor.addressNote ?? "");
        setPhotoUrl(me.vendor.photoUrl);
      }
      setInitialized(true);
    }
  }, [me, initialized]);

  async function handleUploadPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "PROFILE");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.url) {
        setErrorMsg(json.error?.message ?? "Gagal mengunggah foto.");
        return;
      }
      setPhotoUrl(json.data.url);
      setSuccessMsg("Foto terunggah. Klik Simpan Perubahan untuk menyimpan.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const meRes = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const meJson = (await meRes.json()) as { error?: { message?: string } };
      if (!meRes.ok) {
        setErrorMsg(meJson.error?.message ?? "Gagal memperbarui profil.");
        return;
      }

      if (me?.role === "VENDOR" && me.vendor) {
        const vRes = await fetch("/api/vendors/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessName,
            description: description.trim() ? description.trim() : null,
            addressNote: addressNote.trim() ? addressNote.trim() : null,
            ...(photoUrl ? { photoUrl } : {}),
          }),
        });
        const vJson = (await vRes.json()) as { error?: { message?: string } };
        if (!vRes.ok) {
          setErrorMsg(vJson.error?.message ?? "Gagal memperbarui profil usaha.");
          return;
        }
      }

      setSuccessMsg("Profil berhasil disimpan.");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
    } catch {
      setErrorMsg("Terjadi kesalahan saat menyimpan profil.");
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-lg space-y-4 p-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (!me) {
    return (
      <motion.main
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Kembali"
            className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
          >
            <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          </button>
          <ThemeToggle />
        </div>
        <CraftCard className="space-y-4 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full border border-line bg-cyan text-ink">
            <User size={28} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-fg">Profil Pengguna</h1>
            <p className="mt-1 text-sm font-medium text-muted">
              Masuk atau daftar untuk melihat dan mengelola profil Anda.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-tangerine px-4 text-sm font-bold text-ink shadow-[var(--shadow-craft-sm)]"
            >
              Masuk
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-card px-4 text-sm font-bold text-fg shadow-[var(--shadow-craft-sm)]"
            >
              Daftar
            </Link>
          </div>
        </CraftCard>
      </motion.main>
    );
  }

  return (
    <motion.main
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2 }}
      className="mx-auto max-w-lg space-y-5 p-4 pb-10"
    >
      <header className="flex items-center justify-between border-b border-line pb-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Kembali"
          className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line bg-card px-3 text-xs font-bold text-danger shadow-[var(--shadow-craft-sm)]"
          >
            <LogOut size={16} strokeWidth={2} aria-hidden="true" />
            Keluar
          </button>
        </div>
      </header>

      <CraftCard variant="highlight" className="flex items-center gap-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-full border border-line bg-white">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt={me.vendor?.businessName ?? me.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-cyan text-2xl font-extrabold text-ink">
              {me.name.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold text-ink">{me.name}</h1>
          <p className="truncate text-xs font-medium text-ink/70">{me.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={me.role === "VENDOR" ? "tangerine" : "mint"}>
              {me.role === "VENDOR" ? "Pedagang UMKM" : "Pembeli"}
            </Badge>
            {me.vendor && (
              <Badge tone="white">
                {me.vendor.mobility === "MOBILE" ? "Keliling" : "Menetap"}
              </Badge>
            )}
          </div>
        </div>
      </CraftCard>

      {me.role === "VENDOR" && (
        <Link
          href="/vendor/dashboard"
          className="flex min-h-12 items-center justify-between rounded-2xl border border-line bg-cyan px-4 py-3 text-sm font-extrabold text-ink shadow-[var(--shadow-craft)]"
        >
          <span className="inline-flex items-center gap-2">
            <Radar size={20} strokeWidth={2} aria-hidden="true" />
            Buka Dasbor Lapak &amp; Live Radar
          </span>
          <Store size={18} strokeWidth={2} aria-hidden="true" />
        </Link>
      )}

      {errorMsg && (
        <p
          role="alert"
          className="rounded-xl border border-danger/60 bg-card px-4 py-3 text-xs font-bold text-danger"
        >
          {errorMsg}
        </p>
      )}
      {successMsg && (
        <p className="rounded-xl border border-line bg-mint px-4 py-3 text-xs font-bold text-ink">
          {successMsg}
        </p>
      )}

      <CraftCard>
        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="text-base font-extrabold text-fg">Edit Profil</h2>

          <CraftInput
            id="prof-name"
            label="Nama Lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          {me.role === "VENDOR" && me.vendor && (
            <>
              <CraftInput
                id="prof-biz"
                label="Nama Usaha"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />

              <CraftInput
                id="prof-desc"
                label="Deskripsi Usaha"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <CraftInput
                id="prof-addr"
                label="Patokan Lokasi"
                value={addressNote}
                onChange={(e) => setAddressNote(e.target.value)}
              />

              <div>
                <span className="mb-1.5 block text-sm font-bold text-fg">
                  Foto Profil / Lapak (maks 4 MB)
                </span>
                <label
                  htmlFor="prof-photo"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-base px-4 text-xs font-bold text-fg shadow-[var(--shadow-craft-sm)]"
                >
                  <Upload size={16} strokeWidth={2} aria-hidden="true" />
                  Ganti Foto
                </label>
                <input
                  id="prof-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadPhoto}
                  className="sr-only"
                />
              </div>
            </>
          )}

          <CraftButton type="submit" isLoading={busy} className="w-full">
            Simpan Perubahan
          </CraftButton>
        </form>
      </CraftCard>
    </motion.main>
  );
}

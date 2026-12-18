"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Camera, LogOut, User } from "lucide-react";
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
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [gender, setGender] = useState<"" | "LAKI_LAKI" | "PEREMPUAN">("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [initialized, setInitialized] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (me && !initialized) {
      setName(me.name);
      setEmail(me.email);
      setBirthDate(me.birthDate ?? "");
      setGender(me.gender ?? "");
      setPhotoUrl(me.photoUrl ?? me.vendor?.photoUrl ?? null);
      setInitialized(true);
    }
  }, [me, initialized]);

  async function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setPhotoUploading(true);
    try {
      const formData = new FormData();
      formData.append("purpose", "PROFILE");
      formData.append("file", file);

      const uploadRes = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const uploadJson = (await uploadRes.json()) as {
        data?: { url: string };
        error?: { message?: string };
      };
      if (!uploadRes.ok || !uploadJson.data?.url) {
        setErrorMsg(uploadJson.error?.message ?? "Gagal mengunggah foto profil.");
        return;
      }

      const nextUrl = uploadJson.data.url;
      const saveRes = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoUrl: nextUrl }),
      });
      const saveJson = (await saveRes.json()) as { error?: { message?: string } };
      if (!saveRes.ok) {
        setErrorMsg(saveJson.error?.message ?? "Gagal menyimpan foto profil.");
        return;
      }

      setPhotoUrl(nextUrl);
      setSuccessMsg("Foto profil berhasil diperbarui.");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    } catch {
      setErrorMsg("Terjadi kesalahan saat mengunggah foto profil.");
    } finally {
      setPhotoUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        name,
        email,
        birthDate: birthDate || null,
        gender: gender || null,
      };
      if (newPassword.trim()) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const meRes = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const meJson = (await meRes.json()) as { error?: { message?: string } };
      if (!meRes.ok) {
        setErrorMsg(meJson.error?.message ?? "Gagal memperbarui profil.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setSuccessMsg("Profil pribadi berhasil disimpan.");
      await queryClient.invalidateQueries({ queryKey: ["me"] });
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
        <div className="relative shrink-0">
          <div className="size-20 overflow-hidden rounded-full border border-line bg-white">
            {photoUrl ?? me.photoUrl ?? me.vendor?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={(photoUrl ?? me.photoUrl ?? me.vendor?.photoUrl) as string}
                alt={me.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-cyan text-2xl font-extrabold text-ink">
                {me.name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoChange}
            className="hidden"
            aria-label="Pilih foto profil"
          />
          <button
            type="button"
            disabled={photoUploading}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Ganti foto profil"
            title="Ganti foto profil"
            className="absolute -bottom-1 -right-1 flex size-8 items-center justify-center rounded-full border-2 border-ink bg-tangerine text-ink shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95 disabled:opacity-60"
          >
            <Camera size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold text-ink dark:text-fg">{me.name}</h1>
          <p className="truncate text-xs font-medium text-ink/70 dark:text-muted">{me.email}</p>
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
          <h2 className="text-base font-extrabold text-fg">Edit Profil Pribadi</h2>

          <CraftInput
            id="prof-name"
            label="Nama Lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <CraftInput
            id="prof-email"
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CraftInput
              id="prof-birth"
              label="Tanggal Lahir"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="prof-gender" className="text-sm font-bold text-fg">
                Jenis Kelamin
              </label>
              <select
                id="prof-gender"
                value={gender}
                onChange={(e) =>
                  setGender(e.target.value as "" | "LAKI_LAKI" | "PEREMPUAN")
                }
                className="min-h-11 rounded-xl border border-line bg-base px-3 text-sm font-medium text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <option value="">Pilih jenis kelamin</option>
                <option value="LAKI_LAKI">Laki-laki</option>
                <option value="PEREMPUAN">Perempuan</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 border-t border-line pt-4">
            <h3 className="text-sm font-extrabold text-fg">Ubah Password</h3>
            <CraftInput
              id="prof-cur-pass"
              label="Password Saat Ini"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Isi jika ingin mengubah password"
            />
            <CraftInput
              id="prof-new-pass"
              label="Password Baru"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
          </div>

          <CraftButton type="submit" isLoading={busy} className="w-full">
            Simpan Perubahan
          </CraftButton>
        </form>
      </CraftCard>
    </motion.main>
  );
}

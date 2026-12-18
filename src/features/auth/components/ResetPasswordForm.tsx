"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { strongPasswordSchema } from "../schemas";
import { CraftButton, CraftCard, CraftInput } from "@/shared/ui";

export function ResetPasswordForm({ token }: { token: string }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = strongPasswordSchema.safeParse(newPassword);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Kata sandi tidak memenuhi syarat.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = (await res.json()) as {
        error?: { message?: string };
      };
      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Gagal mereset kata sandi.");
        return;
      }
      setDone(true);
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setIsLoading(false);
    }
  }

  if (done) {
    return (
      <CraftCard className="mt-6 space-y-4 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-line bg-mint text-ink">
          <Check size={22} strokeWidth={2.5} aria-hidden="true" />
        </div>
        <p className="text-base font-extrabold text-fg">Kata sandi berhasil diubah</p>
        <Link
          href="/login"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
        >
          Masuk Sekarang
        </Link>
      </CraftCard>
    );
  }

  return (
    <CraftCard className="mt-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <CraftInput
          id="reset-password"
          label="Kata Sandi Baru"
          type="password"
          autoComplete="new-password"
          placeholder="Min. 8 karakter, huruf, angka & simbol"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />

        <CraftInput
          id="reset-password-confirm"
          label="Ulangi Kata Sandi Baru"
          type="password"
          autoComplete="new-password"
          placeholder="Ulangi kata sandi baru"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger"
          >
            {errorMsg}
          </p>
        )}

        <CraftButton type="submit" isLoading={isLoading} className="w-full">
          Simpan Kata Sandi Baru
        </CraftButton>
      </form>
    </CraftCard>
  );
}

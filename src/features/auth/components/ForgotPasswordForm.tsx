"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CraftButton, CraftCard, CraftInput } from "@/shared/ui";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = (await res.json()) as {
        data?: { resetUrl: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.resetUrl) {
        setErrorMsg(json.error?.message ?? "Gagal memproses permintaan reset.");
        return;
      }
      router.push(json.data.resetUrl);
    } catch {
      setErrorMsg("Gagal terhubung ke server.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <CraftCard className="mt-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <CraftInput
          id="forgot-email"
          label="Email Terdaftar"
          type="email"
          autoComplete="email"
          placeholder="nama@cicipin.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
          Lanjut Reset Kata Sandi
        </CraftButton>

        <p className="text-center text-sm font-medium text-muted">
          Ingat kata sandi?{" "}
          <Link href="/login" className="font-bold text-fg underline">
            Kembali ke Masuk
          </Link>
        </p>
      </form>
    </CraftCard>
  );
}

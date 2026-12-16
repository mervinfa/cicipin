"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { CraftButton, CraftCard, CraftInput } from "@/shared/ui";
import { loginSchema } from "../schemas";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Data masuk tidak valid.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });

      if (!res || res.error) {
        setErrorMsg("Email atau kata sandi salah.");
        return;
      }

      const meRes = await fetch("/api/me");
      if (meRes.ok) {
        const meJson = (await meRes.json()) as {
          data?: { role?: "CUSTOMER" | "VENDOR" };
        };
        if (meJson.data?.role === "VENDOR") {
          router.push("/vendor/dashboard");
          router.refresh();
          return;
        }
      }

      router.push("/");
      router.refresh();
    } catch {
      setErrorMsg("Gagal masuk. Periksa koneksi Anda.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <CraftCard className="mt-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <CraftInput
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="nama@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <CraftInput
          id="login-password"
          label="Kata Sandi"
          type="password"
          autoComplete="current-password"
          placeholder="Minimal 8 karakter"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border-2 border-danger bg-white px-3 py-2 text-xs font-bold text-danger"
          >
            {errorMsg}
          </p>
        )}

        <CraftButton type="submit" isLoading={isLoading} className="w-full">
          Masuk
        </CraftButton>

        <p className="text-center text-sm font-medium text-muted">
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-ink underline">
            Daftar di sini
          </Link>
        </p>
      </form>
    </CraftCard>
  );
}

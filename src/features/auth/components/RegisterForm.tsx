"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LocateFixed } from "lucide-react";
import { signIn } from "next-auth/react";
import type { FoodCategory, MobilityType } from "@/shared/contracts";
import { CraftButton, CraftCard, CraftInput } from "@/shared/ui";
import { registerSchema } from "../schemas";

const CATEGORY_OPTIONS: { value: FoodCategory; label: string }[] = [
  { value: "JAJANAN_RINGAN", label: "Jajanan Ringan" },
  { value: "MAKANAN_BERAT", label: "Makanan Berat" },
  { value: "MINUMAN", label: "Minuman" },
  { value: "KUE_ROTI", label: "Kue & Roti" },
  { value: "LAINNYA", label: "Lainnya" },
];

export function RegisterForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<"CUSTOMER" | "VENDOR">("CUSTOMER");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [businessName, setBusinessName] = useState("");
  const [category, setCategory] = useState<FoodCategory>("JAJANAN_RINGAN");
  const [mobility, setMobility] = useState<MobilityType>("STATIONARY");
  const [description, setDescription] = useState("");
  const [addressNote, setAddressNote] = useState("");
  const [baseLat, setBaseLat] = useState("");
  const [baseLng, setBaseLng] = useState("");
  const [foodOnlyAgreed, setFoodOnlyAgreed] = useState(false);

  const [locLoading, setLocLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function handleGetLocation() {
    if (!navigator.geolocation) {
      setErrorMsg("Perangkat tidak mendukung geolocation.");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBaseLat(String(pos.coords.latitude));
        setBaseLng(String(pos.coords.longitude));
        setLocLoading(false);
      },
      () => {
        setErrorMsg("Izin lokasi ditolak. Isi koordinat secara manual.");
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (role === "VENDOR" && !foodOnlyAgreed) {
      setErrorMsg("Anda harus menyetujui bahwa usaha hanya menjual makanan atau minuman.");
      return;
    }

    const payload =
      role === "CUSTOMER"
        ? { name, email, password, role }
        : {
            name,
            email,
            password,
            role,
            vendor: {
              businessName,
              category,
              mobility,
              ...(description.trim() ? { description: description.trim() } : {}),
              ...(addressNote.trim() ? { addressNote: addressNote.trim() } : {}),
              ...(mobility === "STATIONARY" && baseLat && baseLng
                ? {
                    baseLocation: {
                      lat: Number(baseLat),
                      lng: Number(baseLng),
                    },
                  }
                : {}),
            },
          };

    const parsed = registerSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = (await res.json()) as {
        error?: { message?: string };
      };

      if (!res.ok) {
        setErrorMsg(json.error?.message ?? "Pendaftaran gagal.");
        return;
      }

      const signInRes = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        redirect: false,
      });

      if (signInRes && !signInRes.error) {
        queryClient.clear();
        window.location.assign(role === "VENDOR" ? "/vendor/dashboard" : "/");
        return;
      }

      void router;
      window.location.assign("/login");
    } catch {
      setErrorMsg("Gagal mendaftar. Periksa koneksi Anda.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <CraftCard className="mt-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRole("CUSTOMER")}
            className={`min-h-11 rounded-xl border border-line px-3 text-sm font-bold transition-colors duration-150 ${
              role === "CUSTOMER" ? "bg-cyan text-ink" : "bg-card text-fg"
            }`}
          >
            Pembeli
          </button>
          <button
            type="button"
            onClick={() => setRole("VENDOR")}
            className={`min-h-11 rounded-xl border border-line px-3 text-sm font-bold transition-colors duration-150 ${
              role === "VENDOR" ? "bg-cyan text-ink" : "bg-card text-fg"
            }`}
          >
            Pedagang UMKM
          </button>
        </div>

        <CraftInput
          id="reg-name"
          label="Nama Lengkap"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Sari Rahmawati"
          required
        />

        <CraftInput
          id="reg-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="sari@email.com"
          required
        />

        <CraftInput
          id="reg-password"
          label="Kata Sandi"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 8 karakter"
          required
        />

        {role === "VENDOR" && (
          <div className="space-y-4 rounded-2xl border border-line bg-lemon p-4 text-ink">
            <h2 className="text-sm font-extrabold text-ink">Data Usaha Kuliner</h2>

            <CraftInput
              id="reg-biz"
              label="Nama Usaha"
              labelClassName="text-ink"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Cilok Bu Sari"
              required
            />

            <div className="flex flex-col gap-1">
              <label htmlFor="reg-cat" className="text-sm font-bold text-ink">
                Kategori Makanan / Minuman
              </label>
              <select
                id="reg-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as FoodCategory)}
                className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1 block text-sm font-bold text-ink">Tipe Berjualan</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMobility("STATIONARY")}
                  className={`min-h-11 rounded-xl border border-line px-3 text-xs font-bold text-ink ${
                    mobility === "STATIONARY" ? "bg-cyan" : "bg-white"
                  }`}
                >
                  Menetap (Warung)
                </button>
                <button
                  type="button"
                  onClick={() => setMobility("MOBILE")}
                  className={`min-h-11 rounded-xl border border-line px-3 text-xs font-bold text-ink ${
                    mobility === "MOBILE" ? "bg-cyan" : "bg-white"
                  }`}
                >
                  Keliling (Gerobak)
                </button>
              </div>
            </div>

            {mobility === "STATIONARY" && (
              <div className="space-y-2 rounded-xl border border-line bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">Lokasi Tetap</span>
                  <CraftButton
                    type="button"
                    variant="accent"
                    onClick={handleGetLocation}
                    isLoading={locLoading}
                    className="px-3 text-xs"
                  >
                    <LocateFixed size={16} strokeWidth={2} className="mr-1" aria-hidden="true" />
                    Ambil GPS
                  </CraftButton>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <CraftInput
                    type="number"
                    step="any"
                    placeholder="Latitude"
                    value={baseLat}
                    onChange={(e) => setBaseLat(e.target.value)}
                    required
                  />
                  <CraftInput
                    type="number"
                    step="any"
                    placeholder="Longitude"
                    value={baseLng}
                    onChange={(e) => setBaseLng(e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            <CraftInput
              id="reg-desc"
              label="Deskripsi Singkat (Opsional)"
              labelClassName="text-ink"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cilok bumbu kacang hangat"
            />

            <CraftInput
              id="reg-addr"
              label="Patokan Lokasi (Opsional)"
              labelClassName="text-ink"
              value={addressNote}
              onChange={(e) => setAddressNote(e.target.value)}
              placeholder="Depan gerbang kampus"
            />

            <label className="flex min-h-11 cursor-pointer items-start gap-2 text-xs font-semibold text-ink">
              <input
                type="checkbox"
                checked={foodOnlyAgreed}
                onChange={(e) => setFoodOnlyAgreed(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-ink"
              />
              <span>Saya menyatakan usaha ini hanya menjual makanan atau minuman.</span>
            </label>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger"
          >
            {errorMsg}
          </p>
        )}

        <CraftButton type="submit" isLoading={isLoading} className="w-full">
          Daftar Sekarang
        </CraftButton>

        <p className="text-center text-sm font-medium text-muted">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-bold text-fg underline">
            Masuk di sini
          </Link>
        </p>
      </form>
    </CraftCard>
  );
}

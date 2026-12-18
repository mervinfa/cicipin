"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import type { StockStatus } from "@/shared/contracts";
import { CraftButton, CraftCard, CraftInput } from "@/shared/ui";
import { loadMidtransSnap } from "../lib/load-snap";

type MenuItemOption = {
  id: string;
  name: string;
  price: number;
  stockStatus: StockStatus;
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PreOrderSection({
  vendorId,
  isOpen,
  mobility,
  menuItems,
}: {
  vendorId: string;
  isOpen: boolean;
  mobility: "MOBILE" | "STATIONARY";
  menuItems: MenuItemOption[];
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [payMethod, setPayMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableItems = menuItems.filter((m) => m.stockStatus !== "HABIS");
  const selectedLines = availableItems
    .map((m) => ({ item: m, quantity: quantities[m.id] ?? 0 }))
    .filter((l) => l.quantity > 0);

  const totalAmount = selectedLines.reduce(
    (sum, l) => sum + l.item.price * l.quantity,
    0,
  );

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/preorders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          items: selectedLines.map((l) => ({
            menuItemId: l.item.id,
            quantity: l.quantity,
          })),
          ...(note.trim() ? { note: note.trim() } : {}),
        }),
      });
      const json = (await res.json()) as {
        data?: { id: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.id) {
        throw new Error(json.error?.message ?? "Gagal mengirim pesanan.");
      }

      if (payMethod === "ONLINE") {
        const payRes = await fetch(`/api/preorders/${json.data.id}/pay`, {
          method: "POST",
        });
        const payJson = (await payRes.json()) as {
          data?: {
            snapToken: string;
            redirectUrl: string | null;
            clientKey: string;
            isProduction: boolean;
          };
          error?: { message?: string };
        };
        if (payRes.ok && payJson.data) {
          const snap = await loadMidtransSnap(
            payJson.data.clientKey,
            payJson.data.isProduction,
          );
          if (snap) {
            await new Promise<void>((resolve) => {
              snap.pay(payJson.data!.snapToken, {
                onSuccess: () => {
                  void fetch(`/api/preorders/${json.data!.id}/pay/confirm`, {
                    method: "POST",
                  }).finally(resolve);
                },
                onPending: () => {
                  void fetch(`/api/preorders/${json.data!.id}/pay/confirm`, {
                    method: "POST",
                  }).finally(resolve);
                },
                onError: () => resolve(),
                onClose: () => resolve(),
              });
            });
          } else if (payJson.data.redirectUrl) {
            window.open(payJson.data.redirectUrl, "_blank", "noopener,noreferrer");
          }
        }
      }
    },
    onSuccess: () => {
      router.push("/pesanan");
      router.refresh();
    },
    onError: (err: Error) => {
      setErrorMsg(err.message);
    },
  });

  if (availableItems.length === 0) return null;

  const disabledVendor = mobility === "MOBILE" && !isOpen;

  function adjustQty(id: string, delta: number) {
    setErrorMsg(null);
    setQuantities((prev) => {
      const current = prev[id] ?? 0;
      const next = Math.min(10, Math.max(0, current + delta));
      return { ...prev, [id]: next };
    });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (selectedLines.length === 0) {
      setErrorMsg("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }
    mutation.mutate();
  }

  return (
    <CraftCard variant="highlight" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <ShoppingBag size={18} strokeWidth={2} aria-hidden="true" />
          Titip Pesan (Pre-Order)
        </h2>
        <span className="text-xs font-bold text-ink">
          {payMethod === "ONLINE" ? "Bayar Online" : "Bayar di tempat"}
        </span>
      </div>

      {disabledVendor ? (
        <p className="text-xs font-semibold text-ink">
          Pedagang keliling sedang tidak menyalakan Live Radar.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <ul className="space-y-2">
            {availableItems.map((item) => {
              const qty = quantities[item.id] ?? 0;
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-white px-3 py-2 text-ink"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold">{item.name}</p>
                    <p className="text-xs font-semibold text-muted">
                      {formatRupiah(item.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.name}`}
                      onClick={() => adjustQty(item.id, -1)}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-base text-ink"
                    >
                      <Minus size={14} strokeWidth={2} />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${item.name}`}
                      onClick={() => adjustQty(item.id, 1)}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-line bg-cyan text-ink"
                    >
                      <Plus size={14} strokeWidth={2} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {selectedLines.length > 0 && (
            <>
              <CraftInput
                id="po-note"
                label="Catatan (Opsional)"
                placeholder="Misal: Sambal dipisah, ambil jam 5 sore"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={200}
              />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod("ONLINE")}
                  className={`min-h-11 rounded-xl border border-line px-3 text-xs font-extrabold transition-colors ${
                    payMethod === "ONLINE"
                      ? "bg-tangerine text-ink shadow-[var(--shadow-craft-sm)]"
                      : "bg-white text-ink"
                  }`}
                >
                  Bayar Online (Midtrans)
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("COD")}
                  className={`min-h-11 rounded-xl border border-line px-3 text-xs font-extrabold transition-colors ${
                    payMethod === "COD"
                      ? "bg-cyan text-ink shadow-[var(--shadow-craft-sm)]"
                      : "bg-white text-ink"
                  }`}
                >
                  Bayar di Tempat
                </button>
              </div>

              {payMethod === "ONLINE" && (
                <p className="rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-semibold text-ink">
                  Dana ditahan aman dan baru dicairkan ke penjual setelah pesanan diambil.
                </p>
              )}

              <div className="flex items-center justify-between text-sm font-extrabold text-ink">
                <span>Total Estimasi</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
            </>
          )}

          {errorMsg && (
            <p className="rounded-lg border border-danger/60 bg-white px-3 py-2 text-xs font-bold text-danger">
              {errorMsg}
            </p>
          )}

          <CraftButton
            type="submit"
            disabled={selectedLines.length === 0 || mutation.isPending}
            isLoading={mutation.isPending}
            className="w-full"
          >
            {payMethod === "ONLINE" ? "Pesan & Bayar Sekarang" : "Kirim Titip Pesan"}
          </CraftButton>
        </form>
      )}
    </CraftCard>
  );
}

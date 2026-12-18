"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, CreditCard, MessageCircle, RefreshCw, ShoppingBag, Star, X } from "lucide-react";
import { ChatSheet } from "@/features/chat/components/ChatSheet";
import { ReviewForm } from "@/features/reviews";
import { ProfileButton } from "@/shared/shell";
import { Badge, CraftButton, CraftCard, Logo, Skeleton } from "@/shared/ui";
import { loadMidtransSnap } from "../lib/load-snap";

type PreOrderItemDto = {
  id: string;
  nameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
};

type PreOrderDto = {
  id: string;
  status:
    | "PENDING"
    | "ACCEPTED"
    | "DECLINED"
    | "READY"
    | "COMPLETED"
    | "CANCELLED"
    | "EXPIRED";
  note: string | null;
  vendorNote: string | null;
  totalAmount: number;
  paymentStatus: string;
  escrowStatus: string;
  expiresAt: string;
  createdAt: string;
  vendor: { id: string; businessName: string };
  customer: { id: string; name: string };
  items: PreOrderItemDto[];
  review?: {
    id: string;
    rating: number;
    content: string;
    imageUrl: string | null;
  } | null;
};

const STATUS_BADGE: Record<
  PreOrderDto["status"],
  { label: string; tone: "lemon" | "cyan" | "mint" | "pink" | "white" }
> = {
  PENDING: { label: "Menunggu", tone: "lemon" },
  ACCEPTED: { label: "Diterima", tone: "cyan" },
  READY: { label: "Siap Diambil", tone: "mint" },
  COMPLETED: { label: "Selesai", tone: "mint" },
  DECLINED: { label: "Ditolak", tone: "pink" },
  CANCELLED: { label: "Dibatalkan", tone: "white" },
  EXPIRED: { label: "Kedaluwarsa", tone: "white" },
};

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function OrdersClient({ mode }: { mode: "CUSTOMER" | "VENDOR" }) {
  const queryClient = useQueryClient();
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([]);
  const [chatTarget, setChatTarget] = useState<{
    vendorId: string;
    vendorName: string;
    customerId?: string;
  } | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);

  async function handlePayMidtrans(orderId: string) {
    setPayError(null);
    setPayingOrderId(orderId);
    try {
      const res = await fetch(`/api/preorders/${orderId}/pay`, { method: "POST" });
      const json = (await res.json()) as {
        data?: {
          snapToken: string;
          redirectUrl: string | null;
          clientKey: string;
          isProduction: boolean;
        };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        setPayError(json.error?.message ?? "Gagal memulai pembayaran Midtrans.");
        return;
      }

      const snap = await loadMidtransSnap(
        json.data.clientKey,
        json.data.isProduction,
      );
      if (snap) {
        const syncConfirm = (clientStatus?: "success" | "pending") => {
          void fetch(`/api/preorders/${orderId}/pay/confirm`, {
            method: "POST",
            ...(clientStatus
              ? {
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ clientStatus }),
                }
              : {}),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((resJson: { data?: { paymentStatus?: string; escrowStatus?: string } } | null) => {
              const nextPay = resJson?.data?.paymentStatus;
              const nextEscrow = resJson?.data?.escrowStatus;
              if (nextPay) {
                queryClient.setQueryData<PreOrderDto[]>(["preorders", mode], (prev) =>
                  prev?.map((o) =>
                    o.id === orderId
                      ? {
                          ...o,
                          paymentStatus: nextPay,
                          escrowStatus: nextEscrow ?? o.escrowStatus,
                        }
                      : o,
                  ),
                );
              }
            })
            .finally(() => {
              setPayingOrderId(null);
              void queryClient.invalidateQueries({ queryKey: ["preorders"] });
            });
        };

        snap.pay(json.data.snapToken, {
          onSuccess: () => {
            queryClient.setQueryData<PreOrderDto[]>(["preorders", mode], (prev) =>
              prev?.map((o) =>
                o.id === orderId
                  ? {
                      ...o,
                      paymentStatus: "PAID",
                      escrowStatus: o.status === "COMPLETED" ? "RELEASED" : "HELD",
                    }
                  : o,
              ),
            );
            syncConfirm("success");
          },
          onPending: () => {
            syncConfirm("pending");
          },
          onError: () => {
            setPayingOrderId(null);
            setPayError("Pembayaran gagal diproses Midtrans.");
          },
          onClose: () => {
            syncConfirm();
          },
        });
        return;
      }

      if (json.data.redirectUrl) {
        window.open(json.data.redirectUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setPayError("Gagal terhubung ke pembayaran Midtrans.");
    } finally {
      setPayingOrderId(null);
    }
  }

  const query = useQuery({
    queryKey: ["preorders", mode],
    queryFn: async () => {
      const res = await fetch("/api/preorders");
      if (res.status === 401) {
        throw new Error("UNAUTHENTICATED");
      }
      const json = (await res.json()) as {
        data?: { items: PreOrderDto[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message ?? "Gagal memuat pesanan.");
      }
      return json.data.items;
    },
    refetchInterval: 10_000,
    retry: false,
  });

  const statusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: "ACCEPTED" | "DECLINED" | "READY" | "COMPLETED" | "CANCELLED";
    }) => {
      const res = await fetch(`/api/preorders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal mengubah status pesanan.");
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.setQueryData<PreOrderDto[]>(["preorders", mode], (prev) =>
        prev
          ? prev.map((order) =>
              order.id === variables.id
                ? { ...order, status: variables.status }
                : order,
            )
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ["preorders"] });
    },
  });

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 p-4 pb-24">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </main>
    );
  }

  if (
    query.isError &&
    query.error instanceof Error &&
    query.error.message === "UNAUTHENTICATED"
  ) {
    return (
      <main className="mx-auto max-w-md p-4 pb-24">
        <CraftCard className="space-y-4 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-line bg-cyan text-ink">
            <ShoppingBag size={24} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-extrabold text-fg">
            {mode === "VENDOR" ? "Pesanan Masuk" : "Pesanan Saya"}
          </h1>
          <p className="text-xs font-medium text-muted">
            Silakan masuk terlebih dahulu untuk melihat dan mengelola pesanan.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
          >
            Masuk
          </Link>
        </CraftCard>
      </main>
    );
  }

  const orders = query.data ?? [];

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-24">
      <header className="grid grid-cols-3 items-center border-b border-line pb-3">
        <h1 className="justify-self-start whitespace-nowrap text-base font-extrabold text-fg">
          {mode === "VENDOR" ? "Pesanan Masuk" : "Pesanan Saya"}
        </h1>
        <Link
          href="/"
          aria-label="Kembali ke Peta"
          className="justify-self-center transition-transform active:scale-95"
        >
          <Logo variant="icon" className="size-11" />
        </Link>
        <div className="justify-self-end">
          <ProfileButton />
        </div>
      </header>

      {query.isError && (
        <CraftCard className="flex items-center justify-between">
          <span className="text-xs font-bold text-danger">
            {query.error instanceof Error
              ? query.error.message
              : "Gagal memuat pesanan."}
          </span>
          <CraftButton variant="secondary" onClick={() => query.refetch()}>
            <RefreshCw size={16} strokeWidth={2} className="mr-1.5" />
            Coba Lagi
          </CraftButton>
        </CraftCard>
      )}

      {statusMutation.isError && (
        <p className="rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger">
          {statusMutation.error instanceof Error
            ? statusMutation.error.message
            : "Gagal memperbarui status."}
        </p>
      )}

      {payError && (
        <p className="rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger">
          {payError}
        </p>
      )}

      {orders.length === 0 ? (
        <CraftCard className="space-y-3 text-center">
          <ShoppingBag
            size={28}
            strokeWidth={2}
            className="mx-auto text-muted"
            aria-hidden="true"
          />
          <p className="text-sm font-extrabold text-fg">Belum ada pesanan</p>
          {mode === "CUSTOMER" && (
            <Link
              href="/cari"
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-tangerine px-4 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
            >
              Cari Jajanan
            </Link>
          )}
        </CraftCard>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const badge = STATUS_BADGE[order.status];
            return (
              <CraftCard key={order.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-fg">
                      {mode === "VENDOR"
                        ? order.customer.name
                        : order.vendor.businessName}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                      <Clock size={12} strokeWidth={2} aria-hidden="true" />
                      {new Date(order.createdAt).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={order.paymentStatus === "PAID" ? "mint" : "white"}>
                      {order.paymentStatus === "PAID"
                        ? mode === "VENDOR"
                          ? "Sudah Terbayar"
                          : "Pembayaran Berhasil"
                        : "Menunggu Pembayaran"}
                    </Badge>
                    {order.escrowStatus === "HELD" && (
                      <Badge tone="lemon">Dana Ditahan</Badge>
                    )}
                    {order.escrowStatus === "RELEASED" && (
                      <Badge tone="mint">Dana Dicairkan</Badge>
                    )}
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                </div>

                <ul className="space-y-1 rounded-xl border border-line bg-base p-3 text-xs">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 font-medium text-fg"
                    >
                      <span>
                        {item.quantity}x {item.nameSnapshot}
                      </span>
                      <span className="font-bold">
                        {formatRupiah(item.priceSnapshot * item.quantity)}
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between border-t border-line pt-1.5 text-sm font-extrabold text-fg">
                    <span>Total</span>
                    <span>{formatRupiah(order.totalAmount)}</span>
                  </li>
                </ul>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setChatTarget({
                        vendorId: order.vendor.id,
                        vendorName:
                          mode === "VENDOR" ? order.customer.name : order.vendor.businessName,
                        ...(mode === "VENDOR" ? { customerId: order.customer.id } : {}),
                      })
                    }
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-cyan px-3 text-xs font-extrabold text-ink"
                  >
                    <MessageCircle size={14} strokeWidth={2} aria-hidden="true" />
                    Chat
                  </button>
                  {mode === "CUSTOMER" &&
                    order.paymentStatus !== "PAID" &&
                    ["PENDING", "ACCEPTED", "READY"].includes(order.status) && (
                      <button
                        type="button"
                        disabled={payingOrderId === order.id}
                        onClick={() => void handlePayMidtrans(order.id)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line bg-tangerine px-3 text-xs font-extrabold text-ink disabled:opacity-60"
                      >
                        <CreditCard size={14} strokeWidth={2} aria-hidden="true" />
                        {payingOrderId === order.id
                          ? "Memproses..."
                          : "Bayar Online (Midtrans)"}
                      </button>
                    )}
                </div>

                {mode === "CUSTOMER" && order.paymentStatus === "PAID" && (
                  <div className="flex items-center gap-2 rounded-xl border border-line bg-mint px-3 py-2 text-xs font-extrabold text-ink">
                    <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                    <span>
                      {order.escrowStatus === "RELEASED"
                        ? "Pembayaran berhasil. Dana telah dicairkan ke penjual."
                        : "Pembayaran berhasil. Dana ditahan aman hingga pesanan diambil."}
                    </span>
                  </div>
                )}

                {order.note && (
                  <p className="text-xs font-medium text-muted">
                    Catatan pembeli: {order.note}
                  </p>
                )}

                {mode === "CUSTOMER" && order.status === "ACCEPTED" && (
                  <p className="rounded-xl border border-line bg-cyan/30 px-3 py-2 text-xs font-bold text-fg">
                    Mohon tunggu, pesanan sedang dibuat.
                  </p>
                )}

                {mode === "CUSTOMER" &&
                  (order.status === "READY" ||
                    (order.status === "ACCEPTED" && order.paymentStatus === "PAID")) && (
                    <CraftButton
                      type="button"
                      variant="mint"
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: order.id, status: "COMPLETED" })
                      }
                      className="w-full"
                    >
                      <Check size={16} strokeWidth={2} className="mr-1.5" />
                      Sudah Diambil &amp; Selesai
                    </CraftButton>
                  )}

                {mode === "CUSTOMER" && order.status === "PENDING" && (
                  <CraftButton
                    type="button"
                    variant="secondary"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({ id: order.id, status: "CANCELLED" })
                    }
                    className="w-full text-danger"
                  >
                    <X size={16} strokeWidth={2} className="mr-1.5" />
                    Batalkan Pesanan
                  </CraftButton>
                )}

                {mode === "VENDOR" && order.status === "PENDING" && (
                  <div className="grid grid-cols-2 gap-2">
                    <CraftButton
                      type="button"
                      variant="mint"
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: order.id, status: "ACCEPTED" })
                      }
                    >
                      <Check size={16} strokeWidth={2} className="mr-1" />
                      Terima
                    </CraftButton>
                    <CraftButton
                      type="button"
                      variant="secondary"
                      disabled={statusMutation.isPending}
                      onClick={() =>
                        statusMutation.mutate({ id: order.id, status: "DECLINED" })
                      }
                      className="text-danger"
                    >
                      <X size={16} strokeWidth={2} className="mr-1" />
                      Tolak
                    </CraftButton>
                  </div>
                )}

                {mode === "VENDOR" && order.status === "ACCEPTED" && (
                  <CraftButton
                    type="button"
                    variant="accent"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({ id: order.id, status: "READY" })
                    }
                    className="w-full"
                  >
                    Tandai Siap Diambil
                  </CraftButton>
                )}

                {mode === "VENDOR" && order.status === "READY" && (
                  <CraftButton
                    type="button"
                    variant="mint"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({ id: order.id, status: "COMPLETED" })
                    }
                    className="w-full"
                  >
                    Tandai Selesai
                  </CraftButton>
                )}

                {mode === "CUSTOMER" && order.status === "COMPLETED" && (
                  <div className="space-y-2 border-t border-line pt-2">
                    {reviewingOrderId === order.id ? (
                      <div className="space-y-2">
                        <ReviewForm
                          preOrderId={order.id}
                          vendorId={order.vendor.id}
                          initialReview={order.review ?? null}
                          onSuccess={() => {
                            setReviewedOrderIds((prev) =>
                              prev.includes(order.id) ? prev : [...prev, order.id],
                            );
                            setReviewingOrderId(null);
                          }}
                        />
                        <CraftButton
                          type="button"
                          variant="secondary"
                          onClick={() => setReviewingOrderId(null)}
                          className="w-full"
                        >
                          Tutup Form Ulasan
                        </CraftButton>
                      </div>
                    ) : order.review || reviewedOrderIds.includes(order.id) ? (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone="mint">Ulasan terverifikasi terkirim</Badge>
                        {order.review && (
                          <CraftButton
                            type="button"
                            variant="secondary"
                            onClick={() => setReviewingOrderId(order.id)}
                          >
                            Edit Ulasan
                          </CraftButton>
                        )}
                      </div>
                    ) : (
                      <CraftButton
                        type="button"
                        variant="accent"
                        onClick={() => setReviewingOrderId(order.id)}
                        className="w-full"
                      >
                        <Star size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
                        Tulis Ulasan Terverifikasi
                      </CraftButton>
                    )}
                  </div>
                )}
              </CraftCard>
            );
          })}
        </div>
      )}
      <ChatSheet
        open={chatTarget !== null}
        onClose={() => setChatTarget(null)}
        vendorId={chatTarget?.vendorId ?? ""}
        vendorName={chatTarget?.vendorName ?? ""}
        customerId={chatTarget?.customerId}
      />
    </main>
  );
}

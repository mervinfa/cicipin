"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Ban,
  CheckCircle2,
  LogOut,
  Map,
  Menu,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Badge, CraftButton, CraftCard, Logo, Skeleton, ThemeToggle } from "@/shared/ui";

type AdminUserDto = {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "VENDOR" | "ADMIN";
  isSuspended: boolean;
  suspendedReason: string | null;
  createdAt: string;
  vendor: {
    id: string;
    businessName: string;
    mobility: "MOBILE" | "STATIONARY";
    isOpen: boolean;
  } | null;
  _count: {
    threads: number;
    preOrders: number;
    crowdPins: number;
    reviews: number;
  };
};

type AdminLogDto = {
  id: string;
  targetId: string;
  type: "THREAD" | "CROWD_PIN" | "PREORDER" | "REVIEW";
  actorId: string;
  actorName: string;
  actorEmail: string;
  summary: string;
  createdAt: string;
};

type TabKey = "logs" | "users" | "moderation";

export function AdminClient() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("logs");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userFilter, setUserFilter] = useState("");
  const [reasonDraft, setReasonDraft] = useState<Record<string, string>>({});

  const query = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const res = await fetch("/api/admin/overview");
      if (res.status === 401 || res.status === 403) {
        throw new Error("FORBIDDEN");
      }
      const json = (await res.json()) as {
        data?: { users: AdminUserDto[]; logs: AdminLogDto[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message ?? "Gagal memuat panel admin.");
      }
      return json.data;
    },
    retry: false,
  });

  const suspendMutation = useMutation({
    mutationFn: async ({
      userId,
      isSuspended,
      suspendedReason,
    }: {
      userId: string;
      isSuspended: boolean;
      suspendedReason?: string;
    }) => {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isSuspended, suspendedReason }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal memperbarui status pengguna.");
      }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  const deleteContentMutation = useMutation({
    mutationFn: async ({ type, id }: { type: "THREAD" | "CROWD_PIN"; id: string }) => {
      const res = await fetch(`/api/admin/content/${type}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus konten.");
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
  });

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-5xl space-y-4 p-6">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (query.isError) {
    const isForbidden = query.error instanceof Error && query.error.message === "FORBIDDEN";
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-md items-center justify-center p-6">
        <CraftCard className="w-full space-y-4 text-center">
          <ShieldAlert size={32} strokeWidth={2} className="mx-auto text-danger" />
          <h1 className="text-lg font-extrabold text-fg">
            {isForbidden ? "Akses Khusus Admin" : "Gagal Memuat Panel Admin"}
          </h1>
          <p className="text-xs text-muted">
            {isForbidden
              ? "Masuk menggunakan akun Admin untuk mengakses halaman ini."
              : query.error instanceof Error
                ? query.error.message
                : "Terjadi kesalahan."}
          </p>
          <div className="flex justify-center gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-tangerine px-4 text-xs font-extrabold text-ink"
            >
              Masuk Admin
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-line bg-card px-4 text-xs font-bold text-fg"
            >
              Kembali ke Peta
            </Link>
          </div>
        </CraftCard>
      </main>
    );
  }

  const users = query.data?.users ?? [];
  const logs = query.data?.logs ?? [];
  const filteredUsers = users.filter((u) => {
    const q = userFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.vendor?.businessName.toLowerCase().includes(q) ?? false)
    );
  });
  const moderatableLogs = logs.filter((l) => l.type === "THREAD" || l.type === "CROWD_PIN");

  const navItems: { key: TabKey; label: string; icon: typeof Activity }[] = [
    { key: "logs", label: "Log Aktivitas", icon: Activity },
    { key: "users", label: "Kelola Pengguna", icon: Users },
    { key: "moderation", label: "Moderasi Konten", icon: ShieldAlert },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Logo variant="icon" className="size-10" />
            <div>
              <p className="text-sm font-extrabold text-fg">Cicipin</p>
              <Badge tone="tangerine">Admin</Badge>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup sidebar"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-line md:hidden"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        <nav aria-label="Menu Admin" className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setTab(item.key);
                  setMobileMenuOpen(false);
                }}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-left text-sm font-bold transition-colors ${
                  active
                    ? "border-line bg-cyan text-ink shadow-[var(--shadow-craft-sm)]"
                    : "border-transparent text-fg hover:bg-base"
                }`}
              >
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-line pt-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-muted">Tema</span>
          <ThemeToggle />
        </div>
        <Link
          href="/"
          className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-base px-3 text-xs font-bold text-fg"
        >
          <Map size={16} strokeWidth={2} aria-hidden="true" />
          Lihat Peta
        </Link>
        <button
          type="button"
          onClick={() => void signOut({ callbackUrl: "/login" })}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-base px-3 text-xs font-bold text-danger"
        >
          <LogOut size={16} strokeWidth={2} aria-hidden="true" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-base">
      <aside className="hidden w-64 shrink-0 border-r border-line bg-nav md:block">
        {sidebarContent}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-ink/40"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 border-r border-line bg-nav">
            {sidebarContent}
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1 p-4 md:p-6">
        <header className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu admin"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-line bg-card text-fg md:hidden"
            >
              <Menu size={18} strokeWidth={2} />
            </button>
            <h1 className="text-xl font-extrabold text-fg">
              {navItems.find((n) => n.key === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Badge tone="cyan">{users.length} Pengguna</Badge>
            <Badge tone="lemon">{logs.length} Log</Badge>
            <CraftButton
              type="button"
              variant="secondary"
              onClick={() => void query.refetch()}
              aria-label="Muat ulang data"
            >
              <RefreshCw size={15} strokeWidth={2} />
            </CraftButton>
          </div>
        </header>

        {tab === "logs" && (
          <div className="space-y-2.5">
            {logs.length === 0 ? (
              <CraftCard className="p-6 text-center text-sm text-muted">
                Belum ada log aktivitas pengguna.
              </CraftCard>
            ) : (
              logs.map((log) => (
                <CraftCard key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          log.type === "THREAD"
                            ? "cyan"
                            : log.type === "CROWD_PIN"
                              ? "lemon"
                              : log.type === "PREORDER"
                                ? "tangerine"
                                : "mint"
                        }
                      >
                        {log.type}
                      </Badge>
                      <span className="text-xs font-extrabold text-fg">{log.actorName}</span>
                      <span className="text-[11px] text-muted">({log.actorEmail})</span>
                    </div>
                    <p className="text-sm text-fg">{log.summary}</p>
                  </div>
                  <span className="text-[11px] text-muted">
                    {new Date(log.createdAt).toLocaleString("id-ID")}
                  </span>
                </CraftCard>
              ))
            )}
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-4">
            <input
              type="search"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              placeholder="Cari nama, email, atau nama toko..."
              className="min-h-11 w-full rounded-xl border border-line bg-card px-3.5 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            />
            <div className="space-y-3">
              {filteredUsers.map((u) => (
                <CraftCard key={u.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-fg">{u.name}</p>
                        <Badge tone={u.role === "ADMIN" ? "pink" : u.role === "VENDOR" ? "tangerine" : "cyan"}>
                          {u.role}
                        </Badge>
                        {u.isSuspended ? (
                          <Badge tone="white" className="border-danger text-danger">
                            Diblokir
                          </Badge>
                        ) : (
                          <Badge tone="mint">Aktif</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted">{u.email}</p>
                      {u.vendor && (
                        <p className="mt-1 text-xs font-semibold text-fg">
                          Toko: {u.vendor.businessName} ({u.vendor.mobility === "MOBILE" ? "Keliling" : "Menetap"})
                        </p>
                      )}
                      {u.isSuspended && u.suspendedReason && (
                        <p className="mt-1 text-xs font-bold text-danger">
                          Alasan: {u.suspendedReason}
                        </p>
                      )}
                    </div>

                    <div className="text-right text-[11px] text-muted">
                      <p>Komunitas: {u._count.threads} | Lapor: {u._count.crowdPins}</p>
                      <p>Order: {u._count.preOrders} | Ulasan: {u._count.reviews}</p>
                    </div>
                  </div>

                  {u.role !== "ADMIN" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
                      {!u.isSuspended ? (
                        <>
                          <input
                            type="text"
                            value={reasonDraft[u.id] ?? ""}
                            onChange={(e) =>
                              setReasonDraft((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            placeholder="Alasan pelanggaran (opsional)..."
                            className="min-h-10 flex-1 rounded-xl border border-line bg-base px-3 text-xs text-fg"
                          />
                          <CraftButton
                            type="button"
                            variant="secondary"
                            disabled={suspendMutation.isPending}
                            onClick={() =>
                              suspendMutation.mutate({
                                userId: u.id,
                                isSuspended: true,
                                suspendedReason: reasonDraft[u.id],
                              })
                            }
                            className="text-danger"
                          >
                            <Ban size={14} strokeWidth={2} className="mr-1.5" />
                            Blokir Pelanggar
                          </CraftButton>
                        </>
                      ) : (
                        <CraftButton
                          type="button"
                          variant="mint"
                          disabled={suspendMutation.isPending}
                          onClick={() =>
                            suspendMutation.mutate({ userId: u.id, isSuspended: false })
                          }
                        >
                          <CheckCircle2 size={14} strokeWidth={2} className="mr-1.5" />
                          Aktifkan Kembali
                        </CraftButton>
                      )}
                    </div>
                  )}
                </CraftCard>
              ))}
            </div>
          </div>
        )}

        {tab === "moderation" && (
          <div className="space-y-3">
            {moderatableLogs.length === 0 ? (
              <CraftCard className="p-6 text-center text-sm text-muted">
                Tidak ada postingan komunitas atau laporan warga.
              </CraftCard>
            ) : (
              moderatableLogs.map((item) => (
                <CraftCard key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={item.type === "THREAD" ? "cyan" : "lemon"}>
                        {item.type === "THREAD" ? "Komunitas" : "Lapor Pedagang"}
                      </Badge>
                      <span className="text-xs font-extrabold text-fg">{item.actorName}</span>
                    </div>
                    <p className="text-sm text-fg">{item.summary}</p>
                  </div>
                  <CraftButton
                    type="button"
                    variant="secondary"
                    disabled={deleteContentMutation.isPending}
                    onClick={() =>
                      deleteContentMutation.mutate({
                        type: item.type as "THREAD" | "CROWD_PIN",
                        id: item.targetId,
                      })
                    }
                    className="text-danger"
                  >
                    <Trash2 size={14} strokeWidth={2} className="mr-1.5" />
                    Hapus Konten
                  </CraftButton>
                </CraftCard>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}

"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, RefreshCw, Trash2, Upload, UtensilsCrossed } from "lucide-react";
import {
  CraftButton,
  CraftCard,
  CraftInput,
  Skeleton,
  StockLabel,
} from "@/shared/ui";
import { ProfileButton } from "@/shared/shell";
import type { StockStatus } from "@/shared/contracts";
import { createMenuItemSchema } from "../schemas";

type MenuItemDto = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  tags: string[];
  stockStatus: StockStatus;
};

const STOCK_OPTIONS: { value: StockStatus; label: string }[] = [
  { value: "TERSEDIA", label: "Tersedia" },
  { value: "MENIPIS", label: "Menipis" },
  { value: "HABIS", label: "Habis" },
];

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

async function fetchMenuItems(): Promise<MenuItemDto[]> {
  const res = await fetch("/api/menu-items");
  const json = (await res.json()) as { data?: MenuItemDto[]; error?: { message?: string } };
  if (!res.ok || !json.data) {
    throw new Error(json.error?.message ?? "Gagal memuat daftar menu.");
  }
  return json.data;
}

export function MenuManager() {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [stockStatus, setStockStatus] = useState<StockStatus>("TERSEDIA");
  const [formError, setFormError] = useState<string | null>(null);

  const { data: items, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["vendor-menu-items"],
    queryFn: fetchMenuItems,
  });

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setPrice("");
    setDescription("");
    setTagsInput("");
    setImageUrl(null);
    setStockStatus("TERSEDIA");
    setFormError(null);
    setIsFormOpen(false);
  };

  async function handleUploadMenuPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "MENU");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.url) {
        setFormError(json.error?.message ?? "Gagal mengunggah foto menu.");
        return;
      }
      setImageUrl(json.data.url);
    } catch {
      setFormError("Gagal mengunggah foto menu.");
    } finally {
      setUploadingPhoto(false);
    }
  }

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      id: string | null;
      body: ReturnType<typeof createMenuItemSchema.parse>;
    }) => {
      const url = payload.id ? `/api/menu-items/${payload.id}` : "/api/menu-items";
      const method = payload.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload.body),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal menyimpan menu.");
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["vendor-menu-items"] });
      resetForm();
    },
    onError: (err: Error) => {
      setFormError(err.message);
    },
  });

  const stockMutation = useMutation({
    mutationFn: async ({ id, nextStock }: { id: string; nextStock: StockStatus }) => {
      const res = await fetch(`/api/menu-items/${id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockStatus: nextStock }),
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: { message?: string } };
        throw new Error(json.error?.message ?? "Gagal mengubah status stok.");
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["vendor-menu-items"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/menu-items/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: { message?: string } };
        throw new Error(json.error?.message ?? "Gagal menghapus menu.");
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["vendor-menu-items"] });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = Number.parseInt(price, 10);
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const parsed = createMenuItemSchema.safeParse({
      name,
      price: Number.isNaN(parsedPrice) ? -1 : parsedPrice,
      description: description.trim() ? description.trim() : null,
      imageUrl,
      tags,
      stockStatus,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Periksa kembali isian menu.");
      return;
    }

    saveMutation.mutate({ id: editingId, body: parsed.data });
  };

  const startEdit = (item: MenuItemDto) => {
    setEditingId(item.id);
    setName(item.name);
    setPrice(String(item.price));
    setDescription(item.description ?? "");
    setTagsInput(item.tags.join(", "));
    setImageUrl(item.imageUrl);
    setStockStatus(item.stockStatus);
    setFormError(null);
    setIsFormOpen(true);
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-5 pb-24">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-fg">Kelola Menu</h1>
        </div>
        <div className="flex items-center gap-2">
          {!isFormOpen && (
            <CraftButton
              type="button"
              variant="primary"
              onClick={() => {
                resetForm();
                setIsFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              Tambah Menu
            </CraftButton>
          )}
          <ProfileButton />
        </div>
      </div>

      {isFormOpen && (
        <CraftCard className="p-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <h2 className="text-base font-bold text-fg">
              {editingId ? "Ubah Menu" : "Tambah Menu Baru"}
            </h2>
            <CraftInput
              label="Nama Menu"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Cilok Bumbu Kacang"
              required
            />
            <CraftInput
              label="Harga (Rp)"
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="8000"
              required
            />
            <CraftInput
              label="Deskripsi (opsional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Porsi isi 10 tusuk dengan sambal kacang"
            />
            <CraftInput
              label="Tag Pencarian (pisahkan dengan koma)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="cilok, pedas, jajanan"
            />

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-fg">
                Foto Menu (opsional, maks 4 MB)
              </span>
              <div className="flex items-center gap-3">
                <label
                  htmlFor="menu-photo-upload"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-3 text-xs font-bold text-ink shadow-[var(--shadow-craft-sm)]"
                >
                  <Upload className="h-4 w-4" strokeWidth={2} />
                  {uploadingPhoto ? "Mengunggah..." : "Unggah Foto"}
                </label>
                <input
                  id="menu-photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadMenuPhoto}
                  className="sr-only"
                />
                {imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="Preview menu"
                    className="size-12 rounded-xl border border-line object-cover"
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-fg">Status Stok</span>
              <div className="grid grid-cols-3 gap-2">
                {STOCK_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStockStatus(opt.value)}
                    className={`min-h-[44px] rounded-lg border-2 border-ink px-2 py-2 text-xs font-bold transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                      stockStatus === opt.value
                        ? "bg-cyan text-ink shadow-craft-sm"
                        : "bg-white text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {formError && (
              <p className="text-sm font-semibold text-danger" role="alert">
                {formError}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <CraftButton type="submit" variant="primary" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Menyimpan..." : "Simpan Menu"}
              </CraftButton>
              <CraftButton type="button" variant="secondary" onClick={resetForm}>
                Batal
              </CraftButton>
            </div>
          </form>
        </CraftCard>
      )}

      {isLoading && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      )}

      {isError && (
        <CraftCard className="flex flex-col items-start gap-3 p-4">
          <p className="text-sm font-semibold text-danger">
            {error instanceof Error ? error.message : "Gagal memuat menu."}
          </p>
          <CraftButton type="button" variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" strokeWidth={2} />
            Coba Lagi
          </CraftButton>
        </CraftCard>
      )}

      {!isLoading && !isError && items && items.length === 0 && (
        <CraftCard className="flex flex-col items-center gap-2 p-6 text-center">
          <UtensilsCrossed className="h-8 w-8 text-muted" strokeWidth={2} />
          <p className="text-base font-bold text-fg">Belum ada menu</p>
          <p className="text-sm text-muted">
            Tambahkan menu pertama Anda agar pembeli bisa menemukan dagangan Anda.
          </p>
        </CraftCard>
      )}

      {!isLoading && !isError && items && items.length > 0 && (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <CraftCard key={item.id} className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="size-16 shrink-0 rounded-xl border border-line object-cover"
                    />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-fg">{item.name}</h3>
                    <p className="text-sm font-bold text-fg">{formatRupiah(item.price)}</p>
                    {item.description && (
                      <p className="mt-1 text-xs text-muted">{item.description}</p>
                    )}
                  </div>
                </div>
                <StockLabel tone={item.stockStatus} />
              </div>

              {item.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-line bg-base px-2 py-0.5 text-xs font-medium text-fg"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div className="flex items-center gap-1.5">
                  {STOCK_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={stockMutation.isPending}
                      onClick={() =>
                        stockMutation.mutate({ id: item.id, nextStock: opt.value })
                      }
                      className={`min-h-[44px] rounded-lg border-2 border-ink px-2.5 py-1 text-xs font-bold transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                        item.stockStatus === opt.value
                          ? "bg-cyan text-ink shadow-craft-sm"
                          : "bg-white text-ink"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <CraftButton
                    type="button"
                    variant="secondary"
                    onClick={() => startEdit(item)}
                    aria-label={`Ubah ${item.name}`}
                  >
                    <Pencil className="h-4 w-4" strokeWidth={2} />
                  </CraftButton>
                  <CraftButton
                    type="button"
                    variant="secondary"
                    className="text-danger"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(item.id)}
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2} />
                  </CraftButton>
                </div>
              </div>
            </CraftCard>
          ))}
        </div>
      )}
    </div>
  );
}

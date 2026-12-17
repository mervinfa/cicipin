import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { CraftCard, Logo } from "@/shared/ui";

export default function OrdersPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4 pb-24">
      <header className="flex items-center justify-between border-b-2 border-ink pb-3">
        <div className="flex items-center gap-3">
          <Logo />
          <h1 className="text-lg font-extrabold text-ink">Pesanan Saya</h1>
        </div>
      </header>

      <CraftCard variant="highlight" className="space-y-4 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border-2 border-ink bg-tangerine">
          <ShoppingBag size={24} strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-ink">
            Pre-Order Ringan Sedang Disiapkan
          </h2>
          <p className="text-xs font-medium text-ink">
            Daftar titip pesan dan status pesanan aktif akan muncul di halaman ini.
          </p>
        </div>
        <div className="flex justify-center gap-2">
          <Link
            href="/cari"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-ink bg-tangerine px-4 text-xs font-extrabold text-ink shadow-[var(--shadow-craft)]"
          >
            Cari Jajanan
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-ink bg-white px-4 text-xs font-extrabold text-ink shadow-[var(--shadow-craft)]"
          >
            Lihat Peta
          </Link>
        </div>
      </CraftCard>
    </main>
  );
}

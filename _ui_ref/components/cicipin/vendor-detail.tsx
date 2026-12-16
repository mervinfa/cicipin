'use client'

import Image from 'next/image'
import { useState } from 'react'
import { ArrowLeft, Heart, Navigation, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatRupiah, kindLabel, priceToNumber, type Vendor } from '@/lib/vendors'
import { MenuRow } from './menu-row'
import { OrderBar } from './order-bar'
import { ReviewList } from './review-list'
import { StatusBadge } from './status-badge'

const kindTagClass = {
  mobile: 'bg-tangerine',
  stationary: 'bg-surface',
  community: 'bg-bubblegum border-dashed',
} as const

export function VendorDetail({ vendor, onBack }: { vendor: Vendor; onBack: () => void }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [isFavorite, setIsFavorite] = useState(false)
  const [sentSummary, setSentSummary] = useState<string | null>(null)

  const total = vendor.menu.reduce((sum, item) => sum + priceToNumber(item.price) * (quantities[item.name] ?? 0), 0)
  const itemCount = Object.values(quantities).reduce((sum, qty) => sum + qty, 0)

  function changeQuantity(name: string, next: number) {
    setSentSummary(null)
    setQuantities((prev) => ({ ...prev, [name]: next }))
  }

  function submitOrder() {
    setSentSummary(`${itemCount} item (${formatRupiah(total)}) dititipkan ke ${vendor.name}.`)
    setQuantities({})
  }

  return (
    <div className="flex flex-col gap-5 px-3 pb-28 pt-3">
      <button
        type="button"
        onClick={onBack}
        className="press inline-flex min-h-10 w-fit items-center gap-1.5 rounded-full border-2 border-ink bg-surface px-3 text-sm font-bold text-ink shadow-hard"
      >
        <ArrowLeft size={16} strokeWidth={2.5} aria-hidden="true" />
        Kembali
      </button>

      <section
        aria-labelledby="vendor-name"
        className="flex flex-col gap-4 rounded-2xl border-2 border-ink bg-surface p-3 shadow-hard"
      >
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border-2 border-ink bg-canvas">
          <Image
            src={vendor.photo || '/placeholder.svg'}
            alt={`Foto gerobak ${vendor.name}`}
            fill
            sizes="351px"
            className="object-cover"
            priority
          />
          <StatusBadge tone={vendor.isOpen ? 'buka' : 'tutup'} className="absolute left-2 top-2 shadow-hard-sm" />
        </div>

        <div className="flex flex-col gap-2 px-1">
          <span
            className={cn(
              'w-fit rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold text-ink',
              kindTagClass[vendor.kind],
            )}
          >
            {kindLabel[vendor.kind]}
          </span>
          <h1 id="vendor-name" className="text-pretty font-display text-2xl font-bold leading-tight text-ink">
            {vendor.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <Star size={16} strokeWidth={2} className="fill-tangerine text-ink" aria-hidden="true" />
            {vendor.rating.toLocaleString('id-ID')}
            <span className="font-medium text-ink/70">({vendor.reviewCount} ulasan terverifikasi)</span>
          </p>
          <p className="text-sm leading-relaxed text-ink/70">{vendor.note}</p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setIsFavorite((v) => !v)}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}
            className="press flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-bubblegum text-ink shadow-hard"
          >
            <Heart size={20} strokeWidth={2.5} className={isFavorite ? 'fill-ink' : undefined} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="press flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-electric text-sm font-extrabold text-ink shadow-hard"
          >
            <Navigation size={18} strokeWidth={2.5} aria-hidden="true" />
            Arahkan ke Peta
          </button>
        </div>
      </section>

      <section aria-labelledby="menu-heading" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between px-1">
          <h2 id="menu-heading" className="font-display text-xl font-bold text-ink">
            Menu Hari Ini
          </h2>
          <span className="text-xs font-semibold text-ink/70">Stok diperbarui pedagang</span>
        </div>
        <ul className="flex flex-col overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-hard">
          {vendor.menu.map((item) => (
            <MenuRow
              key={item.name}
              item={item}
              quantity={quantities[item.name] ?? 0}
              disabled={!vendor.isOpen}
              onChange={(next) => changeQuantity(item.name, next)}
            />
          ))}
        </ul>
      </section>

      <ReviewList vendor={vendor} />

      <OrderBar
        total={total}
        itemCount={itemCount}
        isOpen={vendor.isOpen}
        sentSummary={sentSummary}
        onSubmit={submitOrder}
      />
    </div>
  )
}

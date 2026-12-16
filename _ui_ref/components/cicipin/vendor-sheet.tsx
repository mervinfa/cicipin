import { ChevronRight, MapPin, MessageSquareText, Radar, Timer } from 'lucide-react'
import type { Vendor } from '@/lib/vendors'
import { StatusBadge } from './status-badge'

export function VendorSheet({ vendor, onOpenDetail }: { vendor: Vendor; onOpenDetail: () => void }) {
  const canPreOrder = vendor.isOpen && vendor.menu.some((item) => item.stock !== 'habis')

  return (
    <section
      aria-label={`Ringkasan ${vendor.name}`}
      className="relative z-20 -mt-3 mx-3 flex flex-col gap-4 rounded-2xl border-2 border-ink bg-surface p-4 shadow-hard"
    >
      <span className="mx-auto h-1.5 w-12 rounded-full bg-ink" aria-hidden="true" />

      <button
        type="button"
        onClick={onOpenDetail}
        className="-m-2 flex items-start justify-between gap-3 rounded-xl p-2 text-left hover:bg-canvas focus-visible:outline-2 focus-visible:outline-ink"
      >
        <div className="flex flex-col gap-1">
          <h2 className="text-pretty text-lg font-extrabold leading-snug text-ink">{vendor.name}</h2>
          <p className="text-sm leading-relaxed text-ink/70">{vendor.note}</p>
          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-ink underline decoration-2 underline-offset-2">
            Lihat detail & ulasan
            <ChevronRight size={14} strokeWidth={2.5} aria-hidden="true" />
          </span>
        </div>
        <StatusBadge tone={vendor.isOpen ? 'buka' : 'tutup'} />
      </button>

      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-surface px-2.5 py-1 text-xs font-bold text-ink">
          <MapPin size={16} strokeWidth={2} aria-hidden="true" />
          {vendor.distance}
        </span>
        {vendor.radarRemaining ? (
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-electric px-2.5 py-1 text-xs font-bold text-ink">
            <Timer size={16} strokeWidth={2} aria-hidden="true" />
            {vendor.radarRemaining}
          </span>
        ) : null}
        {vendor.kind === 'mobile' ? (
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-tangerine px-2.5 py-1 text-xs font-bold text-ink">
            <Radar size={16} strokeWidth={2} aria-hidden="true" />
            Keliling
          </span>
        ) : null}
        {vendor.kind === 'community' ? (
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-dashed border-ink bg-bubblegum px-2.5 py-1 text-xs font-bold text-ink">
            Laporan Warga
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink/70">Menu hari ini</h3>
        <ul className="flex flex-col divide-y-2 divide-ink/10 rounded-xl border-2 border-ink">
          {vendor.menu.map((item) => (
            <li key={item.name} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <div className="flex flex-col">
                <span
                  className={
                    item.stock === 'habis' ? 'text-sm font-semibold text-ink/50 line-through' : 'text-sm font-semibold text-ink'
                  }
                >
                  {item.name}
                </span>
                <span className="text-xs font-medium text-ink/70">{item.price}</span>
              </div>
              <StatusBadge tone={item.stock} />
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        disabled={!canPreOrder}
        onClick={onOpenDetail}
        className="press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border-2 border-ink bg-tangerine text-base font-extrabold text-ink shadow-hard disabled:pointer-events-none disabled:bg-surface disabled:text-ink/50"
      >
        <MessageSquareText size={20} strokeWidth={2} aria-hidden="true" />
        {canPreOrder ? 'Titip Pesan (Pre-Order)' : 'Belum Bisa Pre-Order'}
      </button>
    </section>
  )
}

import { Bike, Plus, Store, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Vendor } from '@/lib/vendors'

type Props = {
  vendors: Vendor[]
  selectedId: string
  onSelect: (id: string) => void
  onRequest?: () => void
  children?: React.ReactNode
}

const horizontalRoads = [96, 236, 392]
const verticalRoads = [104, 268]

export function StreetGrid() {
  return (
    <svg
      viewBox="0 0 375 540"
      preserveAspectRatio="none"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <rect width="375" height="540" fill="var(--canvas)" />
      {Array.from({ length: 16 }).map((_, i) => (
        <line key={`v${i}`} x1={i * 25} y1="0" x2={i * 25} y2="540" stroke="var(--ink)" strokeOpacity="0.06" />
      ))}
      {Array.from({ length: 22 }).map((_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 25} x2="375" y2={i * 25} stroke="var(--ink)" strokeOpacity="0.06" />
      ))}

      <rect x="124" y="256" width="124" height="116" rx="10" fill="var(--mint)" stroke="var(--ink)" strokeWidth="2" />
      <text x="186" y="364" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">
        Taman Kota
      </text>

      {horizontalRoads.map((y) => (
        <g key={`hr${y}`}>
          <line x1="0" y1={y} x2="375" y2={y} stroke="var(--ink)" strokeWidth="22" />
          <line x1="0" y1={y} x2="375" y2={y} stroke="var(--surface)" strokeWidth="18" />
          <line x1="0" y1={y} x2="375" y2={y} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="8 8" strokeOpacity="0.35" />
        </g>
      ))}
      {verticalRoads.map((x) => (
        <g key={`vr${x}`}>
          <line x1={x} y1="0" x2={x} y2="540" stroke="var(--ink)" strokeWidth="22" />
          <line x1={x} y1="0" x2={x} y2="540" stroke="var(--surface)" strokeWidth="18" />
          <line x1={x} y1="0" x2={x} y2="540" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="8 8" strokeOpacity="0.35" />
        </g>
      ))}
      {horizontalRoads.flatMap((y) =>
        verticalRoads.map((x) => <rect key={`x${x}-${y}`} x={x - 9} y={y - 9} width="18" height="18" fill="var(--surface)" />),
      )}

      <text x="330" y="226" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)" fillOpacity="0.55">
        Jl. Melati
      </text>
      <text x="40" y="382" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)" fillOpacity="0.55">
        Jl. Kenanga
      </text>
    </svg>
  )
}

function PinIcon({ vendor }: { vendor: Vendor }) {
  if (vendor.kind === 'mobile') {
    return (
      <span className="relative flex size-11 items-center justify-center">
        <span className="absolute inset-0 rounded-full border-2 border-ink bg-electric/60 animate-radar" aria-hidden="true" />
        <span className="absolute -inset-2 rounded-full border-2 border-ink/40 bg-electric/30" aria-hidden="true" />
        <span className="relative flex size-11 items-center justify-center rounded-full border-2 border-ink bg-tangerine text-ink shadow-hard">
          <Bike size={20} strokeWidth={2} aria-hidden="true" />
        </span>
      </span>
    )
  }
  if (vendor.kind === 'community') {
    return (
      <span className="flex size-10 items-center justify-center rounded-full border-2 border-dashed border-ink bg-surface text-ink">
        <Users size={20} strokeWidth={2} aria-hidden="true" />
      </span>
    )
  }
  return (
    <span
      className={cn(
        'flex size-10 items-center justify-center rounded-full border-2 shadow-hard',
        vendor.isOpen ? 'border-ink bg-mint text-ink' : 'border-danger bg-surface text-danger',
      )}
    >
      <Store size={20} strokeWidth={2} aria-hidden="true" />
    </span>
  )
}

export function VendorMap({ vendors, selectedId, onSelect, onRequest, children }: Props) {
  return (
    <section aria-label="Peta pedagang di sekitarmu" className="relative h-[540px] overflow-hidden border-b-2 border-ink">
      <StreetGrid />

      <div
        className="absolute flex size-32 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-ink bg-bubblegum/45"
        style={{ top: '60%', left: '78%' }}
      >
        <span className="max-w-24 rounded-lg border-2 border-ink bg-bubblegum px-1.5 py-1 text-center text-[11px] font-bold leading-tight text-ink">
          5 orang mencari seblak di sini
        </span>
      </div>

      {vendors.map((vendor) => {
        const selected = vendor.id === selectedId
        return (
          <button
            key={vendor.id}
            type="button"
            onClick={() => onSelect(vendor.id)}
            aria-pressed={selected}
            aria-label={`${vendor.label}, ${vendor.distance}`}
            className={cn(
              'absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5',
              selected ? 'z-20' : 'z-10',
            )}
            style={vendor.position}
          >
            <PinIcon vendor={vendor} />
            <span
              className={cn(
                'whitespace-nowrap rounded-md border-2 px-1.5 py-0.5 text-[11px] font-bold leading-4',
                vendor.kind === 'community' && 'border-dashed',
                !vendor.isOpen ? 'border-danger text-danger' : 'border-ink text-ink',
                selected ? 'bg-lemon shadow-hard' : 'bg-surface',
              )}
            >
              {vendor.label}
              {!vendor.isOpen && ' (Tutup)'}
            </span>
          </button>
        )
      })}

      <div className="absolute inset-x-0 top-0 z-30 px-4 pt-4">{children}</div>

      <button
        type="button"
        onClick={onRequest}
        aria-haspopup="dialog"
        className="press absolute bottom-4 right-4 z-30 flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-bubblegum px-4 text-sm font-bold text-ink shadow-hard"
      >
        <Plus size={20} strokeWidth={2} aria-hidden="true" />
        Request Jajan
      </button>
    </section>
  )
}

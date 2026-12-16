import { Check, MapPin, X } from 'lucide-react'
import { formatRupiah, type PreOrder } from '@/lib/merchant'

type Props = {
  orders: PreOrder[]
  onAccept: (id: string) => void
  onReject: (id: string) => void
}

export function PreOrderQueue({ orders, onAccept, onReject }: Props) {
  return (
    <section aria-labelledby="queue-title" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="queue-title" className="text-base font-extrabold text-ink">
          Titip Pesan Masuk ({orders.length})
        </h2>
        <span className="text-xs font-medium text-ink/70">Urut dari terbaru</span>
      </div>

      {orders.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-ink bg-surface p-4 text-center text-sm font-medium leading-relaxed text-ink/70">
          Belum ada titip pesan baru. Nyalakan radar supaya pembeli bisa menemukanmu.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li key={order.id} className="flex flex-col gap-3 rounded-2xl border-2 border-ink bg-surface p-4 shadow-hard">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-base font-extrabold text-ink">{order.name}</span>
                  <span className="flex items-center gap-1 text-xs font-medium text-ink/70">
                    <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                    {order.distance} · {order.placedAgo}
                  </span>
                </div>
                <span className="text-base font-extrabold text-ink">{formatRupiah(order.total)}</span>
              </div>
              <div className="flex flex-col gap-1 rounded-xl border-2 border-ink/15 bg-canvas px-3 py-2">
                <span className="text-sm font-bold text-ink">{order.items}</span>
                <span className="text-sm leading-relaxed text-ink/80">{`"${order.note}"`}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onReject(order.id)}
                  aria-label={`Tolak pesanan ${order.name}`}
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-danger bg-surface text-sm font-bold text-danger"
                >
                  <X size={18} strokeWidth={2.25} aria-hidden="true" />
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={() => onAccept(order.id)}
                  aria-label={`Terima pesanan ${order.name}`}
                  className="flex min-h-11 flex-[2] items-center justify-center gap-1.5 rounded-xl border-2 border-ink bg-mint text-sm font-extrabold text-ink shadow-hard transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  <Check size={18} strokeWidth={2.25} aria-hidden="true" />
                  Terima
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

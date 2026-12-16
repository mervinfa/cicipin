'use client'

import { useState } from 'react'
import { Flame, PackageCheck } from 'lucide-react'
import { formatRupiah, initialPreOrders, type PreOrder } from '@/lib/merchant'
import type { MenuItem, StockStatus } from '@/lib/vendors'
import { DemandHeatmap } from './demand-heatmap'
import { PreOrderQueue } from './preorder-queue'
import { RadarCard } from './radar-card'
import { StatusBadge } from './status-badge'

const nextStock: Record<StockStatus, StockStatus> = {
  tersedia: 'menipis',
  menipis: 'habis',
  habis: 'tersedia',
}

const initialMenu: MenuItem[] = [
  { name: 'Cilok Kuah Pedas', price: 'Rp10.000', stock: 'tersedia' },
  { name: 'Cilok Bakar', price: 'Rp12.000', stock: 'menipis' },
  { name: 'Cilok Isi Telur', price: 'Rp15.000', stock: 'habis' },
]

type Props = { tab: string; onTabChange: (id: string) => void; pendingCount: (n: number) => void }

export function MerchantView({ tab, onTabChange, pendingCount }: Props) {
  const [menu, setMenu] = useState(initialMenu)
  const [pending, setPending] = useState<PreOrder[]>(initialPreOrders)
  const [accepted, setAccepted] = useState<PreOrder[]>([])

  function updatePending(next: PreOrder[]) {
    setPending(next)
    pendingCount(next.length)
  }

  function accept(id: string) {
    const order = pending.find((o) => o.id === id)
    if (!order) return
    setAccepted((prev) => [order, ...prev])
    updatePending(pending.filter((o) => o.id !== id))
  }

  if (tab === 'permintaan') return <DemandHeatmap />

  return (
    <div className="flex flex-col gap-4 p-4">
      {tab === 'lapak' && (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink/70">Selamat siang,</p>
            <h1 className="text-2xl font-extrabold text-ink">Pak Darto</h1>
          </div>
          <RadarCard />
          <button
            type="button"
            onClick={() => onTabChange('permintaan')}
            className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-bubblegum p-4 text-left shadow-hard"
          >
            <Flame size={24} strokeWidth={2} className="shrink-0 text-ink" aria-hidden="true" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-extrabold text-ink">7 orang cari batagor di Jl. Melati</span>
              <span className="text-xs font-medium text-ink">Lihat peta permintaan</span>
            </span>
          </button>
          <PreOrderQueue orders={pending} onAccept={accept} onReject={(id) => updatePending(pending.filter((o) => o.id !== id))} />
        </>
      )}

      {tab === 'menu' && (
        <section className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <h1 className="text-xl font-extrabold text-ink">Stok Menu</h1>
            <span className="text-xs font-medium text-ink/70">Ketuk status untuk ubah</span>
          </div>
          <ul className="flex flex-col divide-y-2 divide-ink/10 rounded-2xl border-2 border-ink bg-surface shadow-hard">
            {menu.map((item, index) => (
              <li key={item.name} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-ink">{item.name}</span>
                  <span className="text-xs font-medium text-ink/70">{item.price}</span>
                </div>
                <button
                  type="button"
                  aria-label={`Ubah stok ${item.name}`}
                  className="flex min-h-11 items-center"
                  onClick={() =>
                    setMenu((prev) => prev.map((m, i) => (i === index ? { ...m, stock: nextStock[m.stock] } : m)))
                  }
                >
                  <StatusBadge tone={item.stock} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'pesanan' && (
        <section className="flex flex-col gap-3">
          <h1 className="text-xl font-extrabold text-ink">Pesanan Diterima ({accepted.length})</h1>
          {accepted.length === 0 ? (
            <p className="rounded-2xl border-2 border-dashed border-ink bg-surface p-4 text-center text-sm font-medium leading-relaxed text-ink/70">
              Belum ada pesanan diterima. Terima titip pesan dari tab Lapak.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {accepted.map((o) => (
                <li key={o.id} className="flex items-center gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-hard">
                  <PackageCheck size={22} strokeWidth={2} className="shrink-0 text-ink" aria-hidden="true" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-extrabold text-ink">{o.name}</span>
                    <span className="text-xs font-medium text-ink">
                      {o.items} · {o.distance}
                    </span>
                  </div>
                  <span className="text-sm font-extrabold text-ink">{formatRupiah(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

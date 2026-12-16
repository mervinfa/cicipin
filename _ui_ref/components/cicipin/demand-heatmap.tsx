import { Bike, Flame, MapPin } from 'lucide-react'
import { demandClusters } from '@/lib/merchant'
import { StreetGrid } from './vendor-map'

export function DemandHeatmap() {
  const ranked = [...demandClusters].sort((a, b) => b.requests - a.requests)
  const max = ranked[0]?.requests ?? 1

  return (
    <div className="flex flex-col">
      <h1 className="sr-only">Peta permintaan jajanan</h1>
      <section aria-label="Heatmap permintaan" className="relative h-[400px] overflow-hidden border-b-2 border-ink">
        <StreetGrid />

        {demandClusters.map((c) => {
          const size = 64 + (c.requests / max) * 64
          return (
            <div
              key={c.id}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-dashed border-ink bg-bubblegum/60"
              style={{ left: `${c.x}%`, top: `${c.y}%`, width: size, height: size }}
            >
              <span className="flex flex-col items-center rounded-lg border-2 border-ink bg-bubblegum px-2 py-0.5 text-center shadow-hard">
                <span className="text-xs font-extrabold leading-tight text-ink">{c.food}</span>
                <span className="text-[10px] font-bold leading-tight text-ink">{c.requests} permintaan</span>
              </span>
            </div>
          )
        })}

        <div className="absolute left-[28%] top-[44%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
          <span className="flex size-10 items-center justify-center rounded-full border-2 border-ink bg-tangerine text-ink shadow-hard">
            <Bike size={20} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="rounded-md border-2 border-ink bg-surface px-1.5 text-[10px] font-extrabold text-ink">Kamu</span>
        </div>

        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border-2 border-ink bg-surface px-3 py-1.5 text-xs font-bold text-ink shadow-hard">
          <span className="size-3 rounded-full border-2 border-ink bg-bubblegum" aria-hidden="true" />
          Area ramai dicari · 1 jam terakhir
        </div>
      </section>

      <div className="p-4">
        <section aria-labelledby="top-demand" className="flex flex-col gap-3 rounded-2xl border-2 border-ink bg-lemon p-4 shadow-hard">
          <div className="flex items-center gap-2">
            <Flame size={22} strokeWidth={2} className="text-ink" aria-hidden="true" />
            <h2 id="top-demand" className="text-base font-extrabold text-ink">
              Top Jajanan Dicari di Sekitarmu
            </h2>
          </div>
          <ol className="flex flex-col gap-2">
            {ranked.map((c, i) => (
              <li key={c.id} className="flex items-center gap-3 rounded-xl border-2 border-ink bg-surface px-3 py-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-bubblegum text-sm font-extrabold text-ink">
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-extrabold text-ink">
                    {c.food} - {c.requests} permintaan
                  </span>
                  <span className="text-xs font-medium text-ink/70">{c.area}</span>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-electric px-2 py-0.5 text-xs font-bold text-ink">
                  <MapPin size={12} strokeWidth={2} aria-hidden="true" />
                  {c.distance}
                </span>
              </li>
            ))}
          </ol>
          <p className="text-xs font-medium leading-relaxed text-ink/80">
            Arahkan rute kelilingmu ke area merah muda untuk peluang jualan lebih besar.
          </p>
        </section>
      </div>
    </div>
  )
}

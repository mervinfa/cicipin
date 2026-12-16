'use client'

import { useEffect, useState } from 'react'
import { MapPinCheck, Power, Radar } from 'lucide-react'
import { cn } from '@/lib/utils'

const durations = [1, 2, 4] as const

function formatCountdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':')
}

export function RadarCard() {
  const [hours, setHours] = useState<(typeof durations)[number]>(2)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [checkedInAt, setCheckedInAt] = useState<Date | null>(null)

  useEffect(() => {
    if (endsAt === null) return
    const timer = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (t >= endsAt) setEndsAt(null)
    }, 1000)
    return () => clearInterval(timer)
  }, [endsAt])

  const active = endsAt !== null

  function start() {
    const t = Date.now()
    setNow(t)
    setEndsAt(t + hours * 3600 * 1000)
    setCheckedInAt(new Date(t))
  }

  return (
    <section
      aria-labelledby="radar-title"
      className="flex flex-col gap-4 rounded-2xl border-2 border-ink bg-lemon p-4 shadow-hard"
    >
      <div className="flex items-center gap-3">
        <span className="relative flex size-12 shrink-0 items-center justify-center">
          {active && (
            <span className="absolute inset-0 rounded-full border-2 border-ink bg-electric/60 animate-radar" aria-hidden="true" />
          )}
          <span
            className={cn(
              'relative flex size-12 items-center justify-center rounded-full border-2 border-ink text-ink',
              active ? 'bg-tangerine' : 'bg-surface',
            )}
          >
            <Radar size={24} strokeWidth={2} aria-hidden="true" />
          </span>
        </span>
        <div className="flex flex-col">
          <h2 id="radar-title" className="text-lg font-extrabold text-ink">
            Live Radar
          </h2>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
            <span
              className={cn('size-2.5 rounded-full border-2 border-ink', active ? 'bg-mint' : 'bg-surface')}
              aria-hidden="true"
            />
            {active ? 'Aktif · Pembeli bisa melihatmu' : 'Nonaktif · Kamu tidak terlihat'}
          </p>
        </div>
      </div>

      {active ? (
        <>
          <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-ink bg-surface px-4 py-4">
            <span className="text-xs font-bold uppercase tracking-wide text-ink/70">Sisa waktu siaran</span>
            <span className="font-mono text-4xl font-extrabold tabular-nums text-ink" role="timer" aria-live="off">
              {formatCountdown(endsAt - now)}
            </span>
            {checkedInAt && (
              <span className="text-xs font-medium text-ink/70" aria-live="polite">
                Check-in terakhir{' '}
                {checkedInAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · Jl. Melati
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCheckedInAt(new Date())}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-electric text-base font-extrabold text-ink shadow-hard transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <MapPinCheck size={20} strokeWidth={2} aria-hidden="true" />
            Check-in Lokasi Sekarang
          </button>
          <button
            type="button"
            onClick={() => setEndsAt(null)}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface text-sm font-bold text-ink shadow-hard transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <Power size={18} strokeWidth={2} aria-hidden="true" />
            Matikan Radar
          </button>
        </>
      ) : (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-bold text-ink">Berapa lama kamu keliling?</legend>
            <div className="flex gap-2">
              {durations.map((d) => (
                <label
                  key={d}
                  className={cn(
                    'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border-2 border-ink text-sm font-bold text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink has-[:focus-visible]:ring-offset-2',
                    hours === d ? 'bg-ink text-surface shadow-none' : 'bg-surface shadow-hard',
                  )}
                >
                  <input
                    type="radio"
                    name="radar-duration"
                    value={d}
                    checked={hours === d}
                    onChange={() => setHours(d)}
                    className="sr-only"
                  />
                  {d} Jam
                </label>
              ))}
            </div>
          </fieldset>
          <button
            type="button"
            onClick={start}
            className="flex min-h-16 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-tangerine text-lg font-extrabold text-ink shadow-hard transition-transform active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
          >
            <Radar size={22} strokeWidth={2.25} aria-hidden="true" />
            Buka & Bagikan Lokasi
          </button>
        </>
      )}
    </section>
  )
}

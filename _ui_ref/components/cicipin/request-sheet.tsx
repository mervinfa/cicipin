'use client'

import { useEffect, useId, useState } from 'react'
import { CheckCircle2, Grid3x3, Megaphone, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const suggestions = ['Seblak', 'Batagor', 'Es Teh', 'Cilok', 'Martabak']
const MAX_LENGTH = 40

type Props = { open: boolean; onClose: () => void }

export function RequestSheet({ open, onClose }: Props) {
  const titleId = useId()
  const inputId = useId()
  const [keyword, setKeyword] = useState('')
  const [sent, setSent] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null

  const trimmed = keyword.trim()

  function close() {
    setKeyword('')
    setSent(null)
    onClose()
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!trimmed) return
    setSent(trimmed)
  }

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[375px] flex-col justify-end">
      <button type="button" aria-label="Tutup" onClick={close} className="absolute inset-0 bg-ink/50" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex flex-col gap-4 rounded-t-3xl border-2 border-b-0 border-ink bg-surface px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
      >
        <span className="mx-auto h-1.5 w-12 rounded-full bg-ink" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-balance text-xl font-extrabold text-ink">
            {sent ? 'Request terkirim!' : 'Request Jajan'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Tutup request jajan"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink"
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col gap-4" role="status">
            <div className="flex items-start gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-hard">
              <CheckCircle2 size={24} strokeWidth={2} className="shrink-0 text-ink" aria-hidden="true" />
              <p className="text-sm font-medium leading-relaxed text-ink">
                Request <strong className="font-extrabold">{`"${sent}"`}</strong> sudah disebar. Pedagang keliling di
                sekitarmu akan melihatnya di peta permintaan.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              className="press flex min-h-12 items-center justify-center rounded-xl border-2 border-ink bg-surface text-base font-extrabold text-ink shadow-hard"
            >
              Kembali ke Peta
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label htmlFor={inputId} className="text-sm font-bold text-ink">
                Jajanan apa yang kamu cari?
              </label>
              <input
                id={inputId}
                autoFocus
                value={keyword}
                maxLength={MAX_LENGTH}
                onChange={(e) => setKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
                }}
                placeholder="Contoh: seblak, batagor, es teh..."
                className="min-h-12 rounded-xl border-2 border-ink bg-surface px-3 text-base font-medium text-ink shadow-hard placeholder:text-ink/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric focus-visible:ring-offset-2"
              />
              <div className="flex flex-wrap gap-2" aria-label="Saran jajanan">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setKeyword(s)}
                    aria-pressed={keyword === s}
                    className={cn(
                      'min-h-9 rounded-full border-2 border-ink px-3 text-xs font-bold text-ink',
                      keyword === s ? 'bg-bubblegum shadow-hard' : 'bg-surface',
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border-2 border-dashed border-ink bg-lemon p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface text-ink">
                <Grid3x3 size={18} strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="text-sm leading-relaxed text-ink">
                <strong className="font-extrabold">Lokasi dibulatkan ke area ~250m demi privasi.</strong> Pedagang
                hanya melihat kotak area, bukan titik rumahmu.
              </p>
            </div>

            <button
              type="submit"
              disabled={!trimmed}
              className="press flex min-h-14 items-center justify-center gap-2 rounded-xl border-2 border-ink bg-bubblegum text-base font-extrabold text-ink shadow-hard disabled:border-ink/30 disabled:bg-canvas disabled:text-ink/40 disabled:shadow-none"
            >
              <Megaphone size={20} strokeWidth={2} aria-hidden="true" />
              Sebar Request Jajan
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

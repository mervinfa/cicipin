import { CircleCheck, Send } from 'lucide-react'
import { formatRupiah } from '@/lib/vendors'

export function OrderBar({
  total,
  itemCount,
  isOpen,
  sentSummary,
  onSubmit,
}: {
  total: number
  itemCount: number
  isOpen: boolean
  sentSummary: string | null
  onSubmit: () => void
}) {
  const canSubmit = isOpen && itemCount > 0

  return (
    <div className="fixed inset-x-0 bottom-[66px] z-30 mx-auto w-full max-w-[375px] px-3 pb-2">
      <div className="flex flex-col gap-2 rounded-2xl border-2 border-ink bg-surface p-3 shadow-hard">
        {sentSummary ? (
          <p role="status" className="flex items-start gap-2 rounded-lg border-2 border-ink bg-mint px-2.5 py-1.5 text-xs font-bold leading-relaxed text-ink">
            <CircleCheck size={16} strokeWidth={2.5} className="mt-0.5 shrink-0" aria-hidden="true" />
            {sentSummary}
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-ink/70">
              {isOpen ? `${itemCount} item dipilih` : 'Pedagang sedang tutup'}
            </span>
            <span className="text-base font-extrabold tabular-nums text-ink" aria-live="polite">
              Total: {formatRupiah(total)}
            </span>
          </div>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSubmit}
            className="press flex min-h-12 items-center gap-2 rounded-xl border-2 border-ink bg-tangerine px-4 text-sm font-extrabold text-ink shadow-hard disabled:pointer-events-none disabled:bg-canvas disabled:text-ink/50 disabled:shadow-none"
          >
            <Send size={16} strokeWidth={2.5} aria-hidden="true" />
            Kirim Titip Pesan
          </button>
        </div>
      </div>
    </div>
  )
}

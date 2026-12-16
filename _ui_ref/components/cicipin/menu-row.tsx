import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MenuItem } from '@/lib/vendors'
import { StatusBadge } from './status-badge'

const maxQuantity = { tersedia: 10, menipis: 3, habis: 0 } as const

export function MenuRow({
  item,
  quantity,
  disabled,
  onChange,
}: {
  item: MenuItem
  quantity: number
  disabled: boolean
  onChange: (next: number) => void
}) {
  const isSoldOut = item.stock === 'habis'
  const max = maxQuantity[item.stock]
  const canAdd = !disabled && !isSoldOut && quantity < max

  return (
    <li
      className={cn(
        'flex items-center justify-between gap-3 border-b-2 border-ink/10 px-3 py-3 last:border-b-0',
        isSoldOut && 'bg-canvas',
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span
          className={cn(
            'text-sm font-bold leading-snug',
            isSoldOut ? 'text-danger line-through decoration-2' : 'text-ink',
          )}
        >
          {item.name}
        </span>
        <div className="flex items-center gap-2">
          <span className={cn('text-sm font-semibold', isSoldOut ? 'text-danger/80' : 'text-ink/70')}>
            {item.price}
          </span>
          <StatusBadge tone={item.stock} />
        </div>
        {item.stock === 'menipis' ? (
          <span className="text-xs font-medium text-ink/70">Maks. {max} porsi per pesanan</span>
        ) : null}
      </div>

      <div
        role="group"
        aria-label={`Jumlah ${item.name}`}
        className={cn(
          'flex shrink-0 items-center rounded-xl border-2 bg-surface',
          isSoldOut ? 'border-danger' : 'border-ink shadow-hard-sm',
        )}
      >
        <button
          type="button"
          onClick={() => onChange(quantity - 1)}
          disabled={quantity === 0}
          aria-label={`Kurangi ${item.name}`}
          className="flex size-10 items-center justify-center rounded-l-[10px] text-ink disabled:text-ink/30"
        >
          <Minus size={16} strokeWidth={3} aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          className={cn(
            'min-w-7 border-x-2 py-2 text-center text-sm font-extrabold tabular-nums',
            isSoldOut ? 'border-danger text-danger' : 'border-ink text-ink',
          )}
        >
          {quantity}
        </span>
        <button
          type="button"
          onClick={() => onChange(quantity + 1)}
          disabled={!canAdd}
          aria-label={isSoldOut ? `${item.name} habis` : `Tambah ${item.name}`}
          className={cn(
            'flex size-10 items-center justify-center rounded-r-[10px]',
            canAdd ? 'bg-tangerine text-ink' : isSoldOut ? 'cursor-not-allowed text-danger/60' : 'text-ink/30',
          )}
        >
          <Plus size={16} strokeWidth={3} aria-hidden="true" />
        </button>
      </div>
    </li>
  )
}

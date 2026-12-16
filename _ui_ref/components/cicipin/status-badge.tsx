import { cn } from '@/lib/utils'
import type { StockStatus } from '@/lib/vendors'

type BadgeTone = StockStatus | 'buka' | 'tutup'

const styles: Record<BadgeTone, { label: string; className: string }> = {
  tersedia: { label: 'Tersedia', className: 'bg-mint text-ink border-ink' },
  menipis: { label: 'Menipis', className: 'bg-lemon text-ink border-ink' },
  habis: { label: 'Habis', className: 'bg-surface text-danger border-danger' },
  buka: { label: 'Buka', className: 'bg-mint text-ink border-ink' },
  tutup: { label: 'Tutup', className: 'bg-surface text-danger border-danger' },
}

export function StatusBadge({ tone, className }: { tone: BadgeTone; className?: string }) {
  const style = styles[tone]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full border-2 px-2 py-0.5 text-xs font-bold leading-5',
        style.className,
        className,
      )}
    >
      {style.label}
    </span>
  )
}

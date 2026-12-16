import { Bell, Flame, Map, ReceiptText, Search, Store, UsersRound, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type NavTab = { id: string; label: string; icon: LucideIcon; badge?: number }

export const buyerTabs: NavTab[] = [
  { id: 'peta', label: 'Peta', icon: Map },
  { id: 'cari', label: 'Cari', icon: Search },
  { id: 'komunitas', label: 'Komunitas', icon: UsersRound },
  { id: 'pesanan', label: 'Pesanan', icon: ReceiptText },
  { id: 'notifikasi', label: 'Notifikasi', icon: Bell },
]

export const merchantTabs: NavTab[] = [
  { id: 'lapak', label: 'Lapak', icon: Store },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'pesanan', label: 'Pesanan', icon: ReceiptText },
  { id: 'permintaan', label: 'Permintaan', icon: Flame },
]

type Props = { tabs: NavTab[]; active: string; onChange: (id: string) => void }

export function BottomNav({ tabs, active, onChange }: Props) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[375px] border-x-2 border-t-2 border-ink bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2"
    >
      <ul className="flex items-stretch justify-between gap-1">
        {tabs.map(({ id, label, icon: Icon, badge }) => {
          const isActive = active === id
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => onChange(id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl border-2 text-[11px] font-bold text-ink',
                  isActive ? 'border-ink bg-electric shadow-hard' : 'border-transparent',
                )}
              >
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
                {label}
                {badge ? (
                  <span className="absolute right-2 top-0.5 flex size-4 items-center justify-center rounded-full border-2 border-ink bg-bubblegum text-[9px] font-extrabold text-ink">
                    {badge}
                    <span className="sr-only"> baru</span>
                  </span>
                ) : null}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

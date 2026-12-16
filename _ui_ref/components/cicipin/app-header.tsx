import { Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

export type Role = 'pembeli' | 'pedagang'

export function AppHeader({ role, onRoleChange }: { role: Role; onRoleChange: (role: Role) => void }) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b-2 border-ink bg-surface px-4 py-3">
      <span className="font-display text-3xl font-bold leading-none tracking-tight text-ink">cicipin</span>

      <div className="flex items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Pilih peran"
          className="flex rounded-full border-2 border-ink bg-surface p-0.5 shadow-hard"
        >
          {(['pembeli', 'pedagang'] as const).map((value) => {
            const active = role === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onRoleChange(value)}
                className={cn(
                  'min-h-9 rounded-full border-2 px-3 text-xs font-bold capitalize text-ink transition-colors',
                  active ? 'border-ink bg-electric' : 'border-transparent',
                )}
              >
                {value}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          aria-label="Notifikasi, 2 belum dibaca"
          className="press relative flex size-11 items-center justify-center rounded-full border-2 border-ink bg-surface text-ink shadow-hard"
        >
          <Bell size={20} strokeWidth={2} aria-hidden="true" />
          <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border-2 border-ink bg-bubblegum text-[10px] font-bold text-ink">
            2
          </span>
        </button>
      </div>
    </header>
  )
}

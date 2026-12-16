import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { filters, type Filter } from '@/lib/vendors'

type Props = {
  query: string
  onQueryChange: (value: string) => void
  activeFilter: Filter
  onFilterChange: (filter: Filter) => void
}

export function SearchFilters({ query, onQueryChange, activeFilter, onFilterChange }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 rounded-xl border-2 border-ink bg-surface px-3 shadow-hard focus-within:bg-lemon">
        <Search size={20} strokeWidth={2} className="shrink-0 text-ink" aria-hidden="true" />
        <span className="sr-only">Cari jajanan</span>
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Cari cilok, batagor, es teh..."
          className="min-h-11 w-full bg-transparent text-sm font-medium text-ink outline-none placeholder:text-ink/60"
        />
      </label>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter jajanan">
        {filters.map((filter) => {
          const active = activeFilter === filter
          return (
            <button
              key={filter}
              type="button"
              aria-pressed={active}
              onClick={() => onFilterChange(filter)}
              className={cn(
                'press min-h-9 shrink-0 rounded-full border-2 border-ink px-3 text-xs font-bold text-ink shadow-hard',
                active ? 'bg-electric' : filter === 'Buka Sekarang' ? 'bg-mint' : 'bg-surface',
              )}
            >
              {filter}
            </button>
          )
        })}
      </div>
    </div>
  )
}

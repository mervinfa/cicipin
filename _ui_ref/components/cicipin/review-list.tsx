import { BadgeCheck, Star } from 'lucide-react'
import type { Vendor } from '@/lib/vendors'

export function ReviewList({ vendor }: { vendor: Vendor }) {
  return (
    <section aria-labelledby="review-heading" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 id="review-heading" className="font-display text-xl font-bold text-ink">
          Ulasan Pembeli
        </h2>
        <span className="text-xs font-semibold text-ink/70">Hanya dari transaksi asli</span>
      </div>
      <ul className="flex flex-col gap-3">
        {vendor.reviews.map((review) => (
          <li key={review.id} className="flex flex-col gap-2 rounded-2xl border-2 border-ink bg-surface p-3 shadow-hard">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-electric text-sm font-extrabold text-ink"
                  aria-hidden="true"
                >
                  {review.author.charAt(0)}
                </span>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-ink">{review.author}</span>
                  <span className="text-xs font-medium text-ink/70">{review.date}</span>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-mint px-2 py-0.5 text-[11px] font-bold leading-5 text-ink">
                <BadgeCheck size={14} strokeWidth={2.5} aria-hidden="true" />
                Pembeli terverifikasi
              </span>
            </div>
            <div className="flex gap-0.5" role="img" aria-label={`Rating ${review.rating} dari 5`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star
                  key={i}
                  size={14}
                  strokeWidth={2}
                  className={i < review.rating ? 'fill-tangerine text-ink' : 'text-ink/30'}
                  aria-hidden="true"
                />
              ))}
            </div>
            <p className="text-sm leading-relaxed text-ink">{review.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

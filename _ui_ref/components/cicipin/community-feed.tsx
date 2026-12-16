'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Heart, MapPin, MessageCircle, Navigation } from 'lucide-react'
import { communityPosts } from '@/lib/community'
import { cn } from '@/lib/utils'

type Props = { onNavigate: (vendorId: string) => void }

export function CommunityFeed({ onNavigate }: Props) {
  const [liked, setLiked] = useState<Record<string, boolean>>({})

  return (
    <section aria-labelledby="community-title" className="flex flex-col gap-4 px-4 py-5">
      <div className="flex flex-col gap-1">
        <h1 id="community-title" className="text-2xl font-extrabold text-ink">
          Kabar Jajanan
        </h1>
        <p className="text-sm leading-relaxed text-ink/70">Update langsung dari tetangga di sekitar Jl. Melati.</p>
      </div>

      <ul className="flex flex-col gap-4">
        {communityPosts.map((post) => {
          const isLiked = !!liked[post.id]
          const likeCount = post.likes + (isLiked ? 1 : 0)
          return (
            <li key={post.id}>
              <article className="flex flex-col gap-3 rounded-2xl border-2 border-ink bg-surface p-4 shadow-hard">
                <header className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-10 items-center justify-center rounded-full border-2 border-ink bg-electric text-base font-extrabold text-ink"
                      aria-hidden="true"
                    >
                      {post.author[0]}
                    </span>
                    <div className="flex flex-col">
                      <span className="text-sm font-extrabold text-ink">{post.author}</span>
                      <span className="text-xs font-medium text-ink/65">{post.postedAgo}</span>
                    </div>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 rounded-full border-2 border-ink bg-lemon px-2 py-0.5 text-xs font-bold text-ink">
                    <MapPin size={12} strokeWidth={2.25} aria-hidden="true" />
                    {post.distance}
                  </span>
                </header>

                <p className="text-sm leading-relaxed text-ink">
                  <span className="font-bold">{post.vendorName}</span>
                  {' · '}
                  {post.body}
                </p>

                {post.image ? (
                  <div className="relative aspect-[16/9] overflow-hidden rounded-xl border-2 border-ink">
                    <Image
                      src={post.image}
                      alt={`Foto ${post.vendorName} dari ${post.author}`}
                      fill
                      sizes="343px"
                      className="object-cover"
                    />
                  </div>
                ) : null}

                <footer className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiked((prev) => ({ ...prev, [post.id]: !isLiked }))}
                    aria-pressed={isLiked}
                    aria-label={`${isLiked ? 'Batal suka' : 'Suka'} kabar dari ${post.author}, ${likeCount} suka`}
                    className={cn(
                      'press flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink px-3 text-sm font-bold text-ink',
                      isLiked ? 'bg-bubblegum shadow-hard' : 'bg-surface',
                    )}
                  >
                    <Heart size={16} strokeWidth={2.25} className={cn(isLiked && 'fill-ink')} aria-hidden="true" />
                    {likeCount}
                  </button>
                  <span className="flex min-h-10 items-center gap-1.5 px-2 text-sm font-bold text-ink/75">
                    <MessageCircle size={16} strokeWidth={2.25} aria-hidden="true" />
                    {post.replies}
                    <span className="sr-only"> balasan</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate(post.vendorId)}
                    className="press ml-auto flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink bg-electric px-3 text-sm font-extrabold text-ink shadow-hard"
                  >
                    <Navigation size={16} strokeWidth={2.25} aria-hidden="true" />
                    Arahkan ke Peta
                  </button>
                </footer>
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

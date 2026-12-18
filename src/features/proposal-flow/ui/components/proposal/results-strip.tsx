'use client'

import type { ResultsGroup } from '@/features/proposal-flow/types'
import type { ProjectMediaFile } from '@/shared/db/schema'
import type { PortfolioMatch } from '@/shared/modules/projects/core/types'

import { useQueryClient } from '@tanstack/react-query'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'
import { PhotoLightbox } from '@/shared/modules/media/core/components/display/photo-lightbox'
import { SHOWCASE_PROJECTS_STALE_MS } from '@/shared/modules/projects/core/constants/portfolio-match'
import { useTRPC } from '@/trpc/helpers'

import { ResultsStripCard } from './results-strip-card'

interface Props {
  groups: ResultsGroup[]
  heading: string
  /** What the row holds, in order; left out when one group's own label already says it. */
  lede: string | null
}

interface Gallery {
  title: string
  photos: ProjectMediaFile[]
  index: number
}

interface Ends {
  atStart: boolean
  atEnd: boolean
}

export function ResultsStrip({ groups, heading, lede }: Props) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const [loading, setLoading] = useState<string | null>(null)
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set())
  const [gallery, setGallery] = useState<Gallery | null>(null)
  const [ends, setEnds] = useState<Ends>({ atStart: true, atEnd: true })
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const [row, setRow] = useState<HTMLDivElement | null>(null)

  const measure = useCallback((el: HTMLDivElement) => {
    const atStart = el.scrollLeft <= 1
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    setEnds(prev => (prev.atStart === atStart && prev.atEnd === atEnd ? prev : { atStart, atEnd }))
  }, [])
  // A ref callback runs in the commit, so the arrows know whether the row overflows before the first paint.
  const setScroller = useCallback((el: HTMLDivElement | null) => {
    scrollerRef.current = el
    setRow(el)
    if (el) {
      measure(el)
    }
  }, [measure])

  // The row can stop or start overflowing with no scroll at all: a rotate, a split view, a late card.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) {
      return
    }
    const observer = new ResizeObserver(() => measure(el))
    observer.observe(el)
    for (const child of el.children) {
      observer.observe(child)
    }
    return () => observer.disconnect()
  }, [measure, groups])

  const page = (direction: -1 | 1) => {
    const el = scrollerRef.current
    if (!el) {
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The app sets scroll-behavior: smooth globally, so reduced motion has to ask for the jump by name.
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: reduce ? 'instant' : 'smooth' })
  }

  const open = async (match: PortfolioMatch, opener: HTMLButtonElement) => {
    const { accessor, title } = match.row.project
    if (loading) {
      return
    }
    openerRef.current = opener
    setLoading(accessor)
    setFailed(prev => new Set([...prev].filter(a => a !== accessor)))
    try {
      // The featured project's detail hook fetched the first few ahead, so an early card usually resolves from cache.
      const detail = await queryClient.fetchQuery({
        ...trpc.projectsRouter.showroomDisplay.getDetail.queryOptions({ accessor }),
        staleTime: SHOWCASE_PROJECTS_STALE_MS,
      })
      const photos = detail?.media.all.filter(file => !file.mimeType.startsWith('video/')) ?? []
      if (photos.length === 0) {
        throw new Error('No photos')
      }
      setGallery({ title, photos, index: 0 })
    }
    catch {
      setFailed(prev => new Set(prev).add(accessor))
    }
    finally {
      setLoading(null)
    }
  }

  const close = useCallback(() => {
    setGallery(null)
    openerRef.current?.focus()
  }, [])
  const navigate = useCallback((index: number) => setGallery(prev => (prev ? { ...prev, index } : prev)), [])

  if (groups.length === 0) {
    return null
  }

  return (
    // Its own container: the cards are a share of this row's width, and the page's container also spans the chapter rail.
    <div className="@container/results-strip">
      <div className="mb-3.5 flex items-end justify-between gap-3">
        <div className="grid gap-0.5">
          <h3 className="font-sans text-xl leading-[1.2] font-medium">{heading}</h3>
          {lede && <p className="text-sm font-bold text-muted-foreground">{lede}</p>}
        </div>
        {!(ends.atStart && ends.atEnd) && (
          <div className="hidden gap-2 @min-[700px]/proposal:flex">
            <Button type="button" variant="outline" size="icon" aria-label="Previous projects" disabled={ends.atStart} onClick={() => page(-1)} className="size-11 rounded-full">
              <ChevronLeftIcon aria-hidden />
            </Button>
            <Button type="button" variant="outline" size="icon" aria-label="More projects" disabled={ends.atEnd} onClick={() => page(1)} className="size-11 rounded-full">
              <ChevronRightIcon aria-hidden />
            </Button>
          </div>
        )}
      </div>
      {/* The row bleeds to the chapter's edges and pads back in, so a card can sit under the edge while its neighbour snaps to the text column. The vertical padding is room for the cards' shadow and hover lift inside the clip. */}
      <div
        ref={setScroller}
        onScroll={e => measure(e.currentTarget)}
        className="-mx-4.5 flex snap-x snap-mandatory scroll-px-4.5 overflow-x-auto px-4.5 pt-1 pb-3.5 [--card-w:82cqi] [scrollbar-width:none] @min-[700px]/proposal:-mx-10 @min-[700px]/proposal:scroll-px-10 @min-[700px]/proposal:px-10 @min-[700px]/proposal:[--card-w:calc((100cqi+0.25rem)/3.25)]"
      >
        {groups.map((group, i) => (
          <div
            key={group.kind}
            role="group"
            aria-label={group.label}
            className={cn('grid shrink-0 content-start gap-3', i > 0 && 'ml-5 border-l border-border-strong pl-5')}
          >
            {/* Sticky inside its own group: the label stays at the text column's left edge while that group's cards pass, and leaves with the last of them. Left 0 is that edge, because a sticky offset is measured inside the scroller's padding. */}
            <p className={cn('sticky left-0 flex items-center gap-2 justify-self-start text-xs leading-none font-bold tracking-[0.12em] whitespace-nowrap uppercase', group.kind === 'same-trade' ? 'text-primary' : 'text-muted-foreground')}>
              {group.label}
              <span className="rounded-full border border-border-strong bg-muted px-1.75 py-0.75 tracking-normal text-muted-foreground tabular-nums">{group.cards.length}</span>
            </p>
            <ul className="flex gap-3">
              {group.cards.map(card => (
                <li key={card.match.row.project.id} className="flex shrink-0">
                  <ResultsStripCard
                    card={card}
                    isSameTrade={group.kind === 'same-trade'}
                    isLoading={loading === card.match.row.project.accessor}
                    isFailed={failed.has(card.match.row.project.accessor)}
                    row={row}
                    onOpen={opener => void open(card.match, opener)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {/* The page's container query makes its box the containing block for fixed children; the lightbox covers the viewport from body. */}
      {gallery && createPortal(
        <PhotoLightbox photos={gallery.photos} currentIndex={gallery.index} onClose={close} onNavigate={navigate} title={gallery.title} topInset="safe-area" />,
        document.body,
      )}
    </div>
  )
}

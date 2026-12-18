'use client'

import type { ResultsCard } from '@/features/proposal-flow/types'

import { ImagesIcon, LoaderIcon, RefreshCwIcon } from 'lucide-react'
import { useState } from 'react'

import { useNearInRow } from '@/features/proposal-flow/hooks/use-near-in-row'
import { cn } from '@/shared/lib/utils'
import { OptimizedImage } from '@/shared/modules/media/core/components/display/optimized-image'

interface Props {
  card: ResultsCard
  isSameTrade: boolean
  isLoading: boolean
  isFailed: boolean
  /** The scrolling row the card sits in. */
  row: HTMLElement | null
  onOpen: (opener: HTMLButtonElement) => void
}

export function ResultsStripCard({ card, isSameTrade, isLoading, isFailed, row, onOpen }: Props) {
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const near = useNearInRow(button, row)
  const { project, heroImage, phaseCounts } = card.match.row
  const count = Object.values(phaseCounts).reduce((sum, n) => sum + n, 0)
  const meta = [project.city, project.projectDuration].filter(Boolean).join(' · ')

  return (
    <button
      ref={setButton}
      type="button"
      aria-haspopup="dialog"
      aria-busy={isLoading}
      onClick={e => onOpen(e.currentTarget)}
      className="group/card grid w-(--card-w) shrink-0 snap-start content-start gap-2.5 rounded-xl text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className="relative block aspect-16/11 rounded-xl shadow-raised transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover/card:-translate-y-0.75 motion-reduce:transition-none">
        {/* A card far along the row holds its box with a fill and its blur, and fetches its photo only as it comes near; the browser's own lazy loading reaches several cards sideways. */}
        <span className="absolute inset-0 overflow-hidden rounded-[inherit] bg-muted">
          {near
            ? <OptimizedImage file={heroImage} alt={project.title} fill sizes="(max-width: 700px) 78vw, 280px" />
            : heroImage.optimizationStatus === 'optimized' && heroImage.blurDataUrl && <img src={heroImage.blurDataUrl} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover blur-xl" />}
        </span>
        {card.trade && (
          <span className={cn('absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs leading-tight font-bold whitespace-nowrap', isSameTrade ? 'bg-primary text-primary-foreground' : 'bg-scrim/70 text-on-media backdrop-blur-sm')}>
            {card.trade}
          </span>
        )}
        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 rounded-full bg-scrim/70 px-2.5 py-1 text-xs leading-tight font-bold whitespace-nowrap text-on-media tabular-nums backdrop-blur-sm">
          {isLoading
            ? <LoaderIcon aria-hidden className="size-3.5 motion-safe:animate-spin" />
            : isFailed
              ? <RefreshCwIcon aria-hidden className="size-3.5" />
              : <ImagesIcon aria-hidden className="size-3.5" />}
          {isFailed && !isLoading ? 'Photos didn’t load' : `${count} ${count === 1 ? 'photo' : 'photos'}`}
        </span>
      </span>
      <span className="grid gap-0.5">
        <b className="font-sans text-base leading-tight font-semibold">{project.title}</b>
        {meta && <small className="text-sm font-bold text-muted-foreground">{meta}</small>}
      </span>
    </button>
  )
}

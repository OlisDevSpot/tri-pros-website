'use client'

import type { CSSProperties } from 'react'

import { motion, useReducedMotion } from 'motion/react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { BLUEPRINT_LINE_CLASS } from '@/features/trade-scenes/constants/scene-load'
import { BRAND_EASE } from '@/shared/constants/motion'

interface BlueprintPaperProps {
  area?: { left: number, right: number }
}

function inkAt(percent: number) {
  return `color-mix(in oklab, var(--blueprint-ink) ${percent}%, transparent)`
}

function gridLayer(percent: number, size: string) {
  return [
    `linear-gradient(to right, ${inkAt(percent)} 1px, transparent 1px)`,
    `linear-gradient(to bottom, ${inkAt(percent)} 1px, transparent 1px)`,
    size,
  ] as const
}

const [coarseX, coarseY, coarseSize] = gridLayer(11, '8cqw 8cqw')
const [fineX, fineY, fineSize] = gridLayer(4.5, '1.6cqw 1.6cqw')

const GRID_STYLE: CSSProperties = {
  backgroundImage: [coarseX, coarseY, fineX, fineY].join(', '),
  backgroundSize: [coarseSize, coarseSize, fineSize, fineSize].join(', '),
  backgroundPosition: '-1px -1px',
}

const SLIDE = { duration: 0.4, ease: BRAND_EASE } as const

// A size container, so `cqw` is the stage's width and the line can ask the stage's shape before anything is measured.
export function BlueprintPaper({ area }: BlueprintPaperProps) {
  const reduced = useReducedMotion()

  return (
    <div
      data-blueprint-paper
      className="pointer-events-none absolute inset-0 bg-(--blueprint-paper)"
      style={{ containerType: 'size' }}
    >
      <div className="absolute inset-0" style={GRID_STYLE} />
      <div className="absolute inset-[1.6cqw] border" style={{ borderColor: inkAt(32) }} />
      <div className="absolute inset-[2.1cqw] border" style={{ borderColor: inkAt(14) }} />
      <motion.div
        aria-hidden
        layout="position"
        layoutDependency={`${area?.left}:${area?.right}`}
        transition={reduced ? { duration: 0 } : SLIDE}
        className={`absolute -translate-y-1/2 ${BLUEPRINT_LINE_CLASS}`}
        style={{ left: 'var(--scene-visible-left, 0px)', right: 'var(--scene-visible-right, 0px)' }}
      >
        <div className="flex flex-col items-center gap-[0.9em]">
          <span className="font-mono uppercase tracking-[0.18em] whitespace-nowrap text-(--blueprint-ink)">{SCENE_COPY.loading}</span>
          <div className="relative h-px w-[14cqw] overflow-hidden" style={{ backgroundColor: inkAt(25) }}>
            <div className="h-full w-1/3 bg-(--blueprint-ink) animate-toolbar-shimmer motion-reduce:animate-none" />
          </div>
        </div>
      </motion.div>
    </div>
  )
}

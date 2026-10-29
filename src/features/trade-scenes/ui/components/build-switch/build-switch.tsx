'use client'

import type { PanelTab, TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion, useMotionTemplate, useTransform } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'

import { BUILD_SWITCH_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { BUILD_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useGlide } from '@/features/trade-scenes/hooks/use-glide'
import { BuildSwitchEnd } from '@/features/trade-scenes/ui/components/build-switch/build-switch-end'
import { BuildSwitchLozenge } from '@/features/trade-scenes/ui/components/build-switch/build-switch-lozenge'
import { BuildSwitchPill } from '@/features/trade-scenes/ui/components/build-switch/build-switch-pill'
import { BuildSwitchSpotlight } from '@/features/trade-scenes/ui/components/build-switch/build-switch-spotlight'
import { BuildSwitchTabs } from '@/features/trade-scenes/ui/components/build-switch/build-switch-tabs'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

type Build = TradeSceneInputs['view']

interface BuildSwitchProps {
  compact: boolean
}

interface Span {
  x: number
  width: number
}

interface SetMeasure {
  width: number
  // From the set's own left edge.
  tabs: Partial<Record<PanelTab, Span>>
}

interface Measure {
  pad: number
  ends: Record<Build, number>
  sets: Record<Build, SetMeasure>
}

// Read without the transforms that move things, so a measure taken mid-switch is the same as one taken at rest.
function measure(bar: HTMLElement): Measure {
  const widthOf = (selector: string) => bar.querySelector(selector)?.getBoundingClientRect().width ?? 0
  const setOf = (build: Build): SetMeasure => {
    const set = bar.querySelector(`[data-build-tabs="${build}"]`)
    const box = set?.getBoundingClientRect()
    const buttons = set?.querySelectorAll('[role="tab"]') ?? []
    const tabs: SetMeasure['tabs'] = {}
    BUILD_TABS[build].forEach((tab, index) => {
      const r = buttons[index]?.getBoundingClientRect()
      if (r && box) {
        tabs[tab] = { x: r.left - box.left, width: r.width }
      }
    })
    return { width: box?.width ?? 0, tabs }
  }
  return {
    pad: Number.parseFloat(getComputedStyle(bar).paddingLeft),
    ends: { existing: widthOf('[data-build-end="existing"]'), proposed: widthOf('[data-build-end="proposed"]') },
    sets: { existing: setOf('existing'), proposed: setOf('proposed') },
  }
}

// The middle is laid out at the wider set's width for good, and the open set sits centred in it. A narrower set leaves
// `slack` either side, which the ends close over and the bar's clip trims, so the bar's box never resizes.
function geometryOf(m: Measure, view: Build, selected: PanelTab | null) {
  const middle = Math.max(m.sets.existing.width, m.sets.proposed.width)
  const width = barWidthOf(m)
  const rest = { existing: (middle - m.sets.existing.width) / 2, proposed: (middle - m.sets.proposed.width) / 2 }
  const slack = rest[view]
  const middleLeft = m.pad + m.ends.existing
  const spotlight = view === 'existing'
    ? { from: m.pad + slack, to: middleLeft + middle - slack }
    : { from: middleLeft + slack, to: width - m.pad - slack }
  const tab = selected === null ? undefined : m.sets[view].tabs[selected]
  const lozenge = tab ? { from: middleLeft + slack + tab.x, to: middleLeft + slack + tab.x + tab.width } : null
  return { middle, width, rest, slack, spotlight, lozenge }
}

function barWidthOf(m: Measure): number {
  return 2 * m.pad + m.ends.existing + Math.max(m.sets.existing.width, m.sets.proposed.width) + m.ends.proposed
}

export function BuildSwitch({ compact: compactForShape }: BuildSwitchProps) {
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  const { tab, pressTab, pressBuild } = usePanelTabs()
  const { area, shape, stage } = useSceneVisibleArea()
  const barRef = useRef<HTMLDivElement>(null)
  const [measured, setMeasured] = useState<Measure | null>(null)
  // A landscape stage can still be too slim beside the open card (an iPad with the app nav open), so the full bar's
  // last measured width decides too; folding the card makes room for it again.
  const [fullWidth, setFullWidth] = useState<number | null>(null)
  const roomBesideCard = stage.width - area.left - 2 * SCENE_LAYOUT.card.gap
  const compact = compactForShape || (fullWidth !== null && fullWidth > roomBesideCard)
  const selected = zoomed ? null : tab

  // Both sets are measured once laid out, and again when the fonts land, since a late font changes every width.
  useLayoutEffect(() => {
    const bar = barRef.current
    if (bar === null) {
      return
    }
    let live = true
    const take = () => {
      if (live) {
        const next = measure(bar)
        // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- read off the laid-out buttons, before paint
        setMeasured(next)
        if (!compact) {
          // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- read off the laid-out buttons, before paint
          setFullWidth(barWidthOf(next))
        }
      }
    }
    take()
    void document.fonts.ready.then(take)
    return () => {
      live = false
    }
  }, [compact])

  const geometry = measured && geometryOf(measured, view, selected)

  // Centred over the scene the card and dock leave uncovered, but never under the card: a narrow stage's visible area
  // can be slimmer than the bar.
  const { card, buildSwitch } = SCENE_LAYOUT
  const half = geometry ? geometry.width / 2 - geometry.slack : 0
  // Over a bottom card the dock starts below the bar, so only beside the scene does it narrow the bar's span.
  const centred = (area.left - (shape === 'portrait' ? 0 : area.right)) / 2
  const clearOfCard = area.left + card.gap + half - stage.width / 2
  const x = Math.min(Math.max(centred, clearOfCard), stage.width / 2 - card.gap - half)

  const shift = useGlide(geometry && x)
  const slack = useGlide(geometry && geometry.slack)
  // A bar measured at no width (laid out hidden) keeps its shadow whole rather than scaling by NaN.
  const shadowScale = useGlide(geometry && (geometry.width > 0 ? 1 - (2 * geometry.slack) / geometry.width : 1))
  const closeIn = useTransform(slack, value => -value)
  const barClip = useMotionTemplate`inset(0px ${slack}px 0px ${slack}px round 999px)`
  // Open above and below, so the tabs' hit areas still reach 44 px past the middle.
  const middleClip = useMotionTemplate`inset(-8px ${slack}px -8px ${slack}px)`

  return (
    // The box stays as wide as the widest the bar gets, so only what the clip shows takes a tap.
    <motion.div className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2" style={{ top: buildSwitch.top, x: shift }}>
      {/* The bar's shadow is the one part left unclipped, so it is drawn beneath and narrowed by scale: soft, it reads the same. */}
      <motion.span aria-hidden className="absolute inset-0 rounded-full shadow-lg" style={{ scaleX: shadowScale }} />
      <motion.div
        ref={barRef}
        role="group"
        aria-label={BUILD_SWITCH_COPY.label}
        data-build-switch
        style={{ height: buildSwitch.height, clipPath: barClip }}
        className="pointer-events-auto relative flex items-center rounded-full bg-card p-1.25"
      >
        {/* The fill keeps the shadow token for its inner top light; its drop falls outside the clip. */}
        <BuildSwitchPill clipPath={barClip} edgeClassName="bg-border" fillClassName="rounded-full bg-(--card) shadow-lg" />
        {geometry && <BuildSwitchSpotlight view={view} from={geometry.spotlight.from} to={geometry.spotlight.to} barWidth={geometry.width} />}
        {geometry && <BuildSwitchLozenge view={view} span={geometry.lozenge} barWidth={geometry.width} />}
        <BuildSwitchEnd build="existing" pressed={view === 'existing'} compact={compact} x={slack} onPress={() => pressBuild('existing')} />
        <motion.div data-build-middle className="relative h-9.5 shrink-0" style={{ width: geometry?.middle, clipPath: middleClip }}>
          <BuildSwitchTabs build="existing" open={view === 'existing'} rest={geometry && geometry.rest.existing} selected={selected} compact={compact} onPress={pressTab} />
          <BuildSwitchTabs build="proposed" open={view === 'proposed'} rest={geometry && geometry.rest.proposed} selected={selected} compact={compact} onPress={pressTab} />
        </motion.div>
        <BuildSwitchEnd build="proposed" pressed={view === 'proposed'} compact={compact} x={closeIn} onPress={() => pressBuild('proposed')} />
      </motion.div>
    </motion.div>
  )
}

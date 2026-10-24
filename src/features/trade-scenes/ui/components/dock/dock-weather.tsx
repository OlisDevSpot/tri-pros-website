'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Weather } from '@/shared/modules/construction/core/types'

import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'

import { DOCK_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_WEATHERS } from '@/features/trade-scenes/constants/scene-controls'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { WeatherTile } from '@/features/trade-scenes/ui/components/dock/weather-tile'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

const WEATHER_KEYS = SCENE_WEATHERS.map(weather => SCENE_SHORTCUT_KEYS[weather])

interface DockWeatherProps {
  // A portrait stage has no height for four tiles, so they wait in a tray beside one button.
  folded: boolean
}

export function DockWeather({ folded }: DockWeatherProps) {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const trayId = useId()
  const currentId = useId()
  const reduceMotion = useReducedMotion()

  // A touch anywhere else puts the tray away, as it would a menu; the tiles stay one tap each.
  useEffect(() => {
    if (!open) {
      return
    }
    function onPointerDown(event: PointerEvent) {
      if (!(event.target instanceof Node) || !rootRef.current?.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // The tile goes with the tray, so focus returns to the button instead of falling to the page.
  function putAway() {
    setOpen(false)
    openerRef.current?.focus()
  }

  function tiles(onPicked?: () => void) {
    return SCENE_WEATHERS.map((option: Weather) => (
      <WeatherTile
        key={option}
        weather={option}
        keyLabel={SCENE_SHORTCUT_KEYS[option]}
        aria-pressed={option === weather}
        aria-keyshortcuts={SCENE_SHORTCUT_KEYS[option]}
        onClick={() => {
          inputs.setState({ weather: option })
          onPicked?.()
        }}
      />
    ))
  }

  if (!folded) {
    return <div role="group" aria-label={DOCK_COPY.weather} className="grid gap-1.5">{tiles()}</div>
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault()
          putAway()
        }
      }}
    >
      <WeatherTile
        ref={openerRef}
        weather={weather}
        label={DOCK_COPY.weather}
        keyLabel={`${WEATHER_KEYS[0]}–${WEATHER_KEYS.at(-1)}`}
        aria-expanded={open}
        aria-controls={open ? trayId : undefined}
        aria-describedby={currentId}
        aria-keyshortcuts={WEATHER_KEYS.join(' ')}
        onClick={() => setOpen(!open)}
      />
      <span id={currentId} className="sr-only">{WEATHER_LABELS[weather]}</span>
      {open && (
        <motion.div
          id={trayId}
          role="group"
          aria-label={DOCK_COPY.weather}
          initial={reduceMotion ? false : { opacity: 0, x: 4, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          // A tray is a quick reveal under the finger, not a move of the scene, so it runs shorter than the scene's timing.
          transition={{ ...SCENE_MOTION.transition, duration: 0.2 }}
          // Beside the strip, clear of its padding and edge; it opens from the button it belongs to.
          className="absolute top-0 right-[calc(100%+0.9375rem)] grid w-max origin-top-right grid-cols-2 gap-1.5 rounded-[14px] border bg-popover p-1.5 shadow-lg"
        >
          {tiles(putAway)}
        </motion.div>
      )}
    </div>
  )
}

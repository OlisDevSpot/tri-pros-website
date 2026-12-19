'use client'

import { useId } from 'react'

import { useScrollEdgeFade } from '@/features/proposal-flow/hooks/use-scroll-edge-fade'
import { RollingFigure } from '@/features/proposal-flow/ui/components/proposal/rolling-figure'
import { Label } from '@/shared/components/ui/label'
import { Slider } from '@/shared/components/ui/slider'
import { CASH_DOWN_PRESET_PERCENTS } from '@/shared/modules/proposals/core/constants/financing'
import { getCashDownPreset, nearestStopIndex } from '@/shared/modules/proposals/core/lib/financials'

interface Props {
  cash: number
  deposit: number
  finalTcp: number
  stops: number[]
  disabled: boolean
  cents: boolean
  format: (value: number) => string
  onChange: (value: number) => void
}

export function CashDownControl({ cash, deposit, finalTcp, stops, disabled, cents, format, onChange }: Props) {
  const labelId = useId()
  const sliderId = useId()
  const rowRef = useScrollEdgeFade<HTMLDivElement>(44)
  const chips = [
    { key: 'deposit', label: 'Deposit', badge: null, value: deposit, off: false },
    ...CASH_DOWN_PRESET_PERCENTS.map((percent) => {
      const preset = getCashDownPreset(percent, finalTcp, stops)
      return { key: String(percent), label: format(preset.value), badge: `${percent}%`, value: preset.value, off: preset.disabled }
    }),
  ]

  return (
    <div className="grid gap-2 border-t border-border py-4">
      <div className="flex items-baseline justify-between gap-3">
        <Label id={labelId} htmlFor={sliderId} className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">Cash down</Label>
        <RollingFigure value={cash} cents={cents} className="text-xl leading-none font-semibold" />
      </div>
      {/* The row runs to the card's edges and is padded back in, with scroll padding to match, so the first button
          rests on the card's padding and a snap can never pull it to the edge. */}
      <div
        ref={rowRef}
        role="group"
        aria-label="Quick cash down"
        className="-mx-5 flex snap-x snap-proximity scroll-px-5 gap-2 overflow-x-auto [mask-image:linear-gradient(90deg,transparent,#000_var(--fade-start,0px),#000_calc(100%_-_var(--fade-end,0px)),transparent)] px-5 pt-2.5 pb-1 [scrollbar-width:none]"
      >
        {chips.map(chip => (
          <button
            key={chip.key}
            type="button"
            // A preset that snaps to the deposit stop leaves the Deposit chip as the one pressed.
            aria-pressed={chip.value === cash && (chip.key === 'deposit' || chip.value !== deposit)}
            disabled={disabled || chip.off}
            onClick={() => onChange(chip.value)}
            className="group/chip relative min-h-11 flex-none snap-start rounded-xl border border-border-strong bg-card px-4 text-base font-bold tabular-nums transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-card aria-pressed:border-primary/45 aria-pressed:bg-row-selected aria-pressed:text-primary"
          >
            {chip.label}
            {chip.badge && (
              <span className="absolute -top-2.25 -right-1.5 rounded-full border border-border-strong bg-muted px-1.5 py-1 text-xs leading-none font-bold text-muted-foreground group-aria-pressed/chip:border-primary group-aria-pressed/chip:bg-primary group-aria-pressed/chip:text-primary-foreground">
                {chip.badge}
              </span>
            )}
          </button>
        ))}
      </div>
      {stops.length > 1 && (
        <>
          <Slider
            className="h-11"
            min={0}
            max={stops.length - 1}
            step={1}
            value={[nearestStopIndex(cash, stops)]}
            disabled={disabled}
            onValueChange={([i]) => onChange(stops[i ?? 0]!)}
            thumbProps={{ 'id': sliderId, 'aria-labelledby': labelId, 'aria-valuetext': format(cash), 'className': 'size-5' }}
          />
          <div className="-mt-0.5 flex justify-between text-xs font-bold tabular-nums text-muted-foreground">
            <span>{`${format(deposit)} deposit`}</span>
            <span>{format(stops.at(-1)!)}</span>
          </div>
        </>
      )}
    </div>
  )
}

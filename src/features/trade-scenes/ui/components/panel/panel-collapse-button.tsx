'use client'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_COLLAPSE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { Button } from '@/shared/components/ui/button'

interface PanelCollapseButtonProps {
  direction: 'collapse' | 'expand'
}

// Only beside the scene: stacked under it there is no side to fold the panel to.
export function PanelCollapseButton({ direction }: PanelCollapseButtonProps) {
  const [, setCollapsed] = usePanelCollapsed()
  const Icon = PANEL_COLLAPSE_ICONS[direction]
  const label = PANEL_COPY[direction]
  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={label}
      title={label}
      className="hidden size-11 @[47rem]/trade-scene:inline-flex"
      onClick={() => setCollapsed(direction === 'collapse')}
    >
      <Icon aria-hidden />
    </Button>
  )
}

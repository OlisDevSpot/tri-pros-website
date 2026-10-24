// Where focus goes when the card folds or unfolds. The side that goes inert would drop focus to nothing, and a key
// pressed next must still reach the stage.

export function foldFocusTarget(stage: Element | null): HTMLElement | null {
  return stage?.querySelector<HTMLElement>('[data-panel-knob]') ?? null
}

export function unfoldFocusTarget(stage: Element | null): HTMLElement | null {
  const openTab = stage?.querySelector<HTMLElement>('[data-build-switch] [role="tab"][aria-selected="true"]')
  const openEnd = stage?.querySelector<HTMLElement>('[data-build-switch] [aria-pressed="true"]')
  return openTab ?? openEnd ?? null
}

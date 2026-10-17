import type { TradeSceneInputs } from '@/features/trade-scenes/types'

// Every input that changes what the home is living through wakes it; the camera, the peel, the thermal camera and the look
// only redraw. A string, so a store write that changes none of these selects an equal value and re-renders nothing.
export function sceneBurstKey(state: TradeSceneInputs): string {
  return JSON.stringify([state.view, state.weather, state.climate, state.proposedScopeIds, state.addOns, state.household, state.property])
}

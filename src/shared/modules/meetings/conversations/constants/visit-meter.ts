export const visitMeterSignals = ['texted', 'opened', 'confirmed'] as const
export type VisitMeterSignal = (typeof visitMeterSignals)[number]

export const visitTextedStates = ['not_sent', 'sending', 'delivered', 'failed'] as const
export type VisitTextedState = (typeof visitTextedStates)[number]

export const visitSheetTabs = ['sequence', 'conversation'] as const
export type VisitSheetTab = (typeof visitSheetTabs)[number]

export const VISIT_METER_SIGNAL_LABELS: Record<VisitMeterSignal, string> = {
  texted: 'Texted',
  opened: 'Opened page',
  confirmed: 'Confirmed',
}

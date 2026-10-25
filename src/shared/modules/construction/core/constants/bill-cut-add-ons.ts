export const BILL_CUT_ADD_ON_IDS = ['ducts'] as const
export type BillCutAddOnId = typeof BILL_CUT_ADD_ON_IDS[number]

export const BILL_CUT_ADD_ON_LABELS = { ducts: 'Ducts' } as const satisfies Record<BillCutAddOnId, string>

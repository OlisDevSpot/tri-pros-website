import type { Assembly } from '@/shared/modules/construction/core/types'

// Components, not layers, set in the roof-attic shell: the stress case for the model (no resolver branch).
export const HVAC_ATTIC = {
  id: 'hvac-attic',
  trades: ['hvac'],
  modes: { normal: 'thermal', summer: 'thermal', winter: 'thermal' },
  appliesTo: property => property.hvacType === null || property.hvacType === 'central' || property.hvacType === 'package-unit',
  parts: [
    { id: 'air-handler', group: 'equipment', role: 'equipment', materials: {
      'furnace-coil': { copy: { label: 'Furnace and coil', detail: 'Heats and cools the air the ducts carry.' }, conditionCopy: { worn: { label: 'Aging furnace and coil', detail: 'Older equipment burns more for the same comfort.' } } },
      'high-efficiency': { copy: { label: 'High-efficiency air handler', detail: 'Uses less energy to move and condition air.' } },
    } },
    { id: 'duct-runs', group: 'ducts', role: 'seal', materials: {
      'leaky-flex': { copy: { label: 'Original ducts', detail: 'Crushed and leaking runs that dump cooled air into the hot attic.' }, thermal: { rValue: 4 } },
      'sealed-insulated': { copy: { label: 'Sealed, insulated ducts', detail: 'New runs sealed at every joint and wrapped against the attic heat.' }, thermal: { rValue: 8 } },
    } },
    { id: 'refrigerant-lines', group: 'equipment', role: 'equipment', materials: { copper: { copy: { label: 'Refrigerant lines', detail: 'Carry refrigerant between the coil and the condenser.' } } } },
    { id: 'condenser', group: 'equipment', role: 'equipment', materials: {
      'standard-seer': { copy: { label: 'Condenser', detail: 'The outdoor unit.' }, conditionCopy: { worn: { label: 'Aging condenser', detail: 'An older, lower-efficiency outdoor unit.' } } },
      'high-seer': { copy: { label: 'High-efficiency condenser', detail: 'A high-SEER outdoor unit that uses less energy to cool.' } },
    } },
  ],
} as const satisfies Assembly

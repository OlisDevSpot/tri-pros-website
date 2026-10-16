import type { ScopeInstall } from '@/shared/modules/construction/core/types'

const SHINGLE_ROOF = [
  { part: 'covering', material: 'shingle', swapsWith: { 'cool-roof': 'cool-shingle' } },
  { part: 'underlayment', material: 'synthetic' },
  { part: 'ice-and-water', material: 'membrane' },
  { part: 'drip-edge', material: 'metal' },
  { part: 'ridge-vent', material: 'vent' },
] as const

// Tile has no cool version on offer, so a tile reset never swaps.
const TILE_ROOF = [
  { part: 'covering', material: 'tile' },
  { part: 'underlayment', material: 'synthetic' },
  { part: 'ice-and-water', material: 'membrane' },
  { part: 'drip-edge', material: 'metal' },
] as const

export const SCOPE_INSTALLS: Partial<Record<string, ScopeInstall>> = {
  '32f0ca1b-548b-804e-9fa1-f5009c68668e': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: [{ part: 'covering', material: 'shingle', swapsWith: { 'cool-roof': 'cool-shingle' } }] }, // Roof overlay
  '31a0ca1b-548b-8013-9ad6-fbb929ef9b06': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: [{ part: 'covering', material: 'membrane', swapsWith: { 'cool-roof': 'cool-membrane' } }] }, // Roof torch down
  'bd60ca1b-548b-821d-bd96-011624aa0fbb': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: SHINGLE_ROOF }, // Roof tear-off
  'a2c0ca1b-548b-8296-a58d-01b88fb83405': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: [{ part: 'deck', material: 'plywood' }] }, // Roof redeck
  '90d0ca1b-548b-82da-96b5-81a9f501bcce': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: TILE_ROOF }, // Roof tile reset
  '0e90ca1b-548b-8388-8bae-81bd2bb61e4b': { assembly: 'roof-attic', trade: 'roof-and-gutters', installs: [{ part: 'gutter', material: 'aluminum' }] }, // Gutters installation
  '32f0ca1b-548b-80da-a907-ee6613d8d94e': { assembly: 'roof-attic', trade: 'attic-and-basement', installs: [{ part: 'air-sealing', material: 'sealed' }] }, // Air-leak sealing
  'a5f0ca1b-548b-838a-89da-8134c5bfc738': { assembly: 'roof-attic', trade: 'attic-and-basement', installs: [{ part: 'attic-insulation', material: 'blown-r38' }] }, // Attic insulation replacement
  '6d70ca1b-548b-835e-a8be-017c9038ac42': { assembly: 'roof-attic', trade: 'attic-and-basement', installs: [{ part: 'attic-insulation', material: 'blown-r38' }] }, // Attic insulation top-off
  'c050ca1b-548b-825d-b707-01aff56ca25d': { assembly: 'roof-attic', trade: 'attic-and-basement', installs: [{ part: 'radiant-barrier', material: 'foil' }] }, // Radiant barrier installation
}

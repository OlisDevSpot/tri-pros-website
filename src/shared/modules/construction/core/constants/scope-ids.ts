export const SCOPE_IDS = {
  roofOverlay: '32f0ca1b-548b-804e-9fa1-f5009c68668e',
  roofTorchDown: '31a0ca1b-548b-8013-9ad6-fbb929ef9b06',
  roofTearOff: 'bd60ca1b-548b-821d-bd96-011624aa0fbb',
  roofRedeck: 'a2c0ca1b-548b-8296-a58d-01b88fb83405',
  roofTileReset: '90d0ca1b-548b-82da-96b5-81a9f501bcce',
  gutters: '0e90ca1b-548b-8388-8bae-81bd2bb61e4b',
  airSealing: '32f0ca1b-548b-80da-a907-ee6613d8d94e',
  atticInsulationReplacement: 'a5f0ca1b-548b-838a-89da-8134c5bfc738',
  atticInsulationTopOff: '6d70ca1b-548b-835e-a8be-017c9038ac42',
  radiantBarrier: 'c050ca1b-548b-825d-b707-01aff56ca25d',
} as const

export type ScopeId = (typeof SCOPE_IDS)[keyof typeof SCOPE_IDS]

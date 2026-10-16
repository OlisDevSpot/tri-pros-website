export const NOT_DRAWN: Partial<Record<string, true>> = {
  '31b0ca1b-548b-8045-8302-d14e7f922de1': true, // Roof tune up service — a service visit, no part is replaced
  '31a0ca1b-548b-80ff-8692-e1db91818a7a': true, // Roof torch down (repair) — a patch repair, the covering is not replaced
  '31a0ca1b-548b-802c-917c-d7252224c617': true, // Roof tear-off shingles (repair) — a partial repair, the covering is not replaced
  '3190ca1b-548b-80e7-9863-f892fbfb6108': true, // Tile roof reset (repair) — a partial repair, the covering is not replaced
  '8860ca1b-548b-83c5-adb1-01edfc5be0fc': true, // Fascia board replacement — the assembly has no fascia part
  'e050ca1b-548b-8263-8634-01293821c390': true, // Attic fan installation — the assembly has no fan part
}

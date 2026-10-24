// Every dock control is one of these 64 × 58 tiles, so the strip reads as one column whatever each one holds. A
// picked tile keeps its fill under the pointer: the compound variant outranks the plain hover.
export const DOCK_BUTTON_CLASS = 'group/dock relative grid min-h-14.5 w-16 place-content-center justify-items-center gap-1 rounded-[10px] px-1.5 py-px text-xs leading-4 font-bold text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-expanded:bg-control-selected aria-expanded:text-foreground aria-expanded:hover:bg-control-selected aria-pressed:bg-control-selected aria-pressed:text-foreground aria-pressed:hover:bg-control-selected'

// The stills are tall and the house a band across their middle, so a thumbnail closes in on its roof and walls, where
// the light of each weather shows.
export const DOCK_THUMB_CROP = 'object-cover object-[50%_52%] scale-[1.8]'

// The type ramp stops at 12 px and Tailwind's steps, and weights at 700, so the studies' 13 px and 800 land on text-sm and
// font-bold, and their 10.5 to 12.5 px labels on text-xs.
export const CONTROLS_CLASSES = {
  // The 34 px chip reaches 42 px past its edge, so a wrapped row keeps its targets without growing its rhythm.
  chip: 'relative inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-input-background px-2.75 text-sm font-bold whitespace-nowrap text-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-1 hover:border-border-strong pressed:brightness-90 focus-visible:ring-[3px] focus-visible:ring-ring/50',
  chipOn: 'border-border-strong bg-muted',
  chipAdd: 'border-dashed bg-transparent text-muted-foreground hover:text-foreground',
  chipMiss: 'border-status-attention-dot/60',
  // Radix marks a chip whose menu is open; the chip's own `open` sets the same mark.
  chipOpen: 'data-[state=open]:border-primary data-[state=open]:ring-1 data-[state=open]:ring-primary data-[state=open]:ring-inset',
  menu: 'z-40 grid max-w-80 min-w-52.5 gap-px rounded-xl border border-border-strong bg-popover p-1.5 text-popover-foreground shadow-2xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 duration-140 ease-out motion-reduce:animate-none',
  menuHeader: 'px-2.5 pt-1.5 pb-1 text-xs font-bold tracking-[.14em] text-muted-foreground uppercase',
  menuItem: 'relative flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-left font-bold',
  // A transparent radio over the drawn row, as the wear dots are drawn: the row keeps its check and label as plain elements.
  menuRadio: 'absolute inset-0 aspect-auto size-auto cursor-pointer rounded-lg border-0 bg-transparent shadow-none hover:bg-hover pressed:bg-press *:data-[slot=radio-group-indicator]:hidden',
  menuSeparator: 'mx-0.5 my-1 h-px bg-border-strong',
  menuRow: 'flex flex-wrap items-center gap-2 px-2.5 py-1.5',
  pill: 'inline-flex flex-wrap gap-0.5 self-start justify-self-start rounded-full border border-border bg-(--card) p-0.75',
  // The 34 px option reaches 42 px past its edge, as the chip does.
  pillItem: 'relative h-auto min-h-8.5 min-w-0 flex-none rounded-full px-3.25 py-1.5 text-sm font-bold text-muted-foreground after:absolute after:inset-x-0 after:-inset-y-1 first:rounded-full last:rounded-full data-[state=off]:hover:text-foreground data-[state=on]:bg-muted data-[state=on]:text-foreground data-[state=on]:ring-1 data-[state=on]:ring-border-strong data-[state=on]:ring-inset',
  tile: 'grid size-10.5 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-4',
  closeButton: 'ml-auto grid size-10.5 shrink-0 cursor-pointer place-items-center rounded-xl bg-muted text-muted-foreground outline-none hover:text-foreground pressed:brightness-90 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4',
  capsLabel: 'text-xs font-bold tracking-[.12em] text-muted-foreground uppercase',
  tag: 'rounded-full border border-border px-2 py-0.5 text-xs font-bold tracking-[.08em] whitespace-nowrap text-muted-foreground uppercase',
  tagProposed: 'border-primary bg-primary text-primary-foreground',
  field: 'flex h-11 min-w-0 items-center gap-2.5 rounded-xl border border-input bg-input-background pr-1.5 pl-3 text-muted-foreground focus-within:border-border-strong focus-within:ring-[3px] focus-within:ring-primary/18',
} as const

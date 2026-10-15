'use client'

import type { ReactNode } from 'react'

import type { QuickMenuGroup, QuickMessage } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { SettingsIcon } from 'lucide-react'

import { Command, CommandGroup, CommandItem, CommandList, CommandSeparator } from '@/shared/components/ui/command'
import { Popover, PopoverAnchor, PopoverContent } from '@/shared/components/ui/popover'
import { QUICK_MENU_MANAGE_VALUE } from '@/shared/modules/voip/quick-messages/constants/quick-menu'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessageMenuProps<TVars> {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: QuickMenuGroup[]
  /** For the one-line preview under each item, in `[Field]` words. */
  tokens: readonly MergeToken<TVars>[]
  activeCommand: string | null
  onActiveCommandChange: (command: string) => void
  onPick: (message: QuickMessage) => void
  onManage: () => void
  /** The reply box the menu opens above. Focus stays there, so typing keeps filtering and the arrow keys come from it. */
  children: ReactNode
}

export function QuickMessageMenu<TVars>({ open, onOpenChange, groups, tokens, activeCommand, onActiveCommandChange, onPick, onManage, children }: QuickMessageMenuProps<TVars>) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>{children}</PopoverAnchor>
      <PopoverContent
        side="top"
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
        onOpenAutoFocus={event => event.preventDefault()}
        onCloseAutoFocus={event => event.preventDefault()}
      >
        <Command shouldFilter={false} value={activeCommand ?? ''} onValueChange={onActiveCommandChange}>
          <CommandList>
            {groups.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No quick message matches.</p>}
            {groups.map(group => (
              <CommandGroup key={group.groupName} heading={group.groupName}>
                {group.items.map(({ message, disabledReason }) => (
                  <CommandItem
                    key={message.id}
                    value={message.command}
                    disabled={disabledReason !== null}
                    onSelect={() => onPick(message)}
                    className="flex-col items-start gap-0.5"
                  >
                    <span className="flex w-full items-baseline gap-2">
                      <span className="font-medium">{`/${message.command}`}</span>
                      <span className="min-w-0 flex-1 truncate">{message.name}</span>
                      {disabledReason && <span className="shrink-0 text-xs text-muted-foreground">{disabledReason}</span>}
                    </span>
                    <span className="w-full truncate text-xs text-muted-foreground">{toFieldLabels(message.body, tokens)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
            <CommandSeparator />
            <CommandGroup>
              <CommandItem value={QUICK_MENU_MANAGE_VALUE} onSelect={onManage}>
                <SettingsIcon />
                Manage quick messages…
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

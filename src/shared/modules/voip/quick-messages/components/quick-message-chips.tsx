import type { QuickMessage } from '@/shared/modules/voip/quick-messages/types'

import { Button } from '@/shared/components/ui/button'

interface QuickMessageChipsProps {
  chips: QuickMessage[]
  onPick: (message: QuickMessage) => void
  onManage: () => void
}

export function QuickMessageChips({ chips, onPick, onManage }: QuickMessageChipsProps) {
  return (
    <div role="toolbar" aria-label="Quick messages" className="flex gap-1.5 overflow-x-auto scrollbar-none">
      {chips.map(message => (
        <Button key={message.id} type="button" size="sm" variant="outline" className="h-7 shrink-0 rounded-full px-3 text-xs" onClick={() => onPick(message)}>
          {message.name}
        </Button>
      ))}
      <Button type="button" size="sm" variant="ghost" className="h-7 shrink-0 rounded-full px-3 text-xs" onClick={onManage}>
        Manage…
      </Button>
    </div>
  )
}

import Link from 'next/link'

import { Button } from '@/shared/components/ui/button'
import { ROOTS } from '@/shared/config/roots'

interface OfficeTvMessageProps {
  title: string
  body?: string
  action?: boolean
}

export function OfficeTvMessage({ title, body, action }: OfficeTvMessageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {body && <p className="max-w-xl text-lg text-muted-foreground">{body}</p>}
      {action && (
        <Button asChild>
          <Link href={ROOTS.dashboard.root}>Back to the dashboard</Link>
        </Button>
      )}
    </main>
  )
}

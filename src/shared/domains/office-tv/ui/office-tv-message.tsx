import Link from 'next/link'

import { Button } from '@/shared/components/ui/button'

interface OfficeTvMessageProps {
  title: string
  body?: string
  action?: { href: string, label: string }
}

export function OfficeTvMessage({ title, body, action }: OfficeTvMessageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {body && <p className="max-w-xl text-lg text-muted-foreground">{body}</p>}
      {action && (
        <Button asChild>
          {/* A prefetch would run the leave route, which clears the cookie. */}
          <Link href={action.href} prefetch={false}>{action.label}</Link>
        </Button>
      )}
    </main>
  )
}

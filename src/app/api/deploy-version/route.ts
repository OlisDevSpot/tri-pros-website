import { NextResponse } from 'next/server'
import env from '@/shared/config/server-env'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(
    { sha: env.VERCEL_GIT_COMMIT_SHA ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

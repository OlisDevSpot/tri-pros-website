import type { NextRequest } from 'next/server'

import { NextResponse } from 'next/server'

import { ROOTS } from '@/shared/config/roots'
import { auth } from '@/shared/domains/auth/server'
import { OFFICE_TV_COOKIE, OFFICE_TV_SENT_COOKIE } from '@/shared/domains/office-tv/constants/office-tv'
import { isOfficeTv } from '@/shared/domains/permissions/lib/is-office-tv'
import { getRequestActor } from '@/shared/domains/permissions/server/get-request-actor'

export async function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL(ROOTS.dashboard.root, request.url))
  response.cookies.set(OFFICE_TV_COOKIE, '', { maxAge: 0, path: '/' })
  response.cookies.set(OFFICE_TV_SENT_COOKIE, '', { maxAge: 0, path: '/' })

  // Without the sign-out, /dashboard would send the Office TV account straight back into TV mode.
  if (isOfficeTv((await getRequestActor()).actor)) {
    const signOut = await auth.api.signOut({ headers: request.headers, asResponse: true })
    for (const cookie of signOut.headers.getSetCookie()) {
      response.headers.append('set-cookie', cookie)
    }
  }
  return response
}

import type { Actor } from '../actor'
import type { Permission } from '../types'
import type { BetterAuthSession } from '@/shared/domains/auth/server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ROOTS } from '@/shared/config/roots'
import { OFFICE_TV_HOME_REFUSED_PARAM, OFFICE_TV_HOME_REFUSED_VALUE, OFFICE_TV_SENT_COOKIE } from '@/shared/domains/office-tv/constants/office-tv'

import { getRequestActor } from '../server/get-request-actor'
import { isOfficeTv } from './is-office-tv'

export type DashboardAuthState
  = | { status: 'unauthenticated' }
    | { status: 'authenticated', session: BetterAuthSession, actor: Actor }

interface Options {
  /** A page that also admits an actor who cannot enter the dashboard, such as the Office TV account on analytics. */
  admit?: Permission
}

export async function protectDashboardPage(options?: Options): Promise<DashboardAuthState> {
  const { session, actor } = await getRequestActor()

  // A logged-out agent may land here: the layout shows a sign-in prompt, so no redirect.
  if (!session) {
    return { status: 'unauthenticated' }
  }

  // Signed in but not internal: they do not belong in the dashboard.
  if (actor.ability.cannot('access', 'Dashboard')) {
    if (options?.admit && actor.ability.can(...options.admit)) {
      return { status: 'authenticated', session, actor }
    }
    if (isOfficeTv(actor)) {
      // A page cannot read its own path, so a recent send from the Office TV entry page stands in for a loop guard.
      const justSent = (await cookies()).get(OFFICE_TV_SENT_COOKIE) !== undefined
      redirect(justSent ? `${ROOTS.officeTv.root()}?${OFFICE_TV_HOME_REFUSED_PARAM}=${OFFICE_TV_HOME_REFUSED_VALUE}` : ROOTS.officeTv.root())
    }
    redirect('/')
  }

  return { status: 'authenticated', session, actor }
}

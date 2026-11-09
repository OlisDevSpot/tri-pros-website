import type { Metadata } from 'next'

import { ROOTS } from '@/shared/config/roots'
import { OFFICE_TV_HOME_REFUSED_PARAM, OFFICE_TV_HOME_REFUSED_VALUE } from '@/shared/domains/office-tv/constants/office-tv'
import { OfficeTvEnter } from '@/shared/domains/office-tv/ui/office-tv-enter'
import { OfficeTvMessage } from '@/shared/domains/office-tv/ui/office-tv-message'
import { OfficeTvPairing } from '@/shared/domains/office-tv/ui/office-tv-pairing'
import { isOfficeTv } from '@/shared/domains/permissions/lib/is-office-tv'
import { getRequestActor } from '@/shared/domains/permissions/server/get-request-actor'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Office TV',
  robots: { index: false },
}

export default async function OfficeTvPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ session, actor }, params] = await Promise.all([getRequestActor(), searchParams])

  if (!session) {
    return <OfficeTvPairing />
  }
  if (isOfficeTv(actor)) {
    return params[OFFICE_TV_HOME_REFUSED_PARAM] === OFFICE_TV_HOME_REFUSED_VALUE
      ? <OfficeTvMessage title="This TV can't open its home page" action={{ href: ROOTS.dashboard.root, label: 'Back to the dashboard' }} />
      : <OfficeTvEnter />
  }
  return (
    <OfficeTvMessage
      title="Office TVs only"
      body={`This page is for the Office TVs. You're signed in as ${session.user.name}.`}
      action={{ href: ROOTS.officeTv.leave(), label: 'Leave TV mode and go to the dashboard' }}
    />
  )
}

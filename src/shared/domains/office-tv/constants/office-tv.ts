import { ROOTS } from '@/shared/config/roots'

/** The device-authorization client id the Office TV pairs as; the token endpoint only mints sessions for it. */
export const OFFICE_TV_CLIENT_ID = 'tpr-office-tv'

/** Marks a browser as TV mode. A TV is never signed out, so it outlives a year of reboots. */
export const OFFICE_TV_COOKIE = 'office_tv'

export const OFFICE_TV_COOKIE_MAX_AGE = 60 * 60 * 24 * 400

/** Set right before the entry page sends the TV home. It only has to outlive that one redirect, so a stray URL later is not mistaken for a loop. */
export const OFFICE_TV_SENT_COOKIE = 'office_tv_sent'

export const OFFICE_TV_SENT_COOKIE_MAX_AGE = 30

export const OFFICE_TV_HOME = ROOTS.dashboard.analytics()

/** Query param the entry page reads to show that TV home refused the TV. */
export const OFFICE_TV_HOME_REFUSED_PARAM = 'error'

export const OFFICE_TV_HOME_REFUSED_VALUE = 'home'

/** Polled to notice a new deploy; a path, not a ROOTS entry, because it is an API route no page links to. */
export const DEPLOY_VERSION_PATH = '/api/deploy-version'

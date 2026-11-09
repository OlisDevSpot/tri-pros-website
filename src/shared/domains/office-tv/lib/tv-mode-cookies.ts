import {
  OFFICE_TV_COOKIE,
  OFFICE_TV_COOKIE_MAX_AGE,
  OFFICE_TV_HOME,
  OFFICE_TV_SENT_COOKIE,
  OFFICE_TV_SENT_COOKIE_MAX_AGE,
} from '@/shared/domains/office-tv/constants/office-tv'

export function writeTvModeCookie(): void {
  document.cookie = `${OFFICE_TV_COOKIE}=1; path=/; max-age=${OFFICE_TV_COOKIE_MAX_AGE}; samesite=lax`
}

export function enterTvMode(): void {
  writeTvModeCookie()
  document.cookie = `${OFFICE_TV_SENT_COOKIE}=1; path=/; max-age=${OFFICE_TV_SENT_COOKIE_MAX_AGE}; samesite=lax`
  // A full load, so the layout reads the cookie on the server.
  window.location.replace(OFFICE_TV_HOME)
}

export function isTvModeDocument(): boolean {
  try {
    return document.cookie.split('; ').includes(`${OFFICE_TV_COOKIE}=1`)
  }
  catch {
    return false
  }
}

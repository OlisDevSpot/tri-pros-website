import { OFFICE_HOURS } from '@/shared/constants/company'
import { addCalendarDays, businessDateTime, businessDayKey, businessHour, formatBusinessTime } from '@/shared/lib/business-time'

type OfficeDay = (typeof OFFICE_HOURS.days)[number]

function isOfficeDay(calendarDay: string): boolean {
  // Noon UTC keeps the weekday of the calendar day whatever the runtime's timezone.
  const weekday = new Date(`${calendarDay}T12:00:00Z`).getUTCDay()
  return (OFFICE_HOURS.days as readonly number[]).includes(weekday as OfficeDay)
}

function pacificMinuteOfDay(now: Date): number {
  return businessHour(now) * 60 + Number(formatBusinessTime(now, { minute: 'numeric' }))
}

export function isWithinOfficeHours(now: Date): boolean {
  if (!isOfficeDay(businessDayKey(now))) {
    return false
  }
  const minute = pacificMinuteOfDay(now)
  const open = OFFICE_HOURS.open.hour * 60 + OFFICE_HOURS.open.minute
  const close = OFFICE_HOURS.close.hour * 60 + OFFICE_HOURS.close.minute
  return minute >= open && minute < close
}

export function nextOfficeOpening(now: Date): Date {
  const today = businessDayKey(now)
  for (let offset = 0; offset <= 8; offset++) {
    const day = addCalendarDays(today, offset)
    if (!isOfficeDay(day)) {
      continue
    }
    const opening = businessDateTime(day, OFFICE_HOURS.open.hour, OFFICE_HOURS.open.minute)
    if (opening.getTime() > now.getTime()) {
      return opening
    }
  }
  throw new Error('OFFICE_HOURS lists no open day')
}

import { toE164 } from '@/shared/lib/phone'

/** Who a visit texts. One number today, the customer's; contacts chosen per visit join this list later. */
export function resolveVisitRecipients(context: { customer: { phone: string | null } | null }): Array<{ remoteE164: string }> {
  const remoteE164 = toE164(context.customer?.phone)
  return remoteE164 ? [{ remoteE164 }] : []
}

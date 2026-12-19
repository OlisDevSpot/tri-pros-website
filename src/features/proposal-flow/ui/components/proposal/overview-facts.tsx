'use client'

import { MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react'

import { useProposalDocument } from '@/features/proposal-flow/contexts/proposal-document-context'
import { repsPhrase } from '@/features/proposal-flow/lib/rep-names'
import { EmailAction } from '@/shared/components/contact-actions/ui/email-action'
import { PhoneAction } from '@/shared/components/contact-actions/ui/phone-action'
import { companyInfo, companyPhone } from '@/shared/constants/company'
import { formatBusinessTime } from '@/shared/lib/business-time'
import { formatCustomerAddress } from '@/shared/lib/formatters'
import { formatPhone } from '@/shared/lib/phone'

import { OverviewTicketColumn } from './overview-ticket-column'
import { OverviewTicketContact } from './overview-ticket-contact'
import { OverviewTicketFact } from './overview-ticket-fact'
import { OverviewTicketLines } from './overview-ticket-lines'

// The rows are 44px touch targets, so they sit flush: the height is the spacing.
const CONTACTS = 'grid min-w-0 justify-items-start text-sm font-semibold text-muted-foreground *:max-w-full *:min-w-0'

export function OverviewFacts() {
  const { proposal } = useProposalDocument()
  const customer = proposal.customer
  const address = customer ? formatCustomerAddress(customer) : null
  const reps = proposal.meetingReps
  const visitDate = proposal.meetingScheduledFor
    ? formatBusinessTime(proposal.meetingScheduledFor, { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  return (
    // The negative margin lifts the ticket over the hero's bottom edge; the hero keeps that much room under its text.
    <div className="relative z-2 -mt-16 grid rounded-xl border border-border bg-card shadow-raised-lg @min-[700px]/proposal:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <OverviewTicketColumn label="Prepared for">
        {customer?.name && <p title={customer.name} className="truncate text-xl leading-tight font-bold">{customer.name}</p>}
        <OverviewTicketLines>
          {address?.hasAddress && <OverviewTicketFact icon={<MapPinIcon aria-hidden />}>{address.singleLine}</OverviewTicketFact>}
          {customer?.phone && <OverviewTicketFact icon={<PhoneIcon aria-hidden />}>{formatPhone(customer.phone)}</OverviewTicketFact>}
          {customer?.email && <OverviewTicketFact icon={<MailIcon aria-hidden />}>{customer.email}</OverviewTicketFact>}
        </OverviewTicketLines>
      </OverviewTicketColumn>
      <OverviewTicketColumn label="Your visit">
        {visitDate && <p className="text-xl leading-tight font-bold tabular-nums">{visitDate}</p>}
        <p className="text-sm text-muted-foreground">{`${repsPhrase(reps, { sentenceStart: true })} visited and wrote this plan with you.`}</p>
      </OverviewTicketColumn>
      <OverviewTicketColumn label={reps.length === 0 ? `Your ${companyInfo.nickname} team` : reps.length > 1 ? 'Your team' : 'Your consultant'}>
        {reps.length === 0
          ? companyPhone && (
            <div className={CONTACTS}>
              <PhoneAction phone={companyPhone}>
                <OverviewTicketContact icon={<PhoneIcon aria-hidden />} label={`Call or text ${companyInfo.nickname} at ${formatPhone(companyPhone)}`}>{formatPhone(companyPhone)}</OverviewTicketContact>
              </PhoneAction>
            </div>
          )
          : reps.map(rep => (
              // A rep carries no id to a share link; the email is unique and already on the payload.
              <div key={rep.email} className="grid min-w-0">
                <p title={rep.name} className="truncate text-xl leading-tight font-bold">{rep.name}</p>
                <div className={CONTACTS}>
                  {rep.phone && (
                    <PhoneAction phone={rep.phone}>
                      <OverviewTicketContact icon={<PhoneIcon aria-hidden />} label={`Call or text ${rep.name} at ${formatPhone(rep.phone)}`}>{formatPhone(rep.phone)}</OverviewTicketContact>
                    </PhoneAction>
                  )}
                  <EmailAction email={rep.email}>
                    <OverviewTicketContact icon={<MailIcon aria-hidden />} label={`Email ${rep.name} at ${rep.email}`}>{rep.email}</OverviewTicketContact>
                  </EmailAction>
                </div>
              </div>
            ))}
      </OverviewTicketColumn>
    </div>
  )
}

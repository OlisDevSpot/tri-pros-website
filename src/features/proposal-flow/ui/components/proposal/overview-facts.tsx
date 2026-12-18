'use client'

import { useProposalDocument } from '@/features/proposal-flow/contexts/proposal-document-context'
import { repsPhrase } from '@/features/proposal-flow/lib/rep-names'
import { AddressAction } from '@/shared/components/contact-actions/ui/address-action'
import { EmailAction } from '@/shared/components/contact-actions/ui/email-action'
import { PhoneAction } from '@/shared/components/contact-actions/ui/phone-action'
import { companyInfo, companyPhone } from '@/shared/constants/company'
import { formatBusinessTime } from '@/shared/lib/business-time'
import { formatCustomerAddress } from '@/shared/lib/formatters'

import { OverviewTicketColumn } from './overview-ticket-column'
import { OverviewTicketLines } from './overview-ticket-lines'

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
          {address?.hasAddress && <span title={address.singleLine}><AddressAction address={address.singleLine} className="max-w-full" /></span>}
          {customer?.phone && <PhoneAction phone={customer.phone} />}
          {customer?.email && <span title={customer.email}><EmailAction email={customer.email} /></span>}
        </OverviewTicketLines>
      </OverviewTicketColumn>
      <OverviewTicketColumn label="Your visit">
        {visitDate && <p className="text-xl leading-tight font-bold tabular-nums">{visitDate}</p>}
        <p className="text-sm text-muted-foreground">{`${repsPhrase(reps, { sentenceStart: true })} visited and wrote this plan with you.`}</p>
      </OverviewTicketColumn>
      <OverviewTicketColumn label={reps.length === 0 ? `Your ${companyInfo.nickname} team` : reps.length > 1 ? 'Your team' : 'Your consultant'}>
        {reps.length === 0
          ? companyPhone && <OverviewTicketLines><PhoneAction phone={companyPhone} /></OverviewTicketLines>
          : reps.map(rep => (
              // A rep carries no id to a share link; the email is unique and already on the payload.
              <div key={rep.email} className="grid min-w-0 gap-2">
                <p title={rep.name} className="truncate text-xl leading-tight font-bold">{rep.name}</p>
                <OverviewTicketLines>
                  {rep.phone && <PhoneAction phone={rep.phone} />}
                  <span title={rep.email}><EmailAction email={rep.email} /></span>
                </OverviewTicketLines>
              </div>
            ))}
      </OverviewTicketColumn>
    </div>
  )
}

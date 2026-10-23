import z from 'zod'

import { meetingOutcomes, meetingOutcomeSentiments, meetingSits, meetingTypes } from '@/shared/constants/enums'
import { proposalStatuses } from '@/shared/constants/enums/proposals'
import { dateRange, defineFieldList, multiSelect, select } from '@/shared/dal/lib/query/field-list'
import { PIPELINE_LABELS } from '@/shared/domains/pipelines/constants/pipeline-registry'
import { MEETING_OUTCOME_LABELS } from '@/shared/entities/meetings/constants/status-colors'
import { capitalize } from '@/shared/lib/formatters'
import { MEETING_OUTCOME_SENTIMENT_LABELS, MEETING_SIT_LABELS } from '@/shared/modules/meetings/core/constants/outcome-labels'

/** Every filterable and sortable meetings field; each id is both the URL key suffix and the read's filter/sort key. */
export const MEETING_FIELDS = defineFieldList({
  meetingType: { label: 'Meeting type', filter: multiSelect({ values: meetingTypes }), sort: true },
  proposalStatus: {
    label: 'Proposal status',
    filter: multiSelect({ values: ['none', ...proposalStatuses], optionLabel: status => (status === 'none' ? 'No proposal' : capitalize(status)) }),
  },
  trade: { label: 'Trade', filter: multiSelect({ schema: z.string().min(1), source: 'trades' }) },
  // User ids are free text, not uuids.
  rep: { label: 'Rep', filter: multiSelect({ schema: z.string().min(1), source: 'reps' }), sort: true },
  setter: { label: 'Setter', filter: multiSelect({ schema: z.string().min(1), source: 'setters' }), sort: true },
  leadSource: { label: 'Lead source', filter: multiSelect({ schema: z.string().uuid(), source: 'leadSources' }), sort: true },
  createdAt: { label: 'Booked on', filter: dateRange(), sort: true },
  scheduledFor: { label: 'Scheduled', filter: dateRange(), sort: true },
  outcome: {
    label: 'Outcome',
    filter: multiSelect({ values: meetingOutcomes, optionLabel: outcome => MEETING_OUTCOME_LABELS[outcome] ?? outcome.replace(/_/g, ' ') }),
    sort: true,
  },
  sit: { label: 'Sit', filter: multiSelect({ values: meetingSits, optionLabel: sit => MEETING_SIT_LABELS[sit] }) },
  outcomeSentiment: { label: 'Outcome type', filter: multiSelect({ values: meetingOutcomeSentiments, optionLabel: sentiment => MEETING_OUTCOME_SENTIMENT_LABELS[sentiment] }) },
  customerName: { label: 'Customer', sort: true },
  pipeline: { label: 'Pipeline', filter: select({ values: ['projects', 'fresh', 'rehash', 'dead'], optionLabel: pipeline => PIPELINE_LABELS[pipeline] }) },
})

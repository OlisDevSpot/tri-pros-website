import { defineRules } from './define-rules'

export function officeTvRules() {
  return defineRules((can) => {
    can('read', 'AnalyticsReport')
  })
}

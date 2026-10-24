import type { Mutation } from '@tanstack/react-query'

/** Every write the visit sheet makes lives under `meetingsRouter.conversations`. */
export function isVisitMutation(mutation: Mutation<unknown, unknown, unknown, unknown>) {
  const path = mutation.options.mutationKey?.[0]
  return Array.isArray(path) && path[0] === 'meetingsRouter' && path[1] === 'conversations'
}

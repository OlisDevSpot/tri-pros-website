import { getTypedKeys } from '@/shared/types'

export function valuesInGroups<V extends string, G extends string>(map: Record<V, G>, groups: readonly G[]): V[] {
  return getTypedKeys(map).filter(value => groups.includes(map[value]))
}

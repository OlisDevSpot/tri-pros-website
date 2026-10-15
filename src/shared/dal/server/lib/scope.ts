// The predicate is expressed entirely in the entity's OWN table (parent columns live inside the
// subquery) so it composes into any DAL WHERE as one query, never an N+1.
// Omni is NOT handled here: callers collapse omni → null before invoking, so the recursion never re-checks.

import type { SQL } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'

import type { AnyServerSpec, VisibilityScope } from '@/shared/dal/server/types'
import type { EntitySubject } from '@/shared/domains/permissions/specs'

import { and, inArray } from 'drizzle-orm'

import { db } from '@/shared/db'

import { SERVER_SPECS } from '../specs'
import { subjectOf } from './define-spec'

/**
 * The subjects whose rules are compiled: their specs declare no `visibility`, and `createCrudDal`
 * scopes them through `permit`. A family joins when it converts; the set and this module go when
 * the last one has.
 */
export const COMPILED_SUBJECTS: ReadonlySet<EntitySubject> = new Set<EntitySubject>(['AppSetting', 'Customer', 'CustomerNote', 'Meeting', 'Proposal', 'VoipDid', 'VoipConversation', 'VoipMessage'])

export function isCompiled(spec: AnyServerSpec): boolean {
  return COMPILED_SUBJECTS.has(subjectOf(spec))
}

// A compiled spec that still declared `visibility` would run on both engines, the legacy one silently.
for (const spec of SERVER_SPECS) {
  if (COMPILED_SUBJECTS.has(subjectOf(spec)) && spec.visibility) {
    throw new Error(`[scope] ${spec.entityName} is compiled and still declares visibility`)
  }
}

export function resolveEffectiveScope(spec: AnyServerSpec, auth: VisibilityScope): SQL {
  const own = spec.visibility?.(auth) ?? null
  const bridge = spec.parent ? bridgeToParent(spec.parent, auth) : null

  const fragments = [own, bridge].filter((f): f is SQL => f != null)
  if (fragments.length === 0) {
    throw new Error(
      `[resolveEffectiveScope] ${spec.entityName} declares neither 'visibility' nor 'parent' — it would be unscoped.`,
    )
  }
  return fragments.length === 1 ? fragments[0] : and(...fragments)!
}

function bridgeToParent(parent: NonNullable<AnyServerSpec['parent']>, auth: VisibilityScope): SQL {
  if (isCompiled(parent.spec)) {
    throw new Error(`[resolveEffectiveScope] ${parent.spec.entityName} is compiled: a family converts its children with it.`)
  }
  const parentScope = resolveEffectiveScope(parent.spec, auth) // recurse up the chain
  return inArray(
    parent.fk,
    db.select({ pk: pkColumn(parent.spec) }).from(parent.spec.table).where(parentScope),
  )
}

function pkColumn(spec: AnyServerSpec): PgColumn {
  // Drizzle's PgTable doesn't expose columns as a keyed record, hence the cast.
  const table = spec.table as unknown as Record<string, PgColumn | undefined>
  const pkName = spec.primaryKey ?? 'id'
  const pk = table[pkName]
  if (!pk) {
    throw new Error(`[scope] '${pkName}' is not a column on ${spec.entityName}'s table.`)
  }
  return pk
}

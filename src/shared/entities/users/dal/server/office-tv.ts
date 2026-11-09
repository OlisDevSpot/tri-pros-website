import type { DalReturn } from '@/shared/dal/server/types'

import { and, eq, gt } from 'drizzle-orm'

import { OFFICE_TV_EMAIL } from '@/shared/constants/system-users'
import { dalDbOperation } from '@/shared/dal/server/lib/helpers'
import { db } from '@/shared/db'
import { deviceCode } from '@/shared/db/schema'
import { auth } from '@/shared/domains/auth/server'
import { OFFICE_TV_CLIENT_ID } from '@/shared/domains/office-tv/constants/office-tv'

export interface OfficeTvSession {
  id: string
  userAgent: string | null
  ipAddress: string | null
  createdAt: Date
  updatedAt: Date
}

async function adapter() {
  return (await auth.$context).internalAdapter
}

async function withOfficeTvRole(user: { id: string, role?: string | null }): Promise<string> {
  if (user.role !== 'office-tv') {
    await (await adapter()).updateUser(user.id, { role: 'office-tv' })
  }
  return user.id
}

export async function findOfficeTvAccountId(): Promise<DalReturn<string | null>> {
  return dalDbOperation(async () => {
    const found = await (await adapter()).findUserByEmail(OFFICE_TV_EMAIL)
    return found?.user ? withOfficeTvRole(found.user) : null
  })
}

export async function ensureOfficeTvAccountId(): Promise<DalReturn<string>> {
  return dalDbOperation(async () => {
    const internal = await adapter()
    const existing = await internal.findUserByEmail(OFFICE_TV_EMAIL)
    if (existing?.user) {
      return withOfficeTvRole(existing.user)
    }

    let createdId: string
    try {
      const created = await internal.createUser({ email: OFFICE_TV_EMAIL, name: 'Office TV', emailVerified: false })
      createdId = created.id
    }
    catch (err) {
      // The driver wraps the unique violation, so the error is not inspected: a row being there is the only fact that matters.
      const raced = await internal.findUserByEmail(OFFICE_TV_EMAIL)
      if (!raced?.user) {
        throw err
      }
      return withOfficeTvRole(raced.user)
    }
    await internal.updateUser(createdId, { role: 'office-tv' })
    return createdId
  })
}

export async function approveOfficeTvDeviceCode(userCode: string, officeTvUserId: string): Promise<DalReturn<boolean>> {
  return dalDbOperation(async () => {
    // Better-auth's deviceApprove would bind the row to the approving admin's session; the TV must get its own account. The conditional update is the race guard, so no read comes first.
    const rows = await db
      .update(deviceCode)
      .set({ status: 'approved', userId: officeTvUserId })
      .where(and(
        eq(deviceCode.userCode, userCode),
        eq(deviceCode.status, 'pending'),
        gt(deviceCode.expiresAt, new Date()),
        eq(deviceCode.clientId, OFFICE_TV_CLIENT_ID),
      ))
      .returning({ id: deviceCode.id })
    return rows.length === 1
  })
}

async function activeSessions(officeTvUserId: string) {
  const sessions = await (await adapter()).listSessions(officeTvUserId, { onlyActiveSessions: true })
  return sessions.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
}

export async function listOfficeTvSessions(officeTvUserId: string): Promise<DalReturn<OfficeTvSession[]>> {
  return dalDbOperation(async () => {
    const sessions = await activeSessions(officeTvUserId)
    return sessions.map(s => ({
      id: s.id,
      userAgent: s.userAgent ?? null,
      ipAddress: s.ipAddress ?? null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }))
  })
}

export async function deleteOfficeTvSession(officeTvUserId: string, sessionId: string): Promise<DalReturn<boolean>> {
  return dalDbOperation(async () => {
    const found = (await activeSessions(officeTvUserId)).find(s => s.id === sessionId)
    if (!found) {
      return false
    }
    await (await adapter()).deleteSession(found.token)
    return true
  })
}

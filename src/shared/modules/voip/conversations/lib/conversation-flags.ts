/** Archived holds until the homeowner texts again; unread is a homeowner text newer than the team's last read. */
export function conversationFlags(input: { archivedAt: string | null, lastReadAt: string | null, lastInboundAt: string | null }): { archived: boolean, unread: boolean } {
  const inbound = input.lastInboundAt ? Date.parse(input.lastInboundAt) : null
  return {
    archived: input.archivedAt != null && (inbound === null || inbound <= Date.parse(input.archivedAt)),
    unread: inbound !== null && (input.lastReadAt == null || inbound > Date.parse(input.lastReadAt)),
  }
}

/** The owner and co-owner of a meeting, as a proposal shows them; these five fields are all that leave to a share link. */
export interface MeetingRep {
  name: string
  nickname: string | null
  email: string
  phone: string | null
  headshotUrl: string | null
}

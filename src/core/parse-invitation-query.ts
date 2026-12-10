export interface InvitationQueryParameters {
  eventValue: string | null
  primaryGuestName: string | null
  guestNameAlias: string | null
}

export function parseInvitationQuery(search: string): InvitationQueryParameters {
  const query = search.startsWith('?') ? search.slice(1) : search
  const parameters = new URLSearchParams(query)

  return {
    eventValue: parameters.get('evento'),
    primaryGuestName: parameters.get('para'),
    guestNameAlias: parameters.get('nombre'),
  }
}

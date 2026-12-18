/*
 * Join links put an invite code in the URL fragment, so scanning the host's QR code with a phone
 * camera opens Splatter ready to join. The fragment is never sent to the server, so the network
 * addresses in the code stay between the two people connecting.
 */

const JOIN_PARAMETER = 'join'

/** The link that opens this app with the join dialog filled in. */
export function joinLink(inviteCode: string, location: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  return `${location.origin}${location.pathname}#${JOIN_PARAMETER}=${inviteCode}`
}

/** The invite code in a URL fragment such as `#join=SPL1-…`, or null if there is none. */
export function inviteCodeFromHash(hash: string): string | null {
  const parameters = new URLSearchParams(hash.replace(/^#/, ''))
  return parameters.get(JOIN_PARAMETER)?.trim() || null
}

/**
 * The connection code in something scanned or pasted: either a bare code or a join link.
 * Anything else is returned as it was, so the usual "not a connection code" error explains it.
 */
export function connectionCodeFrom(text: string): string {
  const trimmed = text.trim()
  const hashStart = trimmed.indexOf('#')
  if (hashStart === -1) return trimmed
  return inviteCodeFromHash(trimmed.slice(hashStart)) ?? trimmed
}

/** Removes a join fragment from the address bar, so reloading does not try to join again. */
export function clearJoinFromAddressBar(): void {
  if (!inviteCodeFromHash(window.location.hash)) return
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
}

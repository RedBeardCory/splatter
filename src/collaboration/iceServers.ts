import type { Preferences } from '../persistence/preferences'

export function iceServersFromPreferences(preferences: Preferences): RTCIceServer[] {
  const servers: RTCIceServer[] = []
  if (preferences.stunUrl.trim()) servers.push({ urls: preferences.stunUrl.trim() })
  if (preferences.turnUrl.trim()) {
    servers.push({
      urls: preferences.turnUrl.trim(),
      username: preferences.turnUsername,
      credential: preferences.turnCredential,
    })
  }
  return servers
}

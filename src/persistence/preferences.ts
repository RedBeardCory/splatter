import { openDatabase } from './database'

/** How a roadmap's rows are grouped: by epic > feature, or by the team doing the work. */
export type Grouping = 'epic' | 'team'

export interface Preferences {
  /** Shown in the change history next to each edit. */
  authorName: string
  /** Helps peers on different networks find each other. Sees IP addresses only, never roadmap data. Empty = none. */
  stunUrl: string
  /** Optional relay for very restrictive networks. */
  turnUrl: string
  turnUsername: string
  turnCredential: string
  /** The roadmap opened most recently, reopened when the app loads. Empty = none. */
  lastRoadmapId: string
  /** Whether roadmaps are shown grouped by epic or by team. */
  roadmapGrouping: Grouping
}

export const DEFAULT_PREFERENCES: Preferences = {
  authorName: '',
  stunUrl: 'stun:stun.cloudflare.com:3478',
  turnUrl: '',
  turnUsername: '',
  turnCredential: '',
  lastRoadmapId: '',
  roadmapGrouping: 'epic',
}

export interface PreferencesRepository {
  load(): Promise<Preferences>
  save(preferences: Preferences): Promise<void>
}

const PREFERENCES_KEY = 'current'

export class IndexedDbPreferencesRepository implements PreferencesRepository {
  async load(): Promise<Preferences> {
    const database = await openDatabase()
    const stored = await database.get('preferences', PREFERENCES_KEY)
    return { ...DEFAULT_PREFERENCES, ...stored }
  }

  async save(preferences: Preferences): Promise<void> {
    const database = await openDatabase()
    await database.put('preferences', preferences, PREFERENCES_KEY)
  }
}

/** Starting values for the form that creates an activity, e.g. from a range selected on the timeline. */
export interface NewActivityDraft {
  epicId: string | null
  featureId: string | null
  /** The team to preselect; the first team when absent. */
  teamId?: string | null
  startChunk: number
  chunkSpan: number
}

/** Which side panel is open next to the roadmap, and what it is editing. A null id means "create new". */
export type PanelState =
  | { kind: 'epic'; epicId: string | null }
  | { kind: 'feature'; featureId: string | null; epicId: string }
  | { kind: 'activity'; activityId: string }
  | { kind: 'newActivity'; draft: NewActivityDraft }
  | { kind: 'teams' }
  | { kind: 'capacity'; teamId: string; chunk: number }
  | { kind: 'milestone'; milestoneId: string | null }
  | { kind: 'settings' }
  | { kind: 'history' }

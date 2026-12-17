import type { Roadmap } from '../../domain/types'

export const SPRINT_LENGTH_OPTIONS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'fortnightly', label: 'Fortnightly' },
]

export const CAPACITY_HELP =
  "Story points the team can deliver in one sprint. Set this to the team's current velocity."

/** New epics cycle through these so neighbouring epics are easy to tell apart. */
export const EPIC_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316']

export function nextEpicColor(roadmap: Roadmap): string {
  return EPIC_COLORS[Object.keys(roadmap.epics).length % EPIC_COLORS.length]
}

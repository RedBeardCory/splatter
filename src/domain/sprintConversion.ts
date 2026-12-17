import { getActivityAllocation } from './allocation'
import { teamCapacityForChunk } from './capacity'
import type { Activity, Roadmap, SprintLength, Team } from './types'

/**
 * Converts a roadmap between weekly and fortnightly chunks.
 * Weekly -> fortnightly merges pairs of weeks; fortnightly -> weekly splits each fortnight in half.
 * Activity allocations become manual so their totals are preserved exactly.
 */
export function convertSprintLength(roadmap: Roadmap, target: SprintLength): Roadmap {
  if (roadmap.settings.sprintLength === target) return roadmap

  const convertActivity = target === 'fortnightly' ? mergeActivityWeeks : splitActivityFortnights
  const convertTeam = target === 'fortnightly' ? mergeTeamWeeks : splitTeamFortnights

  return {
    ...roadmap,
    settings: { ...roadmap.settings, sprintLength: target },
    activities: mapValues(roadmap.activities, convertActivity),
    teams: mapValues(roadmap.teams, convertTeam),
  }
}

function mergeActivityWeeks(activity: Activity): Activity {
  const allocation = getActivityAllocation(activity)
  const newStart = Math.floor(activity.startChunk / 2)
  const newEnd = Math.floor((activity.startChunk + activity.chunkSpan - 1) / 2)
  const merged = new Array<number>(newEnd - newStart + 1).fill(0)

  allocation.forEach((points, offset) => {
    const newChunk = Math.floor((activity.startChunk + offset) / 2)
    merged[newChunk - newStart] += points
  })

  return { ...activity, startChunk: newStart, chunkSpan: merged.length, manualAllocation: merged }
}

function splitActivityFortnights(activity: Activity): Activity {
  const split: number[] = []
  for (const points of getActivityAllocation(activity)) {
    split.push(Math.ceil(points / 2), Math.floor(points / 2))
  }
  return { ...activity, startChunk: activity.startChunk * 2, chunkSpan: split.length, manualAllocation: split }
}

function mergeTeamWeeks(team: Team): Team {
  const overrides: Record<number, number> = {}
  const fortnightsWithOverrides = new Set(Object.keys(team.capacityOverrides).map((week) => Math.floor(Number(week) / 2)))

  for (const fortnight of fortnightsWithOverrides) {
    overrides[fortnight] = teamCapacityForChunk(team, fortnight * 2) + teamCapacityForChunk(team, fortnight * 2 + 1)
  }
  return { ...team, defaultCapacity: team.defaultCapacity * 2, capacityOverrides: overrides }
}

function splitTeamFortnights(team: Team): Team {
  const overrides: Record<number, number> = {}
  for (const [fortnight, capacity] of Object.entries(team.capacityOverrides)) {
    overrides[Number(fortnight) * 2] = capacity / 2
    overrides[Number(fortnight) * 2 + 1] = capacity / 2
  }
  return { ...team, defaultCapacity: team.defaultCapacity / 2, capacityOverrides: overrides }
}

function mapValues<T>(record: Record<string, T>, convert: (value: T) => T): Record<string, T> {
  const result: Record<string, T> = {}
  for (const [key, value] of Object.entries(record)) {
    result[key] = convert(value)
  }
  return result
}

import { createEmptyRoadmap } from '../domain/operations/roadmaps'
import type { Activity, Roadmap, Team } from '../domain/types'

export function emptyRoadmap(): Roadmap {
  return createEmptyRoadmap('Test roadmap', 'weekly', { year: 2027, month: 1 })
}

export function makeTeam(overrides: Partial<Team> = {}): Team {
  return { id: 'team-1', name: 'Team One', defaultCapacity: 10, capacityOverrides: {}, ...overrides }
}

export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: 'activity-1',
    featureId: 'feature-1',
    teamId: 'team-1',
    name: 'Activity',
    startChunk: 0,
    chunkSpan: 1,
    totalPoints: 0,
    manualAllocation: null,
    color: '#3366aa',
    ...overrides,
  }
}

/** A roadmap with one team, one epic, one feature and the given activities. */
export function roadmapWith(activities: Activity[] = [], team: Team = makeTeam()): Roadmap {
  const roadmap = emptyRoadmap()
  roadmap.teams[team.id] = team
  roadmap.epics['epic-1'] = { id: 'epic-1', name: 'Epic', color: '#3b82f6' }
  roadmap.features['feature-1'] = { id: 'feature-1', epicId: 'epic-1', name: 'Feature' }
  for (const activity of activities) {
    roadmap.activities[activity.id] = activity
  }
  return roadmap
}

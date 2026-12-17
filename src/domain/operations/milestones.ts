import { createId } from '../ids'
import type { Milestone, Roadmap } from '../types'
import { DomainError, putEntity, removeEntities, requireEntity, requireName } from './collections'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function requireIsoDate(date: string): string {
  if (!ISO_DATE.test(date)) throw new DomainError('A milestone needs a date')
  return date
}

export function addMilestone(roadmap: Roadmap, label: string, date: string): Roadmap {
  const milestone: Milestone = { id: createId(), label: requireName(label), date: requireIsoDate(date) }
  return putEntity(roadmap, 'milestones', milestone)
}

export function updateMilestone(roadmap: Roadmap, milestoneId: string, label: string, date: string): Roadmap {
  const milestone = requireEntity(roadmap, 'milestones', milestoneId)
  return putEntity(roadmap, 'milestones', { ...milestone, label: requireName(label), date: requireIsoDate(date) })
}

export function deleteMilestone(roadmap: Roadmap, milestoneId: string): Roadmap {
  return removeEntities(roadmap, 'milestones', [milestoneId])
}

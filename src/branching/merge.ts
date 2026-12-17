import { removeOrphans } from '../domain/integrity'
import { COLLECTION_NAMES, type Roadmap } from '../domain/types'
import { getEntity, setEntity, SETTINGS_ID, type ChangeTarget, type EntityValue } from '../history/changes'
import { deepEqual } from '../shared/deepEqual'

/** The same item was changed differently on main and on the branch. */
export interface MergeConflict {
  key: string
  collection: ChangeTarget
  id: string
  base: EntityValue | null
  main: EntityValue | null
  branch: EntityValue | null
}

export type ConflictChoice = 'main' | 'branch'

export interface MergeResult {
  /** Main with all non-conflicting branch changes applied. Conflicting items keep main's version. */
  merged: Roadmap
  conflicts: MergeConflict[]
}

function allTargets(base: Roadmap, main: Roadmap, branch: Roadmap): { collection: ChangeTarget; id: string }[] {
  const targets: { collection: ChangeTarget; id: string }[] = [{ collection: 'settings', id: SETTINGS_ID }]

  for (const collection of COLLECTION_NAMES) {
    const ids = new Set([
      ...Object.keys(base[collection]),
      ...Object.keys(main[collection]),
      ...Object.keys(branch[collection]),
    ])
    for (const id of ids) {
      targets.push({ collection, id })
    }
  }
  return targets
}

/**
 * Three-way merge, item by item.
 * - Only the branch changed an item: take the branch version.
 * - Only main changed it, or both made the same change: keep main.
 * - Both changed it differently (including edit vs delete): it is a conflict.
 */
export function threeWayMerge(base: Roadmap, main: Roadmap, branch: Roadmap): MergeResult {
  let merged = main
  const conflicts: MergeConflict[] = []

  for (const { collection, id } of allTargets(base, main, branch)) {
    const baseValue = getEntity(base, collection, id)
    const mainValue = getEntity(main, collection, id)
    const branchValue = getEntity(branch, collection, id)

    const branchChanged = !deepEqual(baseValue, branchValue)
    const mainChanged = !deepEqual(baseValue, mainValue)

    if (!branchChanged || deepEqual(mainValue, branchValue)) continue

    if (!mainChanged) {
      merged = setEntity(merged, collection, id, branchValue)
    } else {
      conflicts.push({ key: `${collection}:${id}`, collection, id, base: baseValue, main: mainValue, branch: branchValue })
    }
  }
  return { merged, conflicts }
}

/**
 * Applies the user's choice for each conflict and removes any items left without a parent.
 * Conflicts without a choice keep main's version.
 */
export function resolveConflicts(
  result: MergeResult,
  choices: Record<string, ConflictChoice>,
): Roadmap {
  let roadmap = result.merged
  for (const conflict of result.conflicts) {
    if (choices[conflict.key] === 'branch') {
      roadmap = setEntity(roadmap, conflict.collection, conflict.id, conflict.branch)
    }
  }
  return removeOrphans(roadmap)
}

import { describeItem, fieldDifferences } from '../../branching/describe'
import type { ConflictChoice, MergeConflict } from '../../branching/merge'

interface ConflictListProps {
  conflicts: MergeConflict[]
  choices: Record<string, ConflictChoice>
  onChoose(key: string, choice: ConflictChoice): void
}

/** Each conflicting item, with main's and the branch's version side by side. */
export function ConflictList({ conflicts, choices, onChoose }: ConflictListProps) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-red-700">
        {conflicts.length} {conflicts.length === 1 ? 'item was' : 'items were'} changed on both main and this branch.
        Choose which version to keep:
      </h3>
      <ul className="space-y-2">
        {conflicts.map((conflict) => {
          const choice = choices[conflict.key] ?? 'main'
          const differences = fieldDifferences(conflict.main, conflict.branch)
          return (
            <li key={conflict.key} className="rounded border border-slate-200 p-3">
              <p className="mb-2 text-sm font-medium text-slate-800">
                {describeItem(conflict.collection, conflict.branch, conflict.main, conflict.base)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <VersionOption
                  label="Keep main"
                  selected={choice === 'main'}
                  deleted={conflict.main === null}
                  lines={differences.map((d) => `${d.field}: ${d.mainValue}`)}
                  onSelect={() => onChoose(conflict.key, 'main')}
                />
                <VersionOption
                  label="Use branch"
                  selected={choice === 'branch'}
                  deleted={conflict.branch === null}
                  lines={differences.map((d) => `${d.field}: ${d.branchValue}`)}
                  onSelect={() => onChoose(conflict.key, 'branch')}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface VersionOptionProps {
  label: string
  selected: boolean
  deleted: boolean
  lines: string[]
  onSelect(): void
}

function VersionOption({ label, selected, deleted, lines, onSelect }: VersionOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded border p-2 text-left text-xs ${
        selected ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 hover:bg-slate-50'
      }`}
    >
      <span className="mb-1 block font-semibold text-slate-700">
        {selected ? '● ' : '○ '}
        {label}
      </span>
      {deleted ? (
        <span className="text-red-700">Deleted</span>
      ) : (
        lines.map((line) => (
          <span key={line} className="block truncate font-mono text-slate-600">
            {line}
          </span>
        ))
      )}
    </button>
  )
}

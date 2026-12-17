import type { Roadmap } from '../domain/types'
import { applyChanges, invertChanges, type EntityChange } from './changes'

export type HistoryEntryKind = 'edit' | 'undo' | 'redo' | 'merge'

export interface HistoryEntry {
  id: string
  kind: HistoryEntryKind
  /** ISO timestamp */
  timestamp: string
  author: string
  description: string
  changes: EntityChange[]
}

/**
 * `entries` is an append-only audit log of everything that happened, including undos and redos.
 * The two stacks hold ids of entries that can currently be undone or redone.
 */
export interface History {
  entries: HistoryEntry[]
  undoStack: string[]
  redoStack: string[]
}

/** Who did something, when, and the id to give the new log entry. */
export interface EntryMetadata {
  id: string
  timestamp: string
  author: string
}

export function createEmptyHistory(): History {
  return { entries: [], undoStack: [], redoStack: [] }
}

/** Records a new edit. Anything that could have been redone is no longer redoable. */
export function recordEdit(history: History, entry: HistoryEntry): History {
  return {
    entries: [...history.entries, entry],
    undoStack: [...history.undoStack, entry.id],
    redoStack: [],
  }
}

export function canUndo(history: History): boolean {
  return history.undoStack.length > 0
}

export function canRedo(history: History): boolean {
  return history.redoStack.length > 0
}

function findEntry(history: History, entryId: string): HistoryEntry {
  const entry = history.entries.find((candidate) => candidate.id === entryId)
  if (!entry) throw new Error(`History entry ${entryId} is missing`)
  return entry
}

export interface HistoryStep {
  roadmap: Roadmap
  history: History
}

export function undo(roadmap: Roadmap, history: History, metadata: EntryMetadata): HistoryStep {
  if (!canUndo(history)) return { roadmap, history }

  const undoneId = history.undoStack[history.undoStack.length - 1]
  const undone = findEntry(history, undoneId)
  const changes = invertChanges(undone.changes)
  const logEntry: HistoryEntry = { ...metadata, kind: 'undo', description: `Undid: ${undone.description}`, changes }

  return {
    roadmap: applyChanges(roadmap, changes),
    history: {
      entries: [...history.entries, logEntry],
      undoStack: history.undoStack.slice(0, -1),
      redoStack: [...history.redoStack, undoneId],
    },
  }
}

export function redo(roadmap: Roadmap, history: History, metadata: EntryMetadata): HistoryStep {
  if (!canRedo(history)) return { roadmap, history }

  const redoneId = history.redoStack[history.redoStack.length - 1]
  const redone = findEntry(history, redoneId)
  const logEntry: HistoryEntry = {
    ...metadata,
    kind: 'redo',
    description: `Redid: ${redone.description}`,
    changes: redone.changes,
  }

  return {
    roadmap: applyChanges(roadmap, redone.changes),
    history: {
      entries: [...history.entries, logEntry],
      undoStack: [...history.undoStack, redoneId],
      redoStack: history.redoStack.slice(0, -1),
    },
  }
}

export function lastUndoableEntry(history: History): HistoryEntry | null {
  const id = history.undoStack[history.undoStack.length - 1]
  return id ? findEntry(history, id) : null
}

export function lastRedoableEntry(history: History): HistoryEntry | null {
  const id = history.redoStack[history.redoStack.length - 1]
  return id ? findEntry(history, id) : null
}

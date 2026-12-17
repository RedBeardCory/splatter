import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { resolveConflicts, threeWayMerge, type ConflictChoice, type MergeResult } from '../branching/merge'
import { DomainError } from '../domain/operations/collections'
import { createId } from '../domain/ids'
import { getActiveBranch, getMainBranch, type RoadmapDocument } from '../document/roadmapDocument'
import { diffRoadmaps } from '../history/changes'
import type { EntryMetadata, HistoryEntry } from '../history/history'
import { WorkspaceActionsContext, WorkspaceStateContext, type RoadmapOperation, type WorkspaceActions } from './WorkspaceContext'
import { workspaceReducer, type WorkspaceAction } from './workspaceReducer'
import { WorkspaceSyncContext, type ActionListener, type RemoteEditor, type WorkspaceSync } from './WorkspaceSync'

interface WorkspaceProviderProps {
  initialDocument: RoadmapDocument
  authorName: string
  /** Called with the new document after every change, e.g. to save it. */
  onDocumentChange?(document: RoadmapDocument): void
  children: ReactNode
}

export function WorkspaceProvider({ initialDocument, authorName, onDocumentChange, children }: WorkspaceProviderProps) {
  const [document, setDocument] = useState(initialDocument)

  // Refs hold the newest values so the stable action functions below never see stale data,
  // and several actions in a row each build on the previous one.
  const documentRef = useRef(initialDocument)
  const authorRef = useRef(authorName)
  const listenersRef = useRef(new Set<ActionListener>())
  const remoteEditorRef = useRef<RemoteEditor | null>(null)
  const onChangeRef = useRef(onDocumentChange)
  useEffect(() => {
    authorRef.current = authorName
    onChangeRef.current = onDocumentChange
  }, [authorName, onDocumentChange])

  useEffect(() => {
    if (document !== initialDocument) onChangeRef.current?.(document)
  }, [document, initialDocument])

  const { actions, sync } = useMemo(() => {
    function apply(action: WorkspaceAction) {
      documentRef.current = workspaceReducer(documentRef.current, action)
      setDocument(documentRef.current)
      for (const listener of listenersRef.current) listener(action, documentRef.current)
    }

    function newMetadata(): EntryMetadata {
      return { id: createId(), timestamp: new Date().toISOString(), author: authorRef.current }
    }

    function activeBranchId() {
      return getActiveBranch(documentRef.current).id
    }

    const actions: WorkspaceActions = {
      perform(description: string, operation: RoadmapOperation) {
        const before = getActiveBranch(documentRef.current).roadmap
        let after
        try {
          after = operation(before)
        } catch (error) {
          if (error instanceof DomainError) return error.message
          throw error
        }

        const changes = diffRoadmaps(before, after)
        if (changes.length === 0) return null

        const entry: HistoryEntry = { ...newMetadata(), kind: 'edit', description, changes }
        if (remoteEditorRef.current) {
          remoteEditorRef.current.proposeEdit(activeBranchId(), entry)
        } else {
          apply({ type: 'recordEdit', branchId: activeBranchId(), entry })
        }
        return null
      },

      undo() {
        if (remoteEditorRef.current) remoteEditorRef.current.requestUndo(activeBranchId())
        else apply({ type: 'undo', branchId: activeBranchId(), metadata: newMetadata() })
      },

      redo() {
        if (remoteEditorRef.current) remoteEditorRef.current.requestRedo(activeBranchId())
        else apply({ type: 'redo', branchId: activeBranchId(), metadata: newMetadata() })
      },

      switchBranch(branchId: string) {
        apply({ type: 'switchBranch', branchId })
      },

      forkBranch(name: string) {
        apply({ type: 'forkBranch', branchId: createId(), name, timestamp: new Date().toISOString() })
      },

      deleteBranch(branchId: string) {
        apply({ type: 'deleteBranch', branchId, timestamp: new Date().toISOString() })
      },

      previewMerge(branchId: string): MergeResult {
        const branch = documentRef.current.branches[branchId]
        const main = getMainBranch(documentRef.current)
        return threeWayMerge(branch.forkedFromMain ?? main.roadmap, main.roadmap, branch.roadmap)
      },

      commitBranch(branchId: string, result: MergeResult, choices: Record<string, ConflictChoice>, keepBranch: boolean) {
        const branch = documentRef.current.branches[branchId]
        const mainRoadmap = getMainBranch(documentRef.current).roadmap
        const mergedRoadmap = resolveConflicts(result, choices)

        const entry: HistoryEntry = {
          ...newMetadata(),
          kind: 'merge',
          description: `Committed branch "${branch.name}"`,
          changes: diffRoadmaps(mainRoadmap, mergedRoadmap),
        }
        apply({ type: 'commitBranch', branchId, mergedRoadmap, entry, keepBranch })
      },
    }

    const sync: WorkspaceSync = {
      getDocument: () => documentRef.current,
      applyAction: apply,
      subscribe(listener) {
        listenersRef.current.add(listener)
        return () => listenersRef.current.delete(listener)
      },
      setRemoteEditor(editor) {
        remoteEditorRef.current = editor
      },
    }

    return { actions, sync }
  }, [])

  const state = useMemo(() => {
    const activeBranch = getActiveBranch(document)
    return { document, activeBranch, roadmap: activeBranch.roadmap }
  }, [document])

  return (
    <WorkspaceSyncContext value={sync}>
      <WorkspaceStateContext value={state}>
        <WorkspaceActionsContext value={actions}>{children}</WorkspaceActionsContext>
      </WorkspaceStateContext>
    </WorkspaceSyncContext>
  )
}

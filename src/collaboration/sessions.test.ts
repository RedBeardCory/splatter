import { describe, expect, it } from 'vitest'
import { addEpic, deleteEpic } from '../domain/operations/epics'
import { addFeature } from '../domain/operations/features'
import { renameRoadmap } from '../domain/operations/settings'
import type { Roadmap } from '../domain/types'
import { createRoadmapDocument, type RoadmapDocument } from '../document/roadmapDocument'
import { diffRoadmaps } from '../history/changes'
import type { HistoryEntry } from '../history/history'
import { workspaceReducer, type WorkspaceAction } from '../state/workspaceReducer'
import { createLinkPair } from '../test/fakeLinks'
import { GuestSession, type GuestHandlers } from './GuestSession'
import { HostSession } from './HostSession'

/** A workspace without React: a document plus the reducer, notifying the session after each action. */
function createWorkspace(document: RoadmapDocument) {
  const workspace = {
    document,
    session: null as HostSession | null,
    getDocument: () => workspace.document,
    applyAction(action: WorkspaceAction) {
      workspace.document = workspaceReducer(workspace.document, action)
      workspace.session?.handleAppliedAction(action)
    },
  }
  return workspace
}

async function startSession() {
  const host = createWorkspace(
    createRoadmapDocument('doc', { name: 'Shared', sprintLength: 'weekly', startMonth: { year: 2027, month: 1 } }, 'now'),
  )
  const participants: string[][] = []
  host.session = new HostSession(host, 'Hosty', (names) => participants.push(names))

  const [hostEnd, guestEnd] = createLinkPair()
  host.session.addGuest(hostEnd)
  const guest = new GuestSession(guestEnd, 'Guesty')
  const guestWorkspace = createWorkspace(await guest.waitForWelcome())

  const events = { rejected: [] as string[], disconnected: false }
  const handlers: GuestHandlers = {
    onAction: (action) => guestWorkspace.applyAction(action),
    onSnapshot: (document) => (guestWorkspace.document = document),
    onRejected: (reason) => events.rejected.push(reason),
    onParticipants: () => {},
    onDisconnect: () => (events.disconnected = true),
  }
  guest.bind(handlers)
  return { host, guest, guestWorkspace, participants, events, hostEnd }
}

function editEntry(document: RoadmapDocument, operation: (roadmap: Roadmap) => Roadmap): HistoryEntry {
  const before = document.branches.main.roadmap
  return {
    id: 'guest-entry',
    kind: 'edit',
    timestamp: 'now',
    author: 'Someone else',
    description: 'Guest edit',
    changes: diffRoadmaps(before, operation(before)),
  }
}

describe('live sessions', () => {
  it('sends the roadmap to a joining guest and lists participants', async () => {
    const { host, guestWorkspace, participants } = await startSession()
    expect(guestWorkspace.document).toEqual(host.document)
    expect(participants.at(-1)).toEqual(['Hosty', 'Guesty'])
  })

  it('applies a guest edit on the host and echoes it back under the guest name', async () => {
    const { host, guest, guestWorkspace } = await startSession()

    guest.proposeEdit('main', editEntry(guestWorkspace.document, (r) => addEpic(r, 'From guest', '#123456')))

    const hostEpics = Object.values(host.document.branches.main.roadmap.epics)
    expect(hostEpics.map((epic) => epic.name)).toEqual(['From guest'])
    expect(host.document.branches.main.history.entries[0].author).toBe('Guesty')
    expect(guestWorkspace.document.branches.main).toEqual(host.document.branches.main)
  })

  it('keeps guests in step with host edits, undo and redo', async () => {
    const { host, guestWorkspace } = await startSession()
    const before = host.document.branches.main.roadmap
    const entry: HistoryEntry = {
      id: 'e1', kind: 'edit', timestamp: 'now', author: 'Hosty', description: 'Rename',
      changes: diffRoadmaps(before, renameRoadmap(before, 'Renamed')),
    }

    host.applyAction({ type: 'recordEdit', branchId: 'main', entry })
    host.applyAction({ type: 'undo', branchId: 'main', metadata: { id: 'u1', timestamp: 'now', author: 'Hosty' } })
    host.applyAction({ type: 'forkBranch', branchId: 'b1', name: 'Experiment', timestamp: 'now' })

    expect(guestWorkspace.document.branches).toEqual(host.document.branches)
  })

  it('rejects an edit based on an out-of-date copy', async () => {
    const { host, guest, guestWorkspace, events } = await startSession()
    const staleEntry = editEntry(guestWorkspace.document, (r) => renameRoadmap(r, 'Guest name'))

    const before = host.document.branches.main.roadmap
    host.applyAction({
      type: 'recordEdit', branchId: 'main',
      entry: { id: 'h1', kind: 'edit', timestamp: 'now', author: 'Hosty', description: 'Host rename', changes: diffRoadmaps(before, renameRoadmap(before, 'Host name')) },
    })
    guest.proposeEdit('main', staleEntry)

    expect(host.document.branches.main.roadmap.settings.name).toBe('Host name')
    expect(events.rejected).toHaveLength(1)
  })

  it('rejects edits that would make the roadmap invalid', async () => {
    const { host, guest, events } = await startSession()
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Bad',
      changes: [{ collection: 'epics', id: 'bad', before: null, after: { id: 'bad', name: 42 } as never }],
    })
    expect(host.document.branches.main.roadmap.epics).toEqual({})
    expect(events.rejected).toEqual(['That change was not valid and was ignored.'])
  })

  it('rejects a guest change to "__proto__" instead of swapping out a collection\'s prototype', async () => {
    const { host, guest, guestWorkspace } = await startSession()
    const before = host.document

    // Unchecked entities hidden in a prototype, plus an activity that points at one of them.
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Sneaky',
      changes: JSON.parse(JSON.stringify([
        { collection: 'teams', id: '__proto__', before: {}, after: { evil: { id: 'evil', name: { not: 'text' } } } },
        { collection: 'activities', id: 'a1', before: null, after: {
          id: 'a1', featureId: null, teamId: 'evil', name: 'A', startChunk: 0, chunkSpan: 1, totalPoints: 1, manualAllocation: null, color: '#3366aa',
        } },
      ])),
    })

    expect(host.document).toBe(before)
    const teams = host.document.branches.main.roadmap.teams
    expect(Object.getPrototypeOf(teams)).toBe(Object.prototype)
    expect((teams as Record<string, unknown>).evil).toBeUndefined()
    expect(guestWorkspace.document.branches.main).toEqual(host.document.branches.main)
  })

  it.each(['constructor', 'settings'])('rejects a change to the %s id of a collection', async (id) => {
    const { host, guest } = await startSession()
    const before = host.document
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Odd id',
      changes: [{ collection: 'epics', id, before: null, after: { id, name: 'Epic', color: '#123456' } }],
    })
    expect(host.document).toBe(before)
  })

  it('ignores undo and edits for branch ids inherited from Object.prototype', async () => {
    const { host, guest, guestWorkspace } = await startSession()
    const before = host.document
    guest.requestUndo('constructor')
    guest.proposeEdit('constructor', editEntry(guestWorkspace.document, (r) => renameRoadmap(r, 'Renamed')))
    expect(host.document).toBe(before)
  })

  it('rejects a guest activity that would make the host draw a billion sprints', async () => {
    const { host, guest, events } = await startSession()
    const team = { id: 't1', name: 'Team', defaultCapacity: 10, capacityOverrides: {} }
    const activity = {
      id: 'a1', featureId: null, teamId: 't1', name: 'Huge', startChunk: 0, chunkSpan: 1e9, totalPoints: 1, manualAllocation: null, color: '#3366aa',
    }
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Huge',
      changes: [
        { collection: 'teams', id: 't1', before: null, after: team },
        { collection: 'activities', id: 'a1', before: null, after: activity },
      ],
    })
    expect(host.document.branches.main.roadmap.activities).toEqual({})
    expect(events.rejected).toEqual(['That change was not valid and was ignored.'])
  })

  it.each(['gone', 'constructor'])('rejects a guest activity whose team "%s" does not exist', async (teamId) => {
    const { host, guest, events } = await startSession()
    const activity = {
      id: 'a1', featureId: null, teamId, name: 'Orphan', startChunk: 0, chunkSpan: 1, totalPoints: 1, manualAllocation: null, color: '#3366aa',
    }
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Orphan',
      changes: [{ collection: 'activities', id: 'a1', before: null, after: activity }],
    })
    expect(host.document.branches.main.roadmap.activities).toEqual({})
    expect(events.rejected).toEqual(['That change used an item that no longer exists, so it was ignored. Your view has been refreshed.'])
  })

  it('rejects a guest feature under an epic the host deleted a moment earlier', async () => {
    const { host, guest, guestWorkspace, events } = await startSession()
    const recordHostEdit = (operation: (roadmap: Roadmap) => Roadmap, id: string) => {
      const before = host.document.branches.main.roadmap
      host.applyAction({
        type: 'recordEdit', branchId: 'main',
        entry: { id, kind: 'edit', timestamp: 'now', author: 'Hosty', description: id, changes: diffRoadmaps(before, operation(before)) },
      })
    }
    recordHostEdit((r) => addEpic(r, 'Doomed', '#123456', 'epic-1'), 'add-epic')
    const staleGuestCopy = guestWorkspace.document
    recordHostEdit((r) => deleteEpic(r, 'epic-1'), 'delete-epic')

    // The guest's change only adds a feature, so it does not clash with the deletion item by item.
    guest.proposeEdit('main', editEntry(staleGuestCopy, (r) => addFeature(r, 'epic-1', 'Orphan', 'feature-1')))

    expect(host.document.branches.main.roadmap.features).toEqual({})
    expect(events.rejected).toHaveLength(1)
    expect(guestWorkspace.document.branches.main).toEqual(host.document.branches.main)
  })

  it('rejects a guest change whose "before" value is invalid, as undo would put it back', async () => {
    const { host, guest, events } = await startSession()
    const before = host.document
    guest.proposeEdit('main', {
      id: 'x', kind: 'edit', timestamp: 'now', author: 'x', description: 'Booby trap',
      changes: [{ collection: 'settings', id: 'settings', before: { name: 1 } as never, after: before.branches.main.roadmap.settings }],
    })
    expect(host.document).toBe(before)
    expect(events.rejected).toEqual(['That change was not valid and was ignored.'])
  })

  it('tells the guest when the host goes away', async () => {
    const { hostEnd, events } = await startSession()
    hostEnd.close()
    expect(events.disconnected).toBe(true)
  })
})

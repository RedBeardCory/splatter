import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderApp } from './test/renderApp'

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

async function createRoadmapWithTeam() {
  const user = userEvent.setup()
  renderApp()

  await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'Test plan')
  await user.click(screen.getByRole('button', { name: 'Create roadmap' }))

  await user.click(await screen.findByRole('button', { name: 'Teams' }))
  const newTeam = screen.getByRole('heading', { name: 'New team' }).closest('form')!
  await user.type(within(newTeam).getByLabelText('Team name'), 'Alpha')
  const capacity = within(newTeam).getByLabelText(/Capacity per sprint/)
  await user.clear(capacity)
  await user.type(capacity, '10')
  await user.click(within(newTeam).getByRole('button', { name: 'Add team' }))
  return user
}

async function createRoadmapWithActivity() {
  const user = await createRoadmapWithTeam()

  await user.click(screen.getByRole('button', { name: '+ Epic' }))
  await user.type(screen.getByLabelText('Name'), 'Payments')
  await user.click(screen.getByRole('button', { name: 'Create' }))

  await user.click(screen.getByRole('button', { name: 'Add feature' }))
  await user.type(screen.getByLabelText('Name'), 'Checkout')
  await user.click(screen.getByRole('button', { name: 'Create' }))

  await user.click(screen.getByRole('button', { name: 'Add activity' }))
  await user.type(screen.getByLabelText('Name'), 'Build API')
  const points = screen.getByLabelText('Points')
  await user.clear(points)
  await user.type(points, '12')
  await user.click(screen.getByRole('button', { name: 'Create' }))

  return user
}

describe('planning a roadmap', () => {
  it('shows the activity and marks the over-capacity sprint red', async () => {
    await createRoadmapWithActivity()

    expect(screen.getByRole('button', { name: 'Build API' })).toBeInTheDocument()
    const sprintOne = screen.getByTitle('Alpha: 12 of 10 points')
    expect(sprintOne).toHaveTextContent('12 / 10')
    expect(sprintOne.className).toContain('bg-red-200')
  })

  it('highlights the over-capacity sprint and the parts of activities that overload it', async () => {
    const user = await createRoadmapWithActivity()

    // 12 points in sprint 1 against a capacity of 10.
    expect(screen.getByTitle('Over capacity: Alpha: 12 of 10 points')).toHaveTextContent('⚠')
    expect(screen.getAllByTestId('overallocated-sprint')).toHaveLength(1)
    const bar = screen.getByTitle('Build API has points in a sprint where the team is over capacity')
    expect(bar.querySelectorAll('[data-overallocated]')).toHaveLength(1)

    // Grouped by team, the stripe covers only that team's section.
    await user.click(screen.getByRole('button', { name: 'Team' }))
    const [stripe] = screen.getAllByTestId('overallocated-sprint')
    // Rows: Alpha, Payments, Checkout, Build API, Alpha capacity.
    expect(stripe.style.top).toBe('0px')
    expect(stripe.style.height).toBe(`${5 * 36}px`)

    // Back under capacity, every highlight goes away.
    await user.click(screen.getByRole('button', { name: 'Build API' }))
    const points = screen.getByLabelText('Points')
    await user.clear(points)
    await user.type(points, '8')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.queryByTestId('overallocated-sprint')).not.toBeInTheDocument()
    expect(screen.queryByTitle(/^Over capacity/)).not.toBeInTheDocument()
    expect(screen.getByTitle('Build API').querySelector('[data-overallocated]')).toBeNull()
  })

  it('undoes and redoes changes', async () => {
    const user = await createRoadmapWithActivity()

    await user.click(screen.getByRole('button', { name: /Undo/ }))
    expect(screen.queryByRole('button', { name: 'Build API' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Redo/ }))
    expect(screen.getByRole('button', { name: 'Build API' })).toBeInTheDocument()
  })
})

/** Drags across the timeline from one sprint to another, on the given row (0 is the first row). */
function dragAcrossTimeline(fromSprint: number, toSprint: number, row = 0) {
  // jsdom lays nothing out, so the timeline body sits at 0,0. Labels are 280px wide and sprints 88px.
  const body = screen.getByTitle('Drag across the timeline to add an activity')
  const x = (sprint: number) => 280 + (sprint - 1) * 88 + 10
  const y = row * 36 + 10
  fireEvent.pointerDown(body, { button: 0, pointerType: 'mouse', pointerId: 1, clientX: x(fromSprint), clientY: y })
  fireEvent.pointerMove(body, { pointerType: 'mouse', pointerId: 1, clientX: x(toSprint), clientY: y })
  fireEvent.pointerUp(body, { pointerType: 'mouse', pointerId: 1, clientX: x(toSprint), clientY: y })
}

describe('adding an activity by dragging on the timeline', () => {
  it('fills in the sprints and creates a new epic and feature on the spot', async () => {
    const user = await createRoadmapWithTeam()

    dragAcrossTimeline(3, 5)
    expect(screen.getByRole('heading', { name: 'New activity' })).toBeInTheDocument()
    // Values are zero-based sprint indexes: the third sprint is 2.
    expect(screen.getByLabelText('Start sprint')).toHaveValue('2')
    expect(screen.getByLabelText('Sprints')).toHaveValue(3)

    await user.type(screen.getByLabelText('Name'), 'Build API')
    await user.selectOptions(screen.getByLabelText('Epic'), '+ New epic…')
    await user.type(screen.getByLabelText('New epic name'), 'Payments')
    await user.type(screen.getByLabelText('New feature name'), 'Checkout')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(screen.getByRole('button', { name: 'Payments' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Build API' })).toBeInTheDocument()
  })

  it('adds an activity with no epic or feature', async () => {
    const user = await createRoadmapWithTeam()

    dragAcrossTimeline(1, 2)
    await user.type(screen.getByLabelText('Name'), 'Spike')
    expect(screen.getByLabelText('Epic')).toHaveDisplayValue('None')
    await user.click(screen.getByRole('button', { name: 'Create' }))

    expect(screen.getByText('Ungrouped')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Spike' })).toBeInTheDocument()
  })

  it('starts in the feature of the row the drag began on', async () => {
    const user = await createRoadmapWithActivity()

    // Rows: Payments, Checkout, Build API. Drag on the Checkout row.
    dragAcrossTimeline(2, 3, 1)
    expect(screen.getByLabelText('Epic')).toHaveDisplayValue('Payments')
    expect(screen.getByLabelText('Feature')).toHaveDisplayValue('Checkout')
    await user.click(screen.getByRole('button', { name: 'Close panel' }))
  })

  it('ignores a click without a drag', async () => {
    await createRoadmapWithTeam()
    const body = screen.getByTitle('Drag across the timeline to add an activity')
    fireEvent.pointerDown(body, { button: 0, pointerType: 'mouse', pointerId: 1, clientX: 400, clientY: 10 })
    fireEvent.pointerUp(body, { pointerType: 'mouse', pointerId: 1, clientX: 400, clientY: 10 })
    expect(screen.queryByRole('heading', { name: 'New activity' })).not.toBeInTheDocument()
  })
})

describe('splitting points between sprints', () => {
  it('allows a split that leaves points unallocated, with a warning on the form and the row', async () => {
    const user = await createRoadmapWithActivity()

    await user.click(screen.getAllByRole('button', { name: 'Build API' })[0])
    const split = screen.getByRole('heading', { name: 'Points per sprint' }).closest('section')!
    const sprintOne = within(split).getByRole('spinbutton')
    await user.clear(sprintOne)
    await user.type(sprintOne, '8')
    expect(within(split).getByRole('alert')).toHaveTextContent('4 of 12 points are not allocated to a sprint')

    await user.click(within(split).getByRole('button', { name: 'Apply split' }))
    expect(screen.getByTitle('4 of 12 points are not allocated to a sprint')).toHaveTextContent('8/12 pts')
    expect(screen.getByTitle('Alpha: 8 of 10 points')).toBeInTheDocument()
  })
})

describe('reopening the app', () => {
  it('opens the last roadmap used', async () => {
    const user = userEvent.setup()
    const { services, unmount } = renderApp()
    await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'First plan')
    await user.click(screen.getByRole('button', { name: 'Create roadmap' }))
    expect(await screen.findByRole('button', { name: '+ Activity' })).toBeInTheDocument()

    // Going back to the list does not forget it.
    await user.click(screen.getByTitle('Back to all roadmaps'))
    await screen.findByPlaceholderText('e.g. Platform 2027')
    unmount()

    renderApp(services)
    expect(await screen.findByRole('button', { name: '+ Activity' })).toBeInTheDocument()
    expect(screen.getByText('First plan')).toBeInTheDocument()
  })

  it('shows the list when the last roadmap was deleted', async () => {
    const user = userEvent.setup()
    const { services, unmount } = renderApp()
    await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'Doomed plan')
    await user.click(screen.getByRole('button', { name: 'Create roadmap' }))
    await screen.findByRole('button', { name: '+ Activity' })
    unmount()

    const [summary] = await services.roadmapRepository.list()
    await services.roadmapRepository.delete(summary.id)
    renderApp(services)
    expect(await screen.findByPlaceholderText('e.g. Platform 2027')).toBeInTheDocument()
    expect((await services.preferencesRepository.load()).lastRoadmapId).toBe('')
  })
})

describe('history', () => {
  it('badges undo entries but not ordinary edits', async () => {
    const user = await createRoadmapWithActivity()
    await user.click(screen.getByRole('button', { name: /Undo/ }))
    await user.click(screen.getByRole('button', { name: 'History' }))

    const entries = screen.getAllByRole('listitem')
    expect(entries[0]).toHaveTextContent('Undid: Added activity "Build API"')
    expect(within(entries[0]).getByText('Undo')).toBeInTheDocument()
    expect(entries[1]).toHaveTextContent('Added activity "Build API"')
    expect(within(entries[1]).queryByText('Edit')).not.toBeInTheDocument()
  })
})

describe('activity colours', () => {
  it('gives a new activity a colour, which can be changed in its form', async () => {
    const user = await createRoadmapWithActivity()
    const bar = screen.getByTitle(/^Build API/)
    const handle = () => bar.firstElementChild as HTMLElement
    expect(handle().style.backgroundColor).toMatch(/^rgb\(/)

    await user.click(screen.getByRole('button', { name: 'Build API' }))
    fireEvent.input(screen.getByLabelText('Colour'), { target: { value: '#112233' } })
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(handle().style.backgroundColor).toBe('rgb(17, 34, 51)')
  })
})

describe('grouping by team', () => {
  it('shows activities under their team, still under their epic and feature', async () => {
    const user = await createRoadmapWithActivity()
    await user.click(screen.getByRole('button', { name: 'Team' }))

    expect(screen.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 activity')).toBeInTheDocument()
    const labels = Array.from(document.querySelectorAll('[data-row-label]'), (label) => label.textContent)
    expect(labels.findIndex((text) => text?.includes('Alpha'))).toBe(0)
    expect(labels.findIndex((text) => text?.includes('Payments'))).toBe(1)
    expect(labels.findIndex((text) => text?.includes('Checkout'))).toBe(2)
    expect(labels.findIndex((text) => text?.includes('Build API'))).toBe(3)
  })

  it("ends each team's section with its capacity row, instead of listing capacity at the bottom", async () => {
    const user = await createRoadmapWithActivity()
    await user.click(screen.getByRole('button', { name: 'Team' }))

    const labels = Array.from(document.querySelectorAll('[data-row-label]'), (label) => label.textContent ?? '')
    expect(labels.at(-1)).toContain('Alpha')
    expect(labels.at(-1)).toContain('capacity')
    expect(labels.filter((text) => text.includes('capacity'))).toHaveLength(1)
    expect(labels.findIndex((text) => text.includes('capacity'))).toBe(labels.findIndex((text) => text.includes('Build API')) + 1)
  })

  it('preselects the team when drawing on a team row', async () => {
    const user = await createRoadmapWithTeam()
    await user.click(screen.getByRole('button', { name: 'Team' }))

    dragAcrossTimeline(1, 2, 0)
    expect(screen.getByLabelText('Team')).toHaveDisplayValue('Alpha')
    expect(screen.getByLabelText('Epic')).toHaveDisplayValue('None')
  })
})

describe('damaged roadmaps', () => {
  async function servicesWithDamagedRoadmap() {
    const user = userEvent.setup()
    const { services, unmount } = renderApp()
    await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'Tampered plan')
    await user.click(screen.getByRole('button', { name: 'Create roadmap' }))
    await screen.findByRole('button', { name: '+ Activity' })
    unmount()

    // Change the stored data behind the app's back, as another program or extension could.
    const [summary] = await services.roadmapRepository.list()
    const document = structuredClone(await services.roadmapRepository.get(summary.id))!
    document.branches.main.roadmap.activities.evil = {
      id: 'evil', featureId: null, teamId: 'gone', name: 'Evil', startChunk: 0, chunkSpan: 1e9, totalPoints: 1, manualAllocation: null, color: '#3366aa',
    }
    await services.roadmapRepository.save(document)
    return { user, services, id: summary.id }
  }

  it('shows an error instead of opening the remembered roadmap, and forgets it on the way back', async () => {
    const { user, services } = await servicesWithDamagedRoadmap()
    renderApp(services)

    expect(await screen.findByRole('alert')).toHaveTextContent('This roadmap cannot be opened')
    await user.click(screen.getByRole('button', { name: 'Back to roadmaps' }))

    expect(await screen.findByText('Damaged roadmap')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open' })).not.toBeInTheDocument()
    expect((await services.preferencesRepository.load()).lastRoadmapId).toBe('')
  })

  it('never saves over the damaged data', async () => {
    const { services, id } = await servicesWithDamagedRoadmap()
    renderApp(services)
    await screen.findByRole('alert')
    await expect(services.roadmapRepository.get(id)).rejects.toThrow('activities.evil')
  })
})

describe('roadmaps saved by a newer version of the app', () => {
  it('asks to reload instead of calling the roadmap damaged, and offers no delete', async () => {
    const user = userEvent.setup()
    const { services, unmount } = renderApp()
    await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'Future plan')
    await user.click(screen.getByRole('button', { name: 'Create roadmap' }))
    await screen.findByRole('button', { name: '+ Activity' })
    unmount()

    // As if another window, already updated, saved it in a newer format.
    const [summary] = await services.roadmapRepository.list()
    const document = structuredClone(await services.roadmapRepository.get(summary.id))!
    await services.roadmapRepository.save({ ...document, schemaVersion: document.schemaVersion + 1 })
    renderApp(services)

    expect(await screen.findByRole('alert')).toHaveTextContent('Splatter needs to update')
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Back to roadmaps' }))

    expect(await screen.findByText('Roadmap from a newer version')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    // Still remembered, so it opens by itself once the app has updated.
    expect((await services.preferencesRepository.load()).lastRoadmapId).toBe(summary.id)
  })
})

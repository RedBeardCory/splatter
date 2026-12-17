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

describe('grouping by team', () => {
  it('shows activities under their team', async () => {
    const user = await createRoadmapWithActivity()
    await user.click(screen.getByRole('button', { name: 'Team' }))

    expect(screen.getByRole('button', { name: 'Team' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('1 activity')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Payments' })).not.toBeInTheDocument()
    expect(screen.getByTitle('Payments › Checkout')).toHaveTextContent('Checkout')
    expect(screen.getAllByRole('button', { name: 'Build API' }).length).toBeGreaterThan(0)
  })

  it('preselects the team when drawing on a team row', async () => {
    const user = await createRoadmapWithTeam()
    await user.click(screen.getByRole('button', { name: 'Team' }))

    dragAcrossTimeline(1, 2, 0)
    expect(screen.getByLabelText('Team')).toHaveDisplayValue('Alpha')
    expect(screen.getByLabelText('Epic')).toHaveDisplayValue('None')
  })
})

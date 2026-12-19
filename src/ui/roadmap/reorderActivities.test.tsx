import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeActivity, makeTeam, roadmapWith } from '../../test/builders'
import { renderApp } from '../../test/renderApp'
import { ROW_HEIGHT } from './layout'

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
})

/** Opens a stored roadmap in which Alpha, Beta and Gamma (in that order) are under one feature, and Solo is alone under another. */
async function openRoadmapWithActivities() {
  const user = userEvent.setup()
  const { services, unmount } = renderApp()
  await user.type(await screen.findByPlaceholderText('e.g. Platform 2027'), 'Ordered plan')
  await user.click(screen.getByRole('button', { name: 'Create roadmap' }))
  await screen.findByRole('button', { name: '+ Activity' })
  unmount()

  const [summary] = await services.roadmapRepository.list()
  const document = structuredClone(await services.roadmapRepository.get(summary.id))!
  const roadmap = roadmapWith([
    makeActivity({ id: 'alpha', name: 'Alpha', startChunk: 0 }),
    makeActivity({ id: 'beta', name: 'Beta', startChunk: 1 }),
    makeActivity({ id: 'gamma', name: 'Gamma', startChunk: 2 }),
    makeActivity({ id: 'solo', name: 'Solo', featureId: 'feature-2', startChunk: 0 }),
  ])
  roadmap.features['feature-2'] = { id: 'feature-2', epicId: 'epic-1', name: 'Other feature' }
  roadmap.teams['team-1'] = makeTeam()
  document.branches.main.roadmap = { ...document.branches.main.roadmap, ...roadmap, settings: document.branches.main.roadmap.settings }
  await services.roadmapRepository.save(document)
  renderApp(services)
  await screen.findByRole('button', { name: 'Alpha' })
  return user
}

const listed = () => screen.getAllByRole('button', { name: /^(Alpha|Beta|Gamma|Solo)$/ }).map((button) => button.textContent)
const handle = (name: string) => screen.getByRole('button', { name: `Reorder ${name}` })

describe('reordering activities on the roadmap', () => {
  it('lists the activities in their saved order to begin with', async () => {
    await openRoadmapWithActivities()
    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])
  })

  it('moves an activity down and up with the arrow keys, and keeps the handle focused', async () => {
    await openRoadmapWithActivities()

    fireEvent.keyDown(handle('Alpha'), { key: 'ArrowDown' })
    expect(listed()).toEqual(['Beta', 'Alpha', 'Gamma', 'Solo'])
    await vi.waitFor(() => expect(handle('Alpha')).toHaveFocus())

    fireEvent.keyDown(handle('Gamma'), { key: 'ArrowUp' })
    expect(listed()).toEqual(['Beta', 'Gamma', 'Alpha', 'Solo'])

    fireEvent.keyDown(handle('Alpha'), { key: 'Home' })
    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])
    fireEvent.keyDown(handle('Alpha'), { key: 'End' })
    expect(listed()).toEqual(['Beta', 'Gamma', 'Alpha', 'Solo'])
  })

  it('does nothing at the ends of the group', async () => {
    await openRoadmapWithActivities()
    fireEvent.keyDown(handle('Alpha'), { key: 'ArrowUp' })
    fireEvent.keyDown(handle('Gamma'), { key: 'ArrowDown' })
    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])
  })

  it('moves an activity by dragging its handle, snapping to whole rows', async () => {
    await openRoadmapWithActivities()
    const alpha = handle('Alpha')

    fireEvent.pointerDown(alpha, { button: 0, pointerType: 'mouse', pointerId: 1, clientY: 100 })
    fireEvent.pointerMove(alpha, { pointerType: 'mouse', pointerId: 1, clientY: 100 + ROW_HEIGHT * 1.6 })
    expect(screen.getByTestId('reorder-drop-line')).toBeInTheDocument()
    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])

    fireEvent.pointerUp(alpha, { pointerType: 'mouse', pointerId: 1, clientY: 100 + ROW_HEIGHT * 1.6 })
    expect(screen.queryByTestId('reorder-drop-line')).not.toBeInTheDocument()
    expect(listed()).toEqual(['Beta', 'Gamma', 'Alpha', 'Solo'])
  })

  it('changes nothing when dropped where it started, and does not open the activity', async () => {
    await openRoadmapWithActivities()
    const beta = handle('Beta')
    fireEvent.pointerDown(beta, { button: 0, pointerType: 'mouse', pointerId: 1, clientY: 100 })
    fireEvent.pointerMove(beta, { pointerType: 'mouse', pointerId: 1, clientY: 100 + ROW_HEIGHT * 0.3 })
    fireEvent.pointerUp(beta, { pointerType: 'mouse', pointerId: 1, clientY: 100 + ROW_HEIGHT * 0.3 })

    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])
    expect(screen.queryByRole('heading', { name: /Edit activity/ })).not.toBeInTheDocument()
  })

  it('does not offer a handle to an activity that is alone under its feature', async () => {
    await openRoadmapWithActivities()
    expect(screen.queryByRole('button', { name: 'Reorder Solo' })).not.toBeInTheDocument()
  })

  it('undoes and redoes a reorder', async () => {
    const user = await openRoadmapWithActivities()
    fireEvent.keyDown(handle('Gamma'), { key: 'Home' })
    expect(listed()).toEqual(['Gamma', 'Alpha', 'Beta', 'Solo'])

    await user.click(screen.getByRole('button', { name: /Undo/ }))
    expect(listed()).toEqual(['Alpha', 'Beta', 'Gamma', 'Solo'])
    await user.click(screen.getByRole('button', { name: /Redo/ }))
    expect(listed()).toEqual(['Gamma', 'Alpha', 'Beta', 'Solo'])
  })
})

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { renderApp } from '../../test/renderApp'
import { CodeBox } from './CodeBox'

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('joining from a scanned join link', () => {
  it('opens the join dialog with the invite filled in, and clears it from the address bar', async () => {
    window.history.replaceState(null, '', '/#join=SPL1-scanned')
    renderApp()

    await screen.findByRole('heading', { name: 'Join a shared roadmap' })
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Code to paste')).toHaveValue('SPL1-scanned')
    expect(within(dialog).getByRole('button', { name: 'Create reply code' })).toBeEnabled()
    expect(window.location.hash).toBe('')
  })

  it('offers to scan an invite instead of pasting it', async () => {
    const user = userEvent.setup()
    renderApp()
    await screen.findByRole('button', { name: 'Join a shared roadmap…' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Join a shared roadmap…' }))
    expect(screen.getByRole('button', { name: 'Scan QR code' })).toBeInTheDocument()
  })
})

describe('showing a code', () => {
  it('draws the QR code next to the copyable text', () => {
    render(<CodeBox code="SPL1-abc" qrValue="https://splatter.example/#join=SPL1-abc" qrLabel="Invite QR code" />)
    const qr = screen.getByRole('img', { name: 'Invite QR code' })
    expect(qr.querySelector('path')?.getAttribute('d')).toMatch(/^M\d/)
    expect(screen.getByLabelText('Connection code')).toHaveValue('SPL1-abc')
  })
})

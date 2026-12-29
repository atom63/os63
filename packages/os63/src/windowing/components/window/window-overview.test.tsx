import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import type { AppDefinition } from '../../core/types'
import { useWindowManager } from './stores/window-manager'
import { WindowOverview } from './window-overview'

const apps: AppDefinition[] = ['Finder', 'Notes'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  name,
}))

const manager = () => useWindowManager.getState()
const front = () => manager().windows.get(manager().focusedWindowId ?? '')?.appId

describe('WindowOverview', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    useWindowManager.setState({ apps: new Map(), isOverviewOpen: false, windows: new Map() })
    for (const app of apps) {
      manager().registerApp(app)
      manager().launchApp(app.id, {})
    }
    render(
      <Os63Provider apps={apps}>
        <WindowOverview />
      </Os63Provider>
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('starts at the window in front, and picks another', async () => {
    act(() => manager().toggleOverview())
    expect(screen.getByRole('dialog', { name: 'Mission Control' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Notes' })).toHaveFocus()

    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    expect(front()).toBe('finder')
    expect(manager().isOverviewOpen).toBe(false)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('outlines a window with the corner the window has, at its size there', () => {
    const { focusedWindowId } = manager()
    const frame = document.createElement('div')
    frame.dataset.windowId = focusedWindowId ?? ''
    frame.dataset.windowFrame = ''
    frame.innerHTML = '<div data-slot="window" style="border-top-left-radius: 20px"></div>'
    document.body.append(frame)
    act(() => manager().toggleOverview())
    const target = screen.getByRole('button', { name: 'Notes' })
    const { width } = manager().windows.get(focusedWindowId ?? '')?.size ?? { width: 0 }
    const scale = Number.parseFloat(target.style.width) / width
    expect(Number.parseFloat(target.style.borderRadius)).toBeCloseTo(20 * scale, 1)
    frame.remove()
  })

  // A phone has no traffic lights, so this is where an app is closed.
  it('closes a window from its card on a phone, and only there', async () => {
    act(() => manager().toggleOverview())
    expect(screen.queryByRole('button', { name: 'Close Notes' })).toBeNull()

    act(() => {
      vi.stubGlobal('innerWidth', 390)
      window.dispatchEvent(new Event('resize'))
      manager().toggleOverview()
    })
    act(() => manager().toggleOverview())
    await userEvent.click(await screen.findByRole('button', { name: 'Close Notes' }))
    expect([...manager().windows.values()].map(({ appId }) => appId)).toEqual(['finder'])
  })

  it('gives way to a window that opens or comes to the front', () => {
    act(() => manager().openOverview('finder'))
    act(() => void manager().launchApp('notes', {}))
    expect(manager().isOverviewOpen).toBe(false)
  })

  it('goes on from the window in front when the one with the focus leaves', async () => {
    act(() => manager().toggleOverview())
    act(() => manager().minimizeWindow(manager().focusedWindowId ?? ''))
    expect(screen.getByRole('button', { name: 'Finder' })).toHaveFocus()

    act(() => screen.getByRole('button', { name: 'Finder' }).blur())
    await userEvent.keyboard('{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Finder' })).toHaveFocus()
  })

  it('shows the windows of one app, and all of them the next time', async () => {
    act(() => manager().openOverview('finder'))
    expect(screen.getByRole('dialog', { name: 'Finder windows' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Notes' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Desktop' }))
    expect(front()).toBe('notes')
    act(() => manager().toggleOverview())
    expect(screen.getByRole('button', { name: 'Notes' })).toBeVisible()
  })
})

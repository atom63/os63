import { fireEvent, render as rtlRender, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type { AppDefinition } from '../../../windowing/core/types'
import { AppsContent } from './apps-content'
import { useAppsLauncherState } from './use-apps-launcher-state'

const gridBehavior: OsAppCenterBehavior = {
  defaultView: 'grid',
  showAllApps: true,
  showPinned: false,
  showRecommended: false,
  showSearch: true,
  triggerPlacement: 'dock',
  variant: 'apps',
  width: 'wide',
}

function app(id: string, name: string, extra: Partial<AppDefinition> = {}): AppDefinition {
  return { component: () => null, description: `${name} app`, icon: 'apps', id, name, ...extra }
}

function render(ui: ReactElement) {
  return rtlRender(<Os63Provider apps={[]}>{ui}</Os63Provider>)
}

const apps = [app('notes', 'Notes'), app('timeline', 'Timeline'), app('photos', 'Photos')]

function Harness({
  behavior = gridBehavior,
  onClose = () => {},
  onLaunchApp,
}: {
  behavior?: OsAppCenterBehavior
  onClose?: () => void
  onLaunchApp: (appId: string) => void
}) {
  const state = useAppsLauncherState({ apps, behavior, isOpen: true, onClose, onLaunchApp })
  return <AppsContent behavior={behavior} state={state} />
}

describe('app launcher search', () => {
  it('opens the only remaining result when Enter is pressed', () => {
    const onLaunchApp = vi.fn()
    const onClose = vi.fn()
    render(<Harness onClose={onClose} onLaunchApp={onLaunchApp} />)

    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    fireEvent.change(search, { target: { value: 'time' } })
    fireEvent.keyDown(search, { key: 'Enter' })

    expect(onLaunchApp).toHaveBeenCalledWith('timeline', undefined)
    expect(onClose).toHaveBeenCalled()
  })

  it('opens the first result in the order the grid shows them', () => {
    const onLaunchApp = vi.fn()
    render(<Harness onLaunchApp={onLaunchApp} />)

    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    fireEvent.change(search, { target: { value: 'o' } })
    fireEvent.keyDown(search, { key: 'Enter' })

    // Notes and Photos match; the grid sorts by name, so Notes comes first.
    expect(onLaunchApp).toHaveBeenCalledWith('notes', undefined)
  })

  it('opens the first pinned result when the pinned section leads', () => {
    const onLaunchApp = vi.fn()
    const pinnedApps = [app('notes', 'Notes'), app('timeline', 'Timeline', { isPinned: true })]
    function PinnedHarness() {
      const behavior = { ...gridBehavior, showPinned: true }
      const state = useAppsLauncherState({
        apps: pinnedApps,
        behavior,
        isOpen: true,
        onClose: () => {},
        onLaunchApp,
      })
      return <AppsContent behavior={behavior} state={state} />
    }
    render(<PinnedHarness />)

    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    fireEvent.change(search, { target: { value: 'e' } })
    fireEvent.keyDown(search, { key: 'Enter' })

    expect(onLaunchApp).toHaveBeenCalledWith('timeline', undefined)
  })

  it('does nothing on Enter without a query or a match', () => {
    const onLaunchApp = vi.fn()
    render(<Harness onLaunchApp={onLaunchApp} />)

    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    fireEvent.keyDown(search, { key: 'Enter' })
    fireEvent.change(search, { target: { value: 'zzz' } })
    fireEvent.keyDown(search, { key: 'Enter' })

    expect(onLaunchApp).not.toHaveBeenCalled()
  })

  it('leaves Enter alone while an input method is composing', () => {
    const onLaunchApp = vi.fn()
    render(<Harness onLaunchApp={onLaunchApp} />)

    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    fireEvent.change(search, { target: { value: 'time' } })
    fireEvent.keyDown(search, { isComposing: true, key: 'Enter' })

    expect(onLaunchApp).not.toHaveBeenCalled()
  })

  it('shows each app once when every app is pinned', () => {
    const onLaunchApp = vi.fn()
    const pinnedApps = apps.map(entry => ({ ...entry, isPinned: true }))
    function AllPinnedHarness() {
      const behavior = { ...gridBehavior, showPinned: true }
      const state = useAppsLauncherState({
        apps: pinnedApps,
        behavior,
        isOpen: true,
        onClose: () => {},
        onLaunchApp,
      })
      return <AppsContent behavior={behavior} state={state} />
    }
    render(<AllPinnedHarness />)

    expect(screen.queryByText('Pinned')).toBeNull()
    expect(screen.getAllByText('Notes')).toHaveLength(1)
  })
})

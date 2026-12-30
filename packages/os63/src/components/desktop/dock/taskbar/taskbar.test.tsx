import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../../provider'
import { type AppDefinition, useWindowManager } from '../../../../windowing'
import { changeTaskbarSettings } from '../../../../stores/taskbar-store'
import { LAUNCHER_SCROLL_CLASSES } from '../config'
import { Taskbar } from './taskbar'

const apps: AppDefinition[] = ['Finder', 'Notes'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  isPinned: true,
  name,
}))

function renderTaskbar(width: number) {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('matchMedia', () => ({
    addEventListener() {},
    matches: width < 768,
    removeEventListener() {},
  }))
  useWindowManager.setState({ apps: new Map(), windows: new Map() })
  for (const app of apps) useWindowManager.getState().registerApp(app)
  render(
    <Os63Provider apps={apps} system="windows">
      <Taskbar openLauncherFlyout={null} toggleLauncherFlyout={() => {}} />
    </Os63Provider>
  )
}

describe('Taskbar', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())

  it('ends with the clock on a desktop', () => {
    renderTaskbar(1280)
    expect(screen.getByRole('button', { name: /^Calendar/ })).toBeTruthy()
  })

  it('leaves out what Settings turned off', () => {
    changeTaskbarSettings({ showsTaskView: false, showsWidgets: false })
    renderTaskbar(1280)
    expect(screen.queryByRole('button', { name: 'Task View' })).toBeNull()
    expect(screen.queryByRole('button', { name: /widgets/i })).toBeNull()
    expect(screen.getByRole('button', { name: 'Notes' })).toBeTruthy()
    changeTaskbarSettings({ showsTaskView: true, showsWidgets: true })
  })

  // The whole bar scrolled on a phone, so an icon at one end was always cut off.
  it('scrolls only the apps on a phone, between Start and Quick Settings', () => {
    renderTaskbar(390)
    const bar = screen.getByRole('toolbar')
    const middle = bar.querySelector('[data-taskbar-zone="center"]')
    expect(bar.className).not.toContain(LAUNCHER_SCROLL_CLASSES)
    expect(middle?.className).toContain(LAUNCHER_SCROLL_CLASSES)
    expect(middle?.contains(screen.getByRole('button', { name: 'Notes' }))).toBe(true)
    expect(middle?.contains(screen.getByRole('button', { name: /^Quick settings/ }))).toBe(false)
    expect(middle?.contains(screen.getByRole('button', { name: /Start|Open Apps/ }))).toBe(false)
    expect(screen.queryByRole('button', { name: /^Calendar/ })).toBeNull()
  })
})

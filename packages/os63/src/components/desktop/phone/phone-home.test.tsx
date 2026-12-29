import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { DesktopFilesConfig } from '../../../core/desktop-files'
import { Os63Provider } from '../../../provider'
import { useDesktopItemsStore } from '../../../stores/desktop-items-store'
import { PhoneHome } from './phone-home'

const onOpen = vi.fn()
const files: DesktopFilesConfig = {
  files: [{ icon: null, id: 'plan', isFolder: false, name: 'Plan' }],
  getDesktopMenu: () => [],
  getDropEffect: () => null,
  getFileMenu: () => [],
  getMenus: () => [],
  onDragEnd: () => {},
  onDragStart: () => {},
  onDrop: () => {},
  onOpen,
  onRename: () => {},
}

beforeEach(() => {
  onOpen.mockClear()
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('matchMedia', () => ({
    addEventListener() {},
    matches: false,
    removeEventListener() {},
  }))
  useDesktopItemsStore.getState().syncFiles(['plan'])
  render(
    <Os63Provider apps={[]} desktopFiles={files}>
      <PhoneHome />
    </Os63Provider>
  )
})
afterEach(() => {
  act(() => useDesktopItemsStore.getState().clearSelection())
  vi.unstubAllGlobals()
})

const plan = () => screen.getByRole('option', { name: 'Plan' })

it('opens a file with one press', () => {
  fireEvent.pointerDown(plan())
  fireEvent.click(plan())
  expect(onOpen).toHaveBeenCalledWith('plan')
})

// The File menu acts on the selected file, Move to Trash too, so nobody may have to guess which it is.
it('shows which file the menus act on, and forgets it with a press beside it', () => {
  act(() => plan().focus())
  expect(plan()).toHaveAttribute('aria-selected', 'true')
  expect(useDesktopItemsStore.getState().selectedItemId).not.toBeNull()

  fireEvent.pointerDown(screen.getByRole('region', { name: 'Home screen' }))
  expect(plan()).toHaveAttribute('aria-selected', 'false')
  expect(useDesktopItemsStore.getState().selectedItemId).toBeNull()
})

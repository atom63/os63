import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import { useWindowManager } from '../../../windowing'
import type { AppDefinition } from '../../../windowing/core/types'
import { AppsLauncher } from './apps-launcher'
import { getNextAppIndex } from './apps-panel'

function app(id: string, name: string, extra: Partial<AppDefinition> = {}): AppDefinition {
  return { component: () => null, description: `${name} app`, icon: 'apps', id, name, ...extra }
}

const apps = [app('notes', 'Notes'), app('timeline', 'Timeline'), app('photos', 'Photos')]

function open(variant: 'apps' | 'start-menu', list = apps) {
  const onClose = vi.fn()
  const onLaunchApp = vi.fn()
  const ui = (isOpen: boolean) => (
    <Os63Provider apps={[]}>
      <AppsLauncher
        apps={list}
        isOpen={isOpen}
        onClose={onClose}
        onLaunchApp={onLaunchApp}
        variant={variant}
      />
    </Os63Provider>
  )
  const { rerender, unmount } = render(ui(true))
  const setOpen = (isOpen: boolean) => rerender(ui(isOpen))
  const search = screen.getByRole('searchbox', { name: 'Search apps' })
  const type = (value: string) => fireEvent.change(search, { target: { value } })
  return { onClose, onLaunchApp, search, setOpen, type, unmount }
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({
    addEventListener: () => {},
    matches: false,
    removeEventListener: () => {},
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const tile = (name: string) => screen.getByRole('button', { name })

describe.each(['apps', 'start-menu'] as const)('search in the %s launcher', variant => {
  it('opens the first result with Enter', () => {
    const { onClose, onLaunchApp, search, type } = open(variant)
    type('time')
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onLaunchApp).toHaveBeenCalledWith('timeline', undefined)
    expect(onClose).toHaveBeenCalled()
  })

  it('puts a name that starts with the query before one that only mentions it', () => {
    const list = [app('art', 'Art', { description: 'Makes notes pretty' }), ...apps]
    const { onLaunchApp, search, type } = open(variant, list)
    type('note')
    expect(tile('Art')).toBeTruthy()
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onLaunchApp).toHaveBeenCalledWith('notes', undefined)
  })

  it('does nothing on Enter without a query or a match', () => {
    const { onLaunchApp, search, type } = open(variant)
    fireEvent.keyDown(search, { key: 'Enter' })
    type('zzz')
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onLaunchApp).not.toHaveBeenCalled()
    expect(screen.getAllByText('No apps found').length).toBeGreaterThan(0)
  })

  it('leaves Enter alone while an input method is composing', () => {
    const { onLaunchApp, search, type } = open(variant)
    type('time')
    fireEvent.keyDown(search, { isComposing: true, key: 'Enter' })
    expect(onLaunchApp).not.toHaveBeenCalled()
  })
})

it.each(['apps', 'start-menu'] as const)(
  'opens an app once from a closing %s launcher',
  variant => {
    const { onLaunchApp, setOpen } = open(variant)
    const notes = tile('Notes')
    fireEvent.click(notes)
    setOpen(false)
    // It is still there while it fades.
    fireEvent.click(notes)
    expect(notes.isConnected).toBe(true)
    expect(onLaunchApp).toHaveBeenCalledOnce()
  }
)

describe('Start menu', () => {
  it('opens the first pinned result when the pinned section leads', () => {
    const list = [app('notes', 'Notes'), app('timeline', 'Timeline', { isPinned: true })]
    const { onLaunchApp, search, type } = open('start-menu', list)
    type('e')
    fireEvent.keyDown(search, { key: 'Enter' })
    // One letter has to start a word, and only a description does.
    expect(onLaunchApp).not.toHaveBeenCalled()
    type('app')
    fireEvent.keyDown(search, { key: 'Enter' })
    expect(onLaunchApp).toHaveBeenCalledWith('timeline', undefined)
  })

  it('shows each app once when every app is pinned', () => {
    open(
      'start-menu',
      apps.map(entry => ({ ...entry, isPinned: true }))
    )
    expect(screen.getByRole('heading', { name: 'Pinned' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'All' })).toBeNull()
    expect(screen.getAllByText('Notes')).toHaveLength(1)
  })
})

// It opened the app alone, without the document.
it('opens a recent document from the Start menu', () => {
  const launchApp = vi.fn()
  useWindowManager.setState({ launchApp })
  render(
    <Os63Provider apps={[]}>
      <AppsLauncher
        apps={apps}
        isOpen
        onClose={() => {}}
        onLaunchApp={() => {}}
        recentDocuments={[
          {
            appId: 'photos',
            id: 'photos:/lake.webp',
            kind: 'image',
            lastOpenedAt: new Date(),
            title: 'Lake',
            url: '/lake.webp',
          },
        ]}
        variant="start-menu"
      />
    </Os63Provider>
  )
  fireEvent.click(screen.getByRole('button', { name: /^Lake/ }))
  expect(launchApp).toHaveBeenCalledWith(
    'photos',
    { images: ['/lake.webp'], initialIndex: 0, title: 'Lake' },
    expect.anything()
  )
})

describe('Apps panel', () => {
  it('starts in the search field, and moves over the apps with the arrow keys', () => {
    const { search } = open('apps')
    expect(document.activeElement).toBe(search)
    fireEvent.keyDown(search, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(tile('Notes'))
    fireEvent.keyDown(tile('Notes'), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tile('Photos'))
    fireEvent.keyDown(tile('Photos'), { key: 'ArrowUp' })
    expect(document.activeElement).toBe(search)
  })

  it('gives the keyboard back when it closes, but not when it opened an app', () => {
    const before = document.createElement('button')
    document.body.append(before)
    before.focus()
    const first = open('apps')
    expect(document.activeElement).toBe(first.search)
    first.unmount()
    expect(document.activeElement).toBe(before)

    const second = open('apps')
    fireEvent.click(tile('Notes'))
    second.unmount()
    expect(document.activeElement).toBe(document.body)
    before.remove()
  })

  it('sends a letter typed on an app to the search field', () => {
    const { search } = open('apps')
    tile('Photos').focus()
    fireEvent.keyDown(tile('Photos'), { key: 't' })
    expect(document.activeElement).toBe(search)
  })

  it('empties the field with Escape, then closes', () => {
    const { onClose, search, type } = open('apps')
    type('time')
    fireEvent.keyDown(search, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    expect((search as HTMLInputElement).value).toBe('')
    fireEvent.keyDown(search, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('starts afresh when it is opened again before it is gone', () => {
    const { setOpen, type } = open('apps')
    type('time')
    setOpen(false)
    setOpen(true)
    const search = screen.getByRole('searchbox', { name: 'Search apps' })
    expect((search as HTMLInputElement).value).toBe('')
    expect(document.activeElement).toBe(search)
  })

  it('keeps its keys from the window behind, wherever they are pressed', () => {
    const onKey = vi.fn()
    window.addEventListener('keydown', onKey)
    const { onClose, search } = open('apps')
    fireEvent.keyDown(search, { key: 'Backspace' })
    fireEvent.keyDown(search, { key: 'w', metaKey: true })
    search.blur()
    fireEvent.keyDown(document.body, { key: 'Backspace' })
    expect(onKey).not.toHaveBeenCalled()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
    window.removeEventListener('keydown', onKey)
  })

  it.each([{ key: 'k', metaKey: true }, { key: ',', ctrlKey: true }, { key: 'F3' }])(
    'gives way to a shortcut of the shell: $key',
    init => {
      const onKey = vi.fn()
      window.addEventListener('keydown', onKey)
      const { onClose, search } = open('apps')
      fireEvent.keyDown(search, init)
      expect(onKey).toHaveBeenCalledOnce()
      expect(onClose).toHaveBeenCalledOnce()
      window.removeEventListener('keydown', onKey)
    }
  )

  it('leaves the keys of the Dock alone, but closes with Escape from there', () => {
    const dockItem = document.createElement('button')
    document.body.append(dockItem)
    const { onClose, search } = open('apps')
    dockItem.focus()
    fireEvent.keyDown(dockItem, { key: 'n' })
    expect(document.activeElement).not.toBe(search)
    fireEvent.keyDown(dockItem, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
    dockItem.remove()
  })

  it('goes down to the end of a shorter row, and stops at the edges', () => {
    // Six apps: a row of four and a row of two.
    expect(getNextAppIndex('ArrowDown', -1, 6)).toBe(0)
    expect(getNextAppIndex('ArrowDown', 3, 6)).toBe(5)
    expect(getNextAppIndex('ArrowDown', 4, 6)).toBeNull()
    expect(getNextAppIndex('ArrowUp', 5, 6)).toBe(1)
    expect(getNextAppIndex('ArrowUp', 2, 6)).toBe(-1)
    expect(getNextAppIndex('ArrowRight', 5, 6)).toBeNull()
    expect(getNextAppIndex('ArrowLeft', 0, 6)).toBeNull()
    expect(getNextAppIndex('ArrowDown', -1, 0)).toBeNull()
  })
})

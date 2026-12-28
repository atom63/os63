import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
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
  const { unmount } = render(
    <Os63Provider apps={[]}>
      <AppsLauncher
        apps={list}
        isOpen
        onClose={onClose}
        onLaunchApp={onLaunchApp}
        variant={variant}
      />
    </Os63Provider>
  )
  const search = screen.getByRole('searchbox', { name: 'Search apps' })
  const type = (value: string) => fireEvent.change(search, { target: { value } })
  return { onClose, onLaunchApp, search, type, unmount }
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
    expect(screen.queryByText('Pinned')).toBeNull()
    expect(screen.getAllByText('Notes')).toHaveLength(1)
  })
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

  it('keeps its keys from the window behind, but not the shortcuts of the shell', () => {
    const onKey = vi.fn()
    document.addEventListener('keydown', onKey)
    const { search } = open('apps')
    fireEvent.keyDown(search, { key: 'Backspace' })
    fireEvent.keyDown(search, { key: 'w', metaKey: true })
    expect(onKey).not.toHaveBeenCalled()
    fireEvent.keyDown(search, { key: 'k', metaKey: true })
    expect(onKey).toHaveBeenCalledOnce()
    document.removeEventListener('keydown', onKey)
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

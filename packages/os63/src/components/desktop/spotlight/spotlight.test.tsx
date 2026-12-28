import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SearchItem } from '../../../core/search-items'
import { Os63Provider } from '../../../provider'
import { type AppDefinition, useWindowManager } from '../../../windowing'
import { Spotlight } from '.'

const apps: AppDefinition[] = ['Finder', 'Notes', 'Helper'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  isHelper: name === 'Helper',
  name,
}))

const onOpen = vi.fn()
const onClose = vi.fn()
const run = vi.fn()
const files: SearchItem[] = [
  {
    detail: 'Documents',
    group: 'Documents',
    icon: null,
    id: 'f',
    onOpen,
    title: 'Note to self.pdf',
  },
]
const menus = [
  {
    id: 'file',
    items: [
      { id: 'new-note', label: 'New Note', run },
      { disabled: true, id: 'note-off', label: 'Note Off', run },
    ],
    label: 'File',
  },
]

const show = (isMac = true) =>
  render(
    <Os63Provider apps={apps} getSearchItems={() => files}>
      <Spotlight isMac={isMac} isOpen menus={menus} onClose={onClose} />
    </Os63Provider>
  )

const getRows = () => screen.queryAllByRole('option').map(row => row.textContent)

describe('Spotlight', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      }
    )
    Element.prototype.getAnimations ??= () => []
    Element.prototype.scrollIntoView ??= () => {}
    useWindowManager.setState({ apps: new Map(), windows: new Map() })
    for (const app of apps) useWindowManager.getState().registerApp(app)
  })
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('is only a field on a Mac until something is typed', () => {
    show()
    expect(screen.getByRole('combobox', { name: 'Spotlight Search' })).toBeDefined()
    expect(getRows()).toEqual([])
  })

  it('finds apps, what the host has and commands that can run, under their headings', async () => {
    show()
    await userEvent.type(screen.getByRole('combobox'), 'note')
    expect(getRows()).toEqual(['Notes', 'Note to self.pdfDocuments', 'New NoteFile'])
    const groups = screen.getAllByRole('group')
    expect(groups).toHaveLength(3)
    expect(
      within(groups[1] ?? document.body).getByText('Documents', {
        selector: '[data-slot=command-group-label]',
      })
    ).toBeDefined()
  })

  it('opens the best fit with Enter, and closes', async () => {
    show()
    await userEvent.type(screen.getByRole('combobox'), 'self{Enter}')
    expect(onClose).toHaveBeenCalled()
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('does not list an app that others open', async () => {
    show()
    await userEvent.type(screen.getByRole('combobox'), 'helper')
    expect(getRows()).toEqual([])
    expect(screen.getByRole('status').textContent).toContain('helper')
  })

  it('keeps shortcuts from the window behind, but not those of the shell', async () => {
    const onKeyDown = vi.fn((event: KeyboardEvent) => event.key)
    window.addEventListener('keydown', onKeyDown)
    show()
    screen.getByRole('combobox').focus()
    await userEvent.keyboard('{Control>}fk{/Control}')
    window.removeEventListener('keydown', onKeyDown)
    expect(onKeyDown.mock.results.map(({ value }) => value as string)).not.toContain('f')
    expect(onKeyDown.mock.results.map(({ value }) => value as string)).toContain('k')
  })

  it('does not find a document only because it was open once', async () => {
    useWindowManager.setState({
      recentDocuments: [
        {
          appId: 'notes',
          id: 'old',
          kind: 'document',
          lastOpenedAt: new Date(0),
          title: 'Gone.pdf',
          url: '/gone.pdf',
        },
      ],
    })
    show()
    await userEvent.type(screen.getByRole('combobox'), 'gone')
    expect(getRows()).toEqual([])
    useWindowManager.setState({ recentDocuments: [] })
  })

  it('lists what was used last on Windows', async () => {
    act(() => void useWindowManager.getState().launchApp('finder'))
    show(false)
    await waitFor(() => expect(getRows()).toEqual(['Finder']))
  })
})

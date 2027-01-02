import { getNoteText, selectStickyNote, useNotesStore } from '@atom63/os63'
import { useWindowManager, WindowContent } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { StickyNoteWidget } from '@/os/widgets/sticky-note-widget'
import { getDateGroup } from './note-dates'
import { NotesApp } from './notes-app'

const line = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const write = (...lines: string[]) => {
  const id = useNotesStore.getState().create()
  useNotesStore.getState().update(id, { type: 'doc', content: lines.map(line) })
  return id
}

let width = 900
let windowId = ''

/** The title bar and its tools are the window's, so a test uses the menus. */
const run = (id: string) =>
  act(() =>
    listAppCommands(useWindowManager.getState().windows.get(windowId)?.menus ?? [])
      .find(command => command.id === id)
      ?.run?.()
  )

// The editor comes on its own. A render after this one has it at once.
beforeAll(() => import('./components/note-editor'))

beforeEach(() => {
  width = 900
  // The app reads its own width as it mounts, before a test can reach the element.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => width)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect() {}
      observe() {}
      unobserve() {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({
    addEventListener() {},
    matches: false,
    removeEventListener() {},
  }))
  // jsdom has no layout to scroll, and no animations.
  Element.prototype.scrollIntoView = () => undefined
  Element.prototype.getAnimations ??= () => []
  const { launchApp, registerApp } = useWindowManager.getState()
  registerApp({ component: () => null, icon: 'appNotes', id: 'test', name: 'Test' } as never)
  windowId = launchApp('test')?.id ?? ''
  useNotesStore.setState({ isDeletedShown: false, notes: [], selectedId: null })
})
afterEach(() => {
  act(() => useWindowManager.getState().closeWindow(windowId))
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

const renderNotes = () =>
  act(async () =>
    render(
      <UIProvider os="macos">
        <div data-window-frame>
          <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
            <NotesApp appId="notes" windowId={windowId} />
          </WindowContent>
        </div>
      </UIProvider>
    )
  )
const rows = () => screen.queryAllByRole('option').map(row => row.textContent)

const note = () => screen.getByRole('textbox', { name: 'Note' })

describe('Notes', () => {
  it('lists notes by their first line, and finds one by any of its words', async () => {
    write('Books', 'Thinking with Type')
    write('Shopping', 'Eggs')
    await renderNotes()
    expect(rows()).toEqual([expect.stringContaining('Shopping'), expect.stringContaining('Books')])
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'type' } })
    expect(rows()).toEqual([expect.stringContaining('Books')])
  })

  it('moves through the list with the arrow keys and shows the note', async () => {
    write('Books')
    write('Shopping')
    await renderNotes()
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'ArrowDown' })
    expect(note()).toHaveTextContent('Books')
  })

  it('keeps a deleted note until it is recovered', async () => {
    write('Books')
    write('Shopping')
    await renderNotes()
    run('delete-note')
    expect(rows()).toEqual([expect.stringContaining('Books')])
    expect(note()).toHaveTextContent('Books')

    run('deleted')
    expect(note()).toHaveTextContent('Shopping')
    expect(note()).toHaveAttribute('contenteditable', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Recover' }))
    run('notes')
    expect(rows()).toHaveLength(2)
  })

  it('asks before it deletes a note forever', async () => {
    useNotesStore.getState().trash(write('Books'))
    await renderNotes()
    run('deleted')
    run('delete-note')
    const dialog = await screen.findByRole('alertdialog')
    expect(useNotesStore.getState().notes).toHaveLength(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(useNotesStore.getState().notes).toHaveLength(0))
  })

  it('goes from the list to a note and back in a narrow window', async () => {
    width = 390
    write('Books')
    await renderNotes()
    expect(note().closest('[inert]')).not.toBeNull()
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Enter' })
    expect(note()).toHaveFocus()
    expect(note().closest('[inert]')).toBeNull()
    run('find')
    expect(screen.getByRole('searchbox')).toHaveFocus()
    expect(note().closest('[inert]')).not.toBeNull()
  })

  it('keeps the note open while a word it was found by changes', async () => {
    const id = write('Books', 'Thinking with Type')
    await renderNotes()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'type' } })
    const editor = note()
    act(() => useNotesStore.getState().update(id, { type: 'doc', content: [line('Books')] }))
    expect(rows()).toEqual([])
    expect(note()).toBe(editor)
  })

  it('opens the note, not the list, when asked from outside a narrow window', async () => {
    width = 390
    const id = write('Books')
    await renderNotes()
    act(() => useNotesStore.getState().open(id))
    expect(note().closest('[inert]')).toBeNull()
  })

  it('leaves the caret to a new note only once', async () => {
    write('Books')
    await renderNotes()
    run('new-note')
    const id = useNotesStore.getState().selectedId ?? ''
    await waitFor(() => expect(note()).toHaveFocus())
    act(() => useNotesStore.getState().update(id, { type: 'doc', content: [line('New')] }))
    const list = screen.getByRole('listbox')
    act(() => list.focus())
    fireEvent.keyDown(list, { key: 'ArrowDown' })
    fireEvent.keyDown(list, { key: 'ArrowUp' })
    await act(() => new Promise(resolve => setTimeout(resolve, 50)))
    expect(note()).toHaveTextContent('New')
    expect(list).toHaveFocus()
  })

  it('only shows the words of a note it does not know all of', async () => {
    const id = write('Books')
    const table = { type: 'table', content: [line('A cell')] }
    useNotesStore.getState().update(id, { type: 'doc', content: [line('Books'), table] })
    await renderNotes()
    expect(screen.queryByRole('textbox', { name: 'Note' })).toBeNull()
    expect(screen.getByText(/A cell/, { selector: 'p' })).toBeInTheDocument()
  })

  it('does not list an emptied sticky note', async () => {
    useNotesStore.getState().writeSticky('Milk')
    useNotesStore.getState().writeSticky('')
    await renderNotes()
    expect(rows()).toEqual([])
  })

  it('groups by calendar day, not by hours', async () => {
    const now = new Date(2026, 5, 15, 0, 30).getTime()
    expect(getDateGroup(new Date(2026, 5, 14, 23, 50).getTime(), now)).toBe('Yesterday')
    expect(getDateGroup(new Date(2026, 5, 9).getTime(), now)).toBe('Previous 7 Days')
    expect(getDateGroup(new Date(2026, 4, 20).getTime(), now)).toBe('Previous 30 Days')
    expect(getDateGroup(new Date(2025, 11, 1).getTime(), now)).toBe('2025')
  })
})

describe('the Sticky Note widget', () => {
  it('writes a note that an open Notes window follows', async () => {
    render(<StickyNoteWidget size="medium" />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Buy coffee' } })
    const sticky = selectStickyNote(useNotesStore.getState())
    act(() => useNotesStore.getState().select(sticky?.id ?? null))
    await renderNotes()
    fireEvent.change(screen.getByRole('textbox', { name: 'Sticky note' }), {
      target: { value: 'Buy tea' },
    })
    expect(note()).toHaveTextContent('Buy tea')
  })

  it('opens a note with formatting in Notes instead of writing over it', async () => {
    const original = useWindowManager.getState().launchApp
    const launchApp = vi.fn(() => null)
    useWindowManager.setState({ launchApp })
    render(<StickyNoteWidget size="medium" />)
    act(() => useNotesStore.getState().writeSticky('Plan'))
    const id = selectStickyNote(useNotesStore.getState())?.id ?? ''
    act(() =>
      useNotesStore.getState().update(id, {
        type: 'doc',
        content: [{ ...line('Plan'), type: 'heading', attrs: { level: 1 } }],
      })
    )
    fireEvent.click(screen.getByRole('textbox'))
    useWindowManager.setState({ launchApp: original })
    expect(launchApp).toHaveBeenCalledWith('notes')
    expect(useNotesStore.getState().selectedId).toBe(id)
    expect(getNoteText(selectStickyNote(useNotesStore.getState())?.doc ?? { type: 'doc' })).toBe(
      'Plan'
    )
  })
})

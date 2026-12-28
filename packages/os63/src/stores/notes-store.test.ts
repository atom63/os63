import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getNoteSummary, getNoteText, isPlainNote, toNoteDoc } from './note-doc'
import { isBlankSticky, selectStickyNote, useNotesStore } from './notes-store'

const store = () => useNotesStore.getState()
const texts = () => store().notes.map(note => getNoteText(note.doc))
const load = () => useNotesStore.setState({ notes: store().loadFromStorage(), selectedId: null })
const write = (text: string) => {
  const id = store().create()
  store().update(id, toNoteDoc(text))
  return id
}

// jsdom provides globalThis.localStorage as a stub object without setItem/getItem.
// Replace it with an in-memory implementation so storage helpers work in tests.
const createLocalStorageMock = () => {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      for (const key of Object.keys(store)) {
        delete store[key]
      }
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
  }
}

function reset() {
  vi.stubGlobal('localStorage', createLocalStorageMock())
  localStorage.clear()
  useNotesStore.setState({ notes: [], selectedId: null })
}

describe('notes store', () => {
  beforeEach(reset)

  afterEach(() => {
    try {
      localStorage.clear()
    } catch {}
    vi.unstubAllGlobals()
  })

  it('creates a note, selects it, and keeps it for the next visit', () => {
    const id = write('Hello\nWorld')
    expect(store().selectedId).toBe(id)
    load()
    expect(texts()).toEqual(['Hello\nWorld'])
  })

  it('puts the note edited last first', () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(1000)
      const first = write('first')
      vi.setSystemTime(2000)
      write('second')
      vi.setSystemTime(3000)
      store().update(first, toNoteDoc('first again'))
      expect(texts()).toEqual(['first again', 'second'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('brings back a deleted note as it was, until it is erased', () => {
    const id = write('Keep me')
    store().trash(id)
    load()
    expect(store().notes[0].deletedAt).toBeTypeOf('number')
    store().restore(id)
    expect(store().notes[0].deletedAt).toBeUndefined()
    expect(texts()).toEqual(['Keep me'])
    store().trash(id)
    store().erase(id)
    expect(store().notes).toEqual([])
  })

  it('shows a note in the folder it is in', () => {
    const kept = write('Kept')
    const deleted = write('Deleted')
    store().trash(deleted)
    store().showFolder(true)
    expect(store()).toMatchObject({ isDeletedShown: true, selectedId: deleted })
    store().select(kept)
    expect(store().isDeletedShown).toBe(false)
  })

  it('drops a new note that was left without a word, and no other', () => {
    const written = write('Words')
    store().create()
    store().select(written)
    expect(texts()).toEqual(['Words'])
    store().create()
    store().create()
    expect(store().notes).toHaveLength(2)
  })

  it('writes beside what another tab wrote, not over it', () => {
    write('Mine')
    const theirs = { createdAt: 1, doc: toNoteDoc('Theirs'), id: 'theirs', updatedAt: 1 }
    const saved = JSON.stringify([...store().notes, theirs])
    localStorage.setItem('os63:notes:v2', saved)
    window.dispatchEvent(new StorageEvent('storage', { key: 'os63:notes:v2', newValue: saved }))
    store().writeSticky('Sticky')
    load()
    expect(texts()).toEqual(expect.arrayContaining(['Mine', 'Theirs', 'Sticky']))
  })

  it.each(['[{"id":"a"}]', '[{"id":'])('keeps a copy of notes it cannot read: %s', saved => {
    localStorage.setItem('os63:notes:v2', saved)
    load()
    write('New')
    expect(JSON.parse(localStorage.getItem('os63:notes-damaged:v2') ?? '')).toBe(saved)
  })

  describe('coming from the notes with a title and plain text', () => {
    const old = (patch: object) => ({
      body: 'one\n\ntwo',
      createdAt: 1,
      id: 'old',
      title: 'Title',
      updatedAt: 2,
      ...patch,
    })

    it.each(['os63:notes:v1', 'os63-notes-v1'])('keeps every word saved under %s', key => {
      localStorage.setItem(
        key,
        JSON.stringify([
          old({}),
          old({ id: 'untitled', title: 'Untitled', updatedAt: 1 }),
          old({ body: '', id: 'bare', updatedAt: 0 }),
        ])
      )
      load()
      expect(store().notes.map(note => note.id)).toEqual(['old', 'untitled', 'bare'])
      expect(texts()).toEqual(['Title\none\n\ntwo', 'one\n\ntwo', 'Title'])
      expect(store().notes[0]).toMatchObject({ createdAt: 1, updatedAt: 2 })
    })

    it('reads them once, and leaves them where they were', () => {
      const saved = JSON.stringify([old({})])
      localStorage.setItem('os63:notes:v1', saved)
      load()
      store().trash('old')
      store().erase('old')
      load()
      expect(store().notes).toEqual([])
      expect(localStorage.getItem('os63:notes:v1')).toBe(saved)
    })
  })

  describe('the Sticky Note widget', () => {
    it('keeps what was on the widget, as a note', () => {
      localStorage.setItem('atom63-sticky-notes', JSON.stringify({ default: 'Buy milk' }))
      load()
      expect(getNoteText(selectStickyNote(store())?.doc ?? toNoteDoc(''))).toBe('Buy milk')
    })

    it('writes one note, and starts another once that one is deleted', () => {
      store().writeSticky('Buy')
      store().writeSticky('Buy milk')
      expect(texts()).toEqual(['Buy milk'])
      const id = store().notes[0].id
      store().trash(id)
      expect(selectStickyNote(store())).toBeUndefined()
      store().writeSticky('Call')
      store().restore(id)
      expect(getNoteText(selectStickyNote(store())?.doc ?? toNoteDoc(''))).toBe('Call')
    })

    it('stays the same note when it is emptied and written in again', () => {
      store().writeSticky('Buy milk')
      const { id } = store().notes[0]
      store().writeSticky('')
      expect(isBlankSticky(store().notes[0])).toBe(true)
      store().writeSticky('Buy tea')
      expect(store().notes).toMatchObject([{ id }])
      expect(texts()).toEqual(['Buy tea'])
    })
  })

  it('reads the title and the text out of a formatted note', () => {
    const text = (value: string, ...marks: string[]) => ({
      marks: marks.map(type => ({ type })),
      text: value,
      type: 'text',
    })
    const item = { type: 'taskItem', content: [{ type: 'paragraph', content: [text('Eggs')] }] }
    const doc = {
      type: 'doc' as const,
      content: [
        { type: 'paragraph' },
        { type: 'heading', content: [text('Shopping '), text('list', 'bold')] },
        { type: 'taskList', content: [item, item] },
      ],
    }
    expect(getNoteSummary(doc)).toEqual({ preview: 'Eggs Eggs', title: 'Shopping list' })
    expect(isPlainNote(doc)).toBe(false)
    expect(isPlainNote(toNoteDoc('a\n\nb'))).toBe(true)
  })
})

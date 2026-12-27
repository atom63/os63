import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useNotesStore } from './notes-store'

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

  it('creates a note, selects it, and persists', () => {
    const id = useNotesStore.getState().create()
    const { notes, selectedId } = useNotesStore.getState()
    expect(notes).toHaveLength(1)
    expect(notes[0].id).toBe(id)
    expect(selectedId).toBe(id)
    expect(localStorage.getItem('os63:notes:v1')).toContain(id)
  })

  it('updates fields and bumps updatedAt without dropping the note', () => {
    const id = useNotesStore.getState().create()
    const before = useNotesStore.getState().notes[0].updatedAt
    useNotesStore.getState().update(id, { title: 'Hello', body: 'World' })
    const note = useNotesStore.getState().notes.find(n => n.id === id)
    expect(note?.title).toBe('Hello')
    expect(note?.body).toBe('World')
    expect(note?.updatedAt).toBeGreaterThanOrEqual(before)
  })

  it('keeps the canonical array sorted by updatedAt desc', () => {
    // Fake timers make updatedAt strictly increase so the sort is deterministic
    // even when the operations would otherwise land in the same millisecond.
    vi.useFakeTimers()
    try {
      vi.setSystemTime(1000)
      const a = useNotesStore.getState().create()
      vi.setSystemTime(2000)
      const b = useNotesStore.getState().create()
      vi.setSystemTime(3000)
      useNotesStore.getState().update(a, { body: 'newer' })
      expect(useNotesStore.getState().notes[0].id).toBe(a)
      expect(useNotesStore.getState().notes[1].id).toBe(b)
    } finally {
      vi.useRealTimers()
    }
  })

  it('stores the title verbatim while typing (no mid-edit normalization)', () => {
    const id = useNotesStore.getState().create()
    useNotesStore.getState().update(id, { title: '' })
    // Blank titles are normalized on blur in the component, not in the store,
    // so the controlled input is never fought mid-edit.
    expect(useNotesStore.getState().notes[0].title).toBe('')
  })

  it('removes a note and reselects the new first note', () => {
    const a = useNotesStore.getState().create()
    const b = useNotesStore.getState().create()
    useNotesStore.getState().select(b)
    useNotesStore.getState().remove(b)
    expect(useNotesStore.getState().notes.find(n => n.id === b)).toBeUndefined()
    expect(useNotesStore.getState().selectedId).toBe(a)
  })

  it('migrates notes from the legacy os63-notes-v1 key', () => {
    const legacy = [{ id: 'old-1', title: 'Legacy', body: 'kept', createdAt: 1, updatedAt: 2 }]
    localStorage.setItem('os63-notes-v1', JSON.stringify(legacy))
    useNotesStore.setState({ notes: useNotesStore.getState().loadFromStorage(), selectedId: null })
    const notes = useNotesStore.getState().notes
    expect(notes).toHaveLength(1)
    expect(notes[0].id).toBe('old-1')
  })
})

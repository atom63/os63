import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'
import { getNoteText, isNoteDoc, type NoteDoc, toNoteDoc } from './note-doc'

export interface Note {
  createdAt: number
  /** When it went to Recently Deleted. */
  deletedAt?: number
  /** What is written, with its formatting. The first line is the title. */
  doc: NoteDoc
  id: string
  /** The note on the desktop's Sticky Note widget. */
  isSticky?: boolean
  updatedAt: number
}

const storage = createOs63Storage<unknown>('notes', { version: 2 })
/** Before v2: a title and plain text. Only read, so an older OS63 still finds its notes. */
const plainStorage = createOs63Storage<unknown>('notes', {
  version: 1,
  legacyKeys: ['os63-notes-v1'],
})
/** Saved notes this version cannot read, as they were, so writing the rest does not lose them. */
const damagedStorage = createOs63Storage<unknown>('notes-damaged', { version: 2 })
/** Where the Sticky Note widget kept its text before v2, by widget. */
const STICKY_KEY = 'atom63-sticky-notes'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const byLastEdit = (notes: Note[]) => [...notes].sort((a, b) => b.updatedAt - a.updatedAt)

function isNote(value: unknown): value is Note {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.createdAt === 'number' &&
    typeof value.updatedAt === 'number' &&
    isNoteDoc(value.doc)
  )
}

function readPlainNotes(): Note[] {
  const saved = plainStorage.read()
  if (!Array.isArray(saved)) return []
  return saved.flatMap((note: unknown) => {
    if (!isRecord(note) || typeof note.id !== 'string') return []
    const title = typeof note.title === 'string' ? note.title.trim() : ''
    const body = typeof note.body === 'string' ? note.body : ''
    // "Untitled" is what a note without a title was called.
    const text = title && title !== 'Untitled' ? `${title}\n${body}` : body
    const updatedAt = typeof note.updatedAt === 'number' ? note.updatedAt : Date.now()
    const createdAt = typeof note.createdAt === 'number' ? note.createdAt : updatedAt
    return [{ createdAt, doc: toNoteDoc(text.trimEnd()), id: note.id, updatedAt }]
  })
}

function readStickyNotes(): Note[] {
  try {
    const saved: unknown = JSON.parse(globalThis.localStorage.getItem(STICKY_KEY) ?? 'null')
    if (!isRecord(saved)) return []
    const now = Date.now()
    return Object.entries(saved).flatMap(([id, text]) =>
      typeof text === 'string' && text.trim()
        ? [
            {
              createdAt: now,
              doc: toNoteDoc(text),
              id: `sticky-${id}`,
              isSticky: true,
              updatedAt: now,
            },
          ]
        : []
    )
  } catch {
    // Storage disabled, or the value is damaged.
    return []
  }
}

function readRaw(): string | null {
  try {
    return globalThis.localStorage.getItem(storage.getKey())
  } catch {
    return null
  }
}

function loadFromStorage(): Note[] {
  const saved = storage.read()
  const raw = readRaw()
  if (raw !== null && !(Array.isArray(saved) && saved.every(isNote))) damagedStorage.write(raw)
  if (Array.isArray(saved)) return byLastEdit(saved.filter(isNote))
  return byLastEdit([...readStickyNotes(), ...readPlainNotes()])
}

interface NotesStore {
  /** Whether Notes lists Recently Deleted. */
  isDeletedShown: boolean
  /** A narrow Notes window has yet to go from its list to the selected note. */
  isOpenRequested: boolean
  notes: Note[]
  selectedId: string | null
  create: () => string
  /** Takes notes out of Recently Deleted for good. */
  erase: (id: string) => void
  loadFromStorage: () => Note[]
  /** Shows a note from outside Notes. */
  open: (id: string) => void
  /** Gives notes what was in them before, by id. One that was not there then goes. */
  putBack: (notes: ReadonlyMap<string, Note | undefined>) => void
  restore: (id: string) => void
  /** Shows a note, in the folder it is in. */
  select: (id: string | null) => void
  /** Lists the notes, or the deleted ones, with the first one open. */
  showFolder: (isDeleted: boolean) => void
  /** Moves a note to Recently Deleted. One with nothing in it just goes. */
  trash: (id: string) => void
  update: (id: string, doc: NoteDoc) => void
  /** Writes the Sticky Note widget's text, in a note of its own. */
  writeSticky: (text: string) => void
}

const isEmpty = (note: Note) => !getNoteText(note.doc).trim()

/** Whether it is only the widget's empty sheet, which is no note to list. */
export const isBlankSticky = (note: Note) => Boolean(note.isSticky) && isEmpty(note)

/** The note the Sticky Note widget shows. */
export const selectStickyNote = ({ notes }: Pick<NotesStore, 'notes'>) =>
  notes.find(note => note.isSticky && !note.deletedAt)

const initialNotes = loadFromStorage()

export const useNotesStore = create<NotesStore>()((set, get) => {
  const save = (notes: Note[], selectedId = get().selectedId) => {
    const sorted = byLastEdit(notes)
    storage.write(sorted)
    set({ notes: sorted, selectedId })
  }
  const change = (id: string, patch: Partial<Note>) =>
    get().notes.map(note => (note.id === id ? { ...note, ...patch } : note))
  /** The note a person left behind without writing in it. */
  const withoutBlank = (keepId: string | null) =>
    get().notes.filter(note => note.id !== get().selectedId || note.id === keepId || !isEmpty(note))
  const newNote = (patch: Partial<Note> = {}): Note => {
    const now = Date.now()
    return { createdAt: now, doc: toNoteDoc(''), id: crypto.randomUUID(), updatedAt: now, ...patch }
  }

  return {
    isDeletedShown: false,
    isOpenRequested: false,
    notes: initialNotes,
    selectedId: initialNotes.find(note => !note.deletedAt)?.id ?? null,

    loadFromStorage,

    create: () => {
      const note = newNote()
      save([note, ...withoutBlank(null)], note.id)
      set({ isDeletedShown: false })
      return note.id
    },

    erase: id => {
      const { notes, selectedId } = get()
      save(
        notes.filter(note => note.id !== id),
        selectedId === id ? null : selectedId
      )
    },

    open: id => {
      get().select(id)
      set({ isOpenRequested: true })
    },

    putBack: before => {
      const kept = get().notes.filter(note => !before.has(note.id))
      const notes = [...kept, ...[...before.values()].filter(note => note !== undefined)]
      const { selectedId } = get()
      const isSelectionLeft = notes.some(note => note.id === selectedId)
      const first = byLastEdit(notes).find(note => !note.deletedAt)
      save(notes, isSelectionLeft ? selectedId : (first?.id ?? null))
    },

    restore: id => save(change(id, { deletedAt: undefined })),

    select: id => {
      const note = get().notes.find(entry => entry.id === id)
      if (note) set({ isDeletedShown: Boolean(note.deletedAt) })
      if (id === get().selectedId) return
      const notes = withoutBlank(id)
      if (notes.length === get().notes.length) set({ selectedId: id })
      else save(notes, id)
    },

    showFolder: isDeleted => {
      set({ isDeletedShown: isDeleted })
      get().select(get().notes.find(note => Boolean(note.deletedAt) === isDeleted)?.id ?? null)
    },

    trash: id => {
      const { notes } = get()
      const note = notes.find(entry => entry.id === id)
      if (!note) return
      save(
        isEmpty(note)
          ? notes.filter(entry => entry !== note)
          : // The widget starts a new sheet, and a note that comes back is one like the others.
            change(id, { deletedAt: Date.now(), isSticky: undefined })
      )
    },

    update: (id, doc) => save(change(id, { doc, updatedAt: Date.now() })),

    writeSticky: text => {
      const sticky = selectStickyNote(get())
      const doc = toNoteDoc(text)
      // An emptied sheet stays the same note, so what is typed or undone next lands in it.
      if (sticky) save(change(sticky.id, { doc, updatedAt: Date.now() }))
      else if (text.trim()) save([newNote({ doc, isSticky: true }), ...get().notes])
    },
  }
})

// Another tab writes the whole list too, so this one has to have its notes before it writes again.
globalThis.window?.addEventListener('storage', event => {
  if (event.key !== storage.getKey() || !event.newValue) return
  const notes = loadFromStorage()
  const { selectedId } = useNotesStore.getState()
  const isSelectionLeft = notes.some(note => note.id === selectedId)
  useNotesStore.setState({ notes, selectedId: isSelectionLeft ? selectedId : null })
})

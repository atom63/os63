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

function loadFromStorage(): Note[] {
  const saved = storage.read()
  if (Array.isArray(saved)) return byLastEdit(saved.filter(isNote))
  return byLastEdit([...readStickyNotes(), ...readPlainNotes()])
}

interface NotesStore {
  /** Whether Notes lists Recently Deleted. */
  isDeletedShown: boolean
  notes: Note[]
  selectedId: string | null
  create: () => string
  /** Takes notes out of Recently Deleted for good. */
  erase: (id: string) => void
  loadFromStorage: () => Note[]
  restore: (id: string) => void
  /** Shows a note, in the folder it is in. */
  select: (id: string | null) => void
  /** Lists the notes, or the deleted ones, with the first one open. */
  showFolder: (isDeleted: boolean) => void
  /** Moves a note to Recently Deleted. One with nothing in it just goes. */
  trash: (id: string) => void
  update: (id: string, doc: NoteDoc) => void
  /** Writes the Sticky Note widget's text, in a note of its own. No text, no note. */
  writeSticky: (text: string) => void
}

const isEmpty = (note: Note) => !getNoteText(note.doc).trim()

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
      if (!text.trim()) save(get().notes.filter(note => note !== sticky))
      else if (sticky) save(change(sticky.id, { doc, updatedAt: Date.now() }))
      else save([newNote({ doc, isSticky: true }), ...get().notes])
    },
  }
})

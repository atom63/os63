import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

export interface Note {
  body: string
  createdAt: number
  id: string
  title: string
  updatedAt: number
}

const storage = createOs63Storage<Note[]>('notes', { version: 1, legacyKeys: ['os63-notes-v1'] })

function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
}

function isNote(value: unknown): value is Note {
  if (!value || typeof value !== 'object') {
    return false
  }
  const note = value as Record<string, unknown>
  return (
    typeof note.id === 'string' &&
    typeof note.title === 'string' &&
    typeof note.body === 'string' &&
    typeof note.createdAt === 'number' &&
    typeof note.updatedAt === 'number'
  )
}

function loadFromStorage(): Note[] {
  const notes: unknown = storage.read()
  return Array.isArray(notes) ? sortNotes(notes.filter(isNote)) : []
}

interface NotesStore {
  notes: Note[]
  selectedId: string | null
  loadFromStorage: () => Note[]
  create: () => string
  update: (id: string, patch: Partial<Pick<Note, 'title' | 'body'>>) => void
  remove: (id: string) => void
  select: (id: string | null) => void
}

const initialNotes = loadFromStorage()

export const useNotesStore = create<NotesStore>()((set, get) => ({
  notes: initialNotes,
  selectedId: initialNotes[0]?.id ?? null,

  loadFromStorage,

  create: () => {
    const now = Date.now()
    const note: Note = {
      body: '',
      createdAt: now,
      id: crypto.randomUUID(),
      title: 'Untitled',
      updatedAt: now,
    }
    const notes = sortNotes([note, ...get().notes])
    storage.write(notes)
    set({ notes, selectedId: note.id })
    return note.id
  },

  update: (id, patch) => {
    const notes = sortNotes(
      get().notes.map(note =>
        note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note
      )
    )
    storage.write(notes)
    set({ notes })
  },

  remove: id => {
    const notes = get().notes.filter(note => note.id !== id)
    storage.write(notes)
    set(state => ({
      notes,
      selectedId: state.selectedId === id ? (notes[0]?.id ?? null) : state.selectedId,
    }))
  },

  select: id => set({ selectedId: id }),
}))

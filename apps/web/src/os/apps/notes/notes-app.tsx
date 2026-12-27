import { Icons } from '@/lib/icons'
import { AppEmptyState, closeWindowCommand, CommonAppShell } from '@/os/apps/common'
import {
  ToolbarButtonGroup,
  ToolbarSearchInput,
  useWindowMenu,
  WindowToolbar,
} from '@atom63/os63/windowing'
import { type Note, useNotesStore } from '@atom63/os63'
import { Button, Input, platformCommands, Textarea } from '@atom63/ui-react'
import { useEffect, useMemo, useRef, useState } from 'react'

interface NotesAppProps {
  appId: string
  windowId: string
}

function formatTimestamp(value: number): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

const optionId = (id: string) => `notes-option-${id}`

export function NotesApp({ appId: _appId, windowId }: NotesAppProps) {
  const notes = useNotesStore(state => state.notes)
  const selectedId = useNotesStore(state => state.selectedId)
  const create = useNotesStore(state => state.create)
  const update = useNotesStore(state => state.update)
  const remove = useNotesStore(state => state.remove)
  const select = useNotesStore(state => state.select)

  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  // Frozen display order: snapshot of ids captured whenever selection changes,
  // so editing (which bumps updatedAt) doesn't reorder the sidebar mid-typing.
  const [frozenOrder, setFrozenOrder] = useState<string[]>(() => notes.map(note => note.id))
  useEffect(() => {
    setFrozenOrder(useNotesStore.getState().notes.map(note => note.id))
  }, [selectedId])

  const orderedNotes = useMemo(() => {
    const byId = new Map(notes.map(note => [note.id, note]))
    const frozenSet = new Set(frozenOrder)
    const ordered = frozenOrder
      .map(id => byId.get(id))
      .filter((note): note is Note => note !== undefined)
    // Append any notes not in the frozen snapshot (e.g. freshly created).
    for (const note of notes) {
      if (!frozenSet.has(note.id)) {
        ordered.unshift(note)
      }
    }
    return ordered
  }, [notes, frozenOrder])

  const visibleNotes = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) {
      return orderedNotes
    }
    // With an active query, bypass the frozen-order snapshot: filtered results
    // render in canonical updatedAt-desc order.
    return notes.filter(note => `${note.title} ${note.body}`.toLowerCase().includes(normalized))
  }, [orderedNotes, notes, query])

  const draft = notes.find(note => note.id === selectedId) ?? null

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return
    }
    event.preventDefault()
    const index = visibleNotes.findIndex(note => note.id === selectedId)
    const delta = event.key === 'ArrowDown' ? 1 : -1
    const next = visibleNotes[index + delta]
    if (next) {
      select(next.id)
    }
  }

  useWindowMenu(windowId, [
    {
      id: 'file',
      label: 'File',
      items: [
        { id: 'new-note', label: 'New Note', keys: 'Mod+N', run: () => create() },
        closeWindowCommand(windowId),
        'separator',
        {
          id: 'delete-note',
          label: 'Delete Note',
          // No keys: a deleted note cannot be brought back yet.
          disabled: !selectedId,
          run: () => {
            if (selectedId) remove(selectedId)
          },
        },
      ],
    },
    {
      id: 'edit',
      label: 'Edit',
      items: [
        {
          id: 'find',
          label: 'Find',
          keys: platformCommands.find,
          run: () => searchRef.current?.focus(),
        },
      ],
    },
  ])

  const toolbar = (
    <WindowToolbar
      left={
        <ToolbarButtonGroup size="sm">
          <Button onClick={() => create()} size="sm" type="button">
            <Icons.plus className="size-4" />
            New
          </Button>
        </ToolbarButtonGroup>
      }
      middle={
        <ToolbarSearchInput
          ariaLabel="Search notes"
          inputRef={searchRef}
          onChange={setQuery}
          placeholder="Search notes"
          value={query}
        />
      }
      right={
        <ToolbarButtonGroup>
          <Button
            aria-label="Delete note"
            disabled={!selectedId}
            onClick={() => selectedId && remove(selectedId)}
            size="icon-sm"
            type="button"
            tone="muted"
            variant="ghost"
          >
            <Icons.trash2 className="size-4" />
          </Button>
        </ToolbarButtonGroup>
      }
    />
  )

  return (
    <CommonAppShell data-slot="notes-app" toolbar={toolbar}>
      <div className="grid h-full min-h-0 grid-cols-1 sm:grid-cols-[16rem_1fr]">
        <aside
          className="border-border/50 min-h-0 overflow-auto border-b sm:border-e sm:border-b-0"
          data-slot="notes-list"
        >
          {visibleNotes.length === 0 ? (
            <AppEmptyState description="Create a note or change your search." title="No notes" />
          ) : (
            <div
              aria-activedescendant={selectedId ? optionId(selectedId) : undefined}
              aria-label="Notes"
              className="divide-border/50 divide-y focus:outline-none"
              onKeyDown={handleListKeyDown}
              role="listbox"
              tabIndex={0}
            >
              {visibleNotes.map(note => (
                <button
                  aria-selected={note.id === selectedId}
                  className="hover:bg-accent focus-visible:outline-ring data-[selected=true]:bg-accent block w-full px-4 py-3 text-start transition-colors focus-visible:outline-2 focus-visible:outline-solid"
                  data-selected={note.id === selectedId}
                  id={optionId(note.id)}
                  key={note.id}
                  onClick={() => select(note.id)}
                  role="option"
                  tabIndex={-1}
                  type="button"
                >
                  <div className="truncate text-sm font-medium">{note.title}</div>
                  <div className="text-muted-foreground truncate text-xs">
                    {note.body || 'No additional text'}
                  </div>
                  <div className="text-muted-foreground/60 mt-1 flex items-center gap-1 text-xs">
                    <Icons.clock className="size-3" />
                    {formatTimestamp(note.updatedAt)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
        <section className="min-h-0 p-4" data-slot="notes-editor">
          {draft ? (
            <div className="flex h-full min-h-0 flex-col gap-3">
              <Input
                aria-label="Note title"
                className="border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
                onBlur={event => {
                  if (event.target.value.trim() === '') {
                    update(draft.id, { title: 'Untitled' })
                  }
                }}
                onChange={event => update(draft.id, { title: event.target.value })}
                value={draft.title}
              />
              <Textarea
                aria-label="Note body"
                className="min-h-0 flex-1 resize-none border-0 px-0 shadow-none focus-visible:ring-0"
                onChange={event => update(draft.id, { body: event.target.value })}
                value={draft.body}
              />
              <div className="text-muted-foreground/60 text-xs">
                Edited {formatTimestamp(draft.updatedAt)}
              </div>
            </div>
          ) : (
            <AppEmptyState
              action={
                <Button onClick={() => create()} type="button">
                  <Icons.plus className="size-4" />
                  New note
                </Button>
              }
              description="Create a local note to start writing."
              title="No note selected"
            />
          )}
        </section>
      </div>
    </CommonAppShell>
  )
}

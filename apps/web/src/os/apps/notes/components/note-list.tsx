import { cn } from '@atom63/os63/windowing'
import { WindowScrollArea } from '@atom63/os63/windowing/components'
import { getNoteSummary, type Note } from '@atom63/os63'
import { useEffect, useId, useRef } from 'react'
import { getRowDate, groupByDate } from '../note-dates'

interface NoteListProps {
  /** What to say when there is nothing to list. */
  emptyText: string
  notes: Note[]
  /** A press on a row, or Enter, which also moves the caret into the note. */
  onOpen: (id: string, withFocus: boolean) => void
  onSelect: (id: string) => void
  selectedId: string | null
}

/** The notes, newest first, under the day they were last written in. */
export function NoteList({ emptyText, notes, onOpen, onSelect, selectedId }: NoteListProps) {
  const id = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const now = Date.now()
  const getRowId = (noteId: string) => `${id}-${noteId}`

  const selectedRowId = selectedId ? getRowId(selectedId) : undefined
  useEffect(() => {
    if (!selectedRowId) return
    document.getElementById(selectedRowId)?.scrollIntoView({ block: 'nearest' })
  }, [selectedRowId])

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const index = notes.findIndex(note => note.id === selectedId)
    if (event.key === 'Enter' && notes[index]) {
      event.preventDefault()
      onOpen(notes[index].id, true)
      return
    }
    const target = {
      ArrowDown: index + 1,
      ArrowUp: Math.max(index - 1, 0),
      End: notes.length - 1,
      Home: 0,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    const note = notes[target]
    if (note) onSelect(note.id)
  }

  if (notes.length === 0) {
    return (
      <p className="text-muted-foreground flex flex-1 items-center justify-center p-6 text-center text-sm in-data-window-phone:pb-(--os63-window-end)">
        {emptyText}
      </p>
    )
  }

  return (
    <WindowScrollArea>
      <div
        aria-activedescendant={selectedRowId}
        aria-label="Notes"
        className="focus-visible:outline-ring flex w-0 min-w-full flex-col rounded-sm px-2 pb-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid"
        onKeyDown={handleKeyDown}
        ref={listRef}
        role="listbox"
        tabIndex={0}
      >
        {groupByDate(notes, now).map(group => (
          <div aria-label={group.label} key={group.label} role="group">
            <div aria-hidden className="px-2 pt-3 pb-1 text-xs font-semibold">
              {group.label}
            </div>
            {group.notes.map(note => {
              const { preview, title } = getNoteSummary(note.doc)
              const isSelected = note.id === selectedId
              return (
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- the list has the focus and the keys
                <div
                  aria-selected={isSelected}
                  className={cn(
                    'cursor-default rounded-md px-2 py-2',
                    isSelected && 'bg-accent text-accent-foreground'
                  )}
                  id={getRowId(note.id)}
                  key={note.id}
                  onClick={() => {
                    listRef.current?.focus()
                    onOpen(note.id, false)
                  }}
                  role="option"
                >
                  <div className="truncate text-sm font-semibold">{title || 'New Note'}</div>
                  <div className="text-muted-foreground flex gap-1.5 text-xs">
                    <span className="shrink-0">{getRowDate(note.updatedAt, now)}</span>
                    <span className="truncate">{preview || 'No additional text'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </WindowScrollArea>
  )
}

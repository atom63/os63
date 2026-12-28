import { getNoteText, isPlainNote, type Note, selectStickyNote, useNotesStore } from '@atom63/os63'
import { useWindowManager } from '@atom63/os63/windowing/components'
import { StickyNoteView } from '@os63/widgets'
import type { WidgetProps } from './types'

function openInNotes(note: Note) {
  useNotesStore.getState().select(note.id)
  useWindowManager.getState().launchApp('notes')
}

/** A note of Notes, on the desktop. One with formatting is written in Notes, so none of it is lost here. */
export function StickyNoteWidget({ size }: WidgetProps) {
  const note = useNotesStore(selectStickyNote)
  const writeSticky = useNotesStore(state => state.writeSticky)

  return (
    <StickyNoteView
      data={{
        content: note ? getNoteText(note.doc) : '',
        onChange: writeSticky,
        onOpen: note && !isPlainNote(note.doc) ? () => openInNotes(note) : undefined,
      }}
      size={size}
    />
  )
}

import { WindowScrollArea } from '@atom63/os63/windowing/components'
import { getNoteText, type Note, type NoteDoc } from '@atom63/os63'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { getSchema } from '@tiptap/core'
import { type Editor, EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useRef } from 'react'
import { getLongDate } from '../note-dates'

const EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // A click puts the caret in the text, as in any word processor.
    link: { openOnClick: false },
  }),
  TaskList,
  TaskItem.configure({
    a11y: { checkboxLabel: node => node.textContent || 'Empty item' },
    nested: true,
  }),
]

const SCHEMA = getSchema(EXTENSIONS)

/** Whether the editor knows everything in a note. It would open any other as an empty one. */
export function canEdit(doc: NoteDoc): boolean {
  try {
    SCHEMA.nodeFromJSON(doc).check()
    return true
  } catch {
    return false
  }
}

/** The words of a note with something in it this version does not know. */
export function UnknownNote({ note }: { note: Note }) {
  return (
    <WindowScrollArea>
      <p className="text-muted-foreground px-6 pt-3 text-xs in-data-window-phone:px-4">
        This note has formatting that can’t be shown here, so it can only be read.
      </p>
      <p className="px-6 py-3 wrap-anywhere whitespace-pre-wrap in-data-window-phone:px-4">
        {getNoteText(note.doc)}
      </p>
    </WindowScrollArea>
  )
}

interface NoteEditorProps {
  /** Starts with the caret in the note. */
  startsFocused: boolean
  isEditable: boolean
  note: Note
  onChange: (doc: NoteDoc) => void
  /** The editor, for the format tools and the menus, and null once it is gone. */
  onEditor: (editor: Editor | null) => void
}

/** One note. Give it the note's id as `key`: another note has its own undo steps. */
export function NoteEditor({
  startsFocused,
  isEditable,
  note,
  onChange,
  onEditor,
}: NoteEditorProps) {
  const shownDoc = useRef(note.doc)
  const editor = useEditor({
    autofocus: startsFocused ? 'end' : false,
    content: note.doc,
    editable: isEditable,
    editorProps: {
      attributes: { 'aria-label': 'Note', 'aria-multiline': 'true', role: 'textbox' },
    },
    extensions: EXTENSIONS,
    onUpdate: ({ editor: changed }) => {
      shownDoc.current = changed.getJSON() as NoteDoc
      onChange(shownDoc.current)
    },
  })

  useEffect(() => {
    onEditor(editor)
    return () => onEditor(null)
  }, [editor, onEditor])

  useEffect(() => {
    editor.setEditable(isEditable, false)
  }, [editor, isEditable])

  // The Sticky Note widget writes in the same note.
  useEffect(() => {
    if (note.doc === shownDoc.current) return
    shownDoc.current = note.doc
    editor.commands.setContent(note.doc, { emitUpdate: false })
  }, [editor, note.doc])

  return (
    <WindowScrollArea>
      <div className="os63-note mx-auto flex min-h-full max-w-3xl flex-col px-6 pt-3 pb-6 in-data-window-phone:px-4">
        <p className="text-muted-foreground mb-2 text-center text-xs">
          {getLongDate(note.updatedAt)}
        </p>
        <EditorContent className="flex flex-1 flex-col" editor={editor} />
      </div>
    </WindowScrollArea>
  )
}

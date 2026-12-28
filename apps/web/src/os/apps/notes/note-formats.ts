import type { Editor } from '@tiptap/react'

export interface NoteFormat {
  id: string
  isOn: (editor: Editor) => boolean
  keys?: string
  label: string
  run: (editor: Editor) => void
}

/** A change to the text, with the caret back in it. Tiptap's own `focus` waits a frame, and loses a key typed in it. */
export function write(editor: Editor) {
  editor.view.focus()
  return editor.chain()
}

/** What a line is. The first line of a note is drawn as its title whatever it is. */
export const LINE_FORMATS: readonly NoteFormat[] = [
  {
    id: 'heading',
    isOn: editor => editor.isActive('heading', { level: 1 }),
    keys: 'Mod+Alt+1',
    label: 'Heading',
    run: editor => write(editor).setHeading({ level: 1 }).run(),
  },
  {
    id: 'subheading',
    isOn: editor => editor.isActive('heading', { level: 2 }),
    keys: 'Mod+Alt+2',
    label: 'Subheading',
    run: editor => write(editor).setHeading({ level: 2 }).run(),
  },
  {
    id: 'body',
    isOn: editor => editor.isActive('paragraph') && !LIST_FORMATS.some(({ isOn }) => isOn(editor)),
    keys: 'Mod+Alt+0',
    label: 'Body',
    run: editor => write(editor).clearNodes().run(),
  },
]

export const LIST_FORMATS: readonly NoteFormat[] = [
  {
    id: 'checklist',
    isOn: editor => editor.isActive('taskList'),
    keys: 'Mod+Shift+9',
    label: 'Checklist',
    run: editor => write(editor).toggleTaskList().run(),
  },
  {
    id: 'bulleted-list',
    isOn: editor => editor.isActive('bulletList'),
    keys: 'Mod+Shift+8',
    label: 'Bulleted List',
    run: editor => write(editor).toggleBulletList().run(),
  },
  {
    id: 'numbered-list',
    isOn: editor => editor.isActive('orderedList'),
    keys: 'Mod+Shift+7',
    label: 'Numbered List',
    run: editor => write(editor).toggleOrderedList().run(),
  },
]

export const TEXT_FORMATS: readonly NoteFormat[] = [
  {
    id: 'bold',
    isOn: editor => editor.isActive('bold'),
    keys: 'Mod+B',
    label: 'Bold',
    run: editor => write(editor).toggleBold().run(),
  },
  {
    id: 'italic',
    isOn: editor => editor.isActive('italic'),
    keys: 'Mod+I',
    label: 'Italic',
    run: editor => write(editor).toggleItalic().run(),
  },
  {
    id: 'underline',
    isOn: editor => editor.isActive('underline'),
    keys: 'Mod+U',
    label: 'Underline',
    run: editor => write(editor).toggleUnderline().run(),
  },
  {
    id: 'strikethrough',
    isOn: editor => editor.isActive('strike'),
    keys: 'Mod+Shift+S',
    label: 'Strikethrough',
    run: editor => write(editor).toggleStrike().run(),
  },
]

export const ALL_FORMATS = [...LINE_FORMATS, ...LIST_FORMATS, ...TEXT_FORMATS]

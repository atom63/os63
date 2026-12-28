/** What a note holds: the JSON of the rich-text editor that writes it. */
export interface NoteNode {
  attrs?: Record<string, unknown>
  content?: NoteNode[]
  marks?: { attrs?: Record<string, unknown>; type: string }[]
  text?: string
  type: string
}

export interface NoteDoc extends NoteNode {
  type: 'doc'
}

export const isNoteDoc = (value: unknown): value is NoteDoc =>
  typeof value === 'object' && value !== null && 'type' in value && value.type === 'doc'

/** Plain text as a note, one paragraph a line. */
export const toNoteDoc = (text: string): NoteDoc => ({
  type: 'doc',
  content: text
    .split('\n')
    .map(line =>
      line ? { type: 'paragraph', content: [{ type: 'text', text: line }] } : { type: 'paragraph' }
    ),
})

const getInlineText = (node: NoteNode): string =>
  node.type === 'hardBreak' ? '\n' : (node.text ?? node.content?.map(getInlineText).join('') ?? '')

const TEXT_BLOCKS = new Set(['codeBlock', 'heading', 'paragraph'])

function getLines(node: NoteNode): string[] {
  if (TEXT_BLOCKS.has(node.type)) return getInlineText(node).split('\n')
  return node.content?.flatMap(getLines) ?? []
}

/** What is written, one line a paragraph or list item, without its formatting. */
export const getNoteText = (doc: NoteDoc) => getLines(doc).join('\n')

/** The first line with something on it, and the text after it on one line. */
export function getNoteSummary(doc: NoteDoc): { preview: string; title: string } {
  const [title = '', ...rest] = getLines(doc)
    .map(line => line.trim())
    .filter(Boolean)
  return { preview: rest.join(' '), title }
}

/** Whether plain text says all of it, so a plain text field can edit it and lose nothing. */
export const isPlainNote = ({ content = [] }: NoteDoc) =>
  content.every(
    node =>
      node.type === 'paragraph' &&
      (node.content ?? []).every(({ marks, type }) => type === 'text' && !marks?.length)
  )

export interface StickyNoteData {
  content: string
  onChange: (content: string) => void
  /** Opens the note where its formatting shows. With it, the paper only shows the text. */
  onOpen?: () => void
}

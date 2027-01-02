import { WindowScrollArea } from '@atom63/os63/windowing/components'
import { getNoteText, type Note } from '@atom63/os63'
import { LoadingRegion, Skeleton } from '@atom63/ui-react'
import type { ReactNode } from 'react'
import { getLongDate } from '../note-dates'

/** More than fills a window. */
const MAX_LINES = 24

interface NoteSheetProps {
  children: ReactNode
  note: Note
}

/** The sheet a note is on, with its date. */
export function NoteSheet({ children, note }: NoteSheetProps) {
  return (
    <WindowScrollArea>
      <div className="os63-note mx-auto flex min-h-full max-w-3xl flex-col px-6 pt-3 pb-6 in-data-window-phone:px-4">
        <p className="text-muted-foreground mb-2 text-center text-xs">
          {getLongDate(note.updatedAt)}
        </p>
        {children}
      </div>
    </WindowScrollArea>
  )
}

/** The same sheet while the editor is on its way: a bar for each line of the note, where the line will be. */
export function NoteSheetSkeleton({ note }: { note: Note }) {
  const lines = getNoteText(note.doc).split('\n').slice(0, MAX_LINES)
  return (
    <NoteSheet note={note}>
      <LoadingRegion
        fallback={
          <>
            <span className="sr-only">Opening the note</span>
            <div aria-hidden className="tiptap">
              {lines.map((line, index) => (
                <p key={index}>
                  {line.trim() ? (
                    <Skeleton
                      className="w-full"
                      shape="line"
                      // eslint-disable-next-line atom63/no-inline-style -- as long as the words it stands for
                      style={{ maxWidth: `${Math.max(line.length, 4) * 0.5}em` }}
                    />
                  ) : (
                    <br />
                  )}
                </p>
              ))}
            </div>
          </>
        }
        loading
      />
    </NoteSheet>
  )
}

import { findFile, deleteFilesForever, emptyTrash, moveFilesAnyway } from './file-actions'
import { type FileQuestion, useFileActions } from './file-actions'
import { useWindowSurface, WindowAlertDialog } from '@atom63/os63/windowing/components'
import {
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atom63/ui-react'
import { useEffect, useRef } from 'react'
import { type FileWords, useFileWords } from './file-words'

const close = () => useFileActions.setState({ question: null })

/**
 * The questions asked before files change. Each Finder window renders its own, and the desktop one more,
 * so a question shows where it was asked.
 */
export function FileDialogs() {
  const { windowId } = useWindowSurface()
  const question = useFileActions(({ question }) =>
    question?.windowId === windowId ? question : null
  )
  // A window that closes takes its question along.
  useEffect(
    () => () => {
      if (useFileActions.getState().question?.windowId === windowId) close()
    },
    [windowId]
  )
  // The words stay while the dialog fades out.
  const last = useRef(question)
  if (question) last.current = question
  const shown = last.current
  const words = useFileWords()
  const cancelRef = useRef<HTMLButtonElement>(null)

  return (
    <WindowAlertDialog
      onOpenChange={open => {
        if (!open) close()
      }}
      open={question !== null}
    >
      {shown && (
        <AlertDialogContent initialFocus={cancelRef} size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{getTitle(shown, words)}</AlertDialogTitle>
            <AlertDialogDescription>{getDescription(shown, words)}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel ref={cancelRef}>
              {shown.kind === 'conflict' ? 'Stop' : 'Cancel'}
            </AlertDialogCancel>
            {shown.kind === 'conflict' ? (
              <>
                <AlertDialogAction
                  onClick={() => moveFilesAnyway(shown.ids, shown.folderId, 'replace')}
                  variant="outline"
                >
                  Replace
                </AlertDialogAction>
                <AlertDialogAction
                  onClick={() => moveFilesAnyway(shown.ids, shown.folderId, 'keep-both')}
                >
                  Keep Both
                </AlertDialogAction>
              </>
            ) : (
              <AlertDialogAction
                onClick={() => {
                  if (shown.kind === 'delete') deleteFilesForever(shown.ids)
                  else emptyTrash()
                }}
                variant="destructive"
              >
                {shown.kind === 'delete' ? 'Delete' : words.emptyTrash}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      )}
    </WindowAlertDialog>
  )
}

function getTitle(question: FileQuestion, words: FileWords): string {
  if (question.kind === 'empty-trash') {
    return `Are you sure you want to permanently erase the items in the ${words.trash}?`
  }
  if (question.kind === 'delete') {
    const [id] = question.ids
    const name = question.ids.length === 1 ? `“${findFile(id)?.name ?? 'this item'}”` : null
    return `Are you sure you want to delete ${name ?? `these ${question.ids.length} items`}?`
  }
  return question.names.length === 1
    ? `An item named “${question.names[0]}” already exists in this location.`
    : `${question.names.length} items with these names already exist in this location.`
}

function getDescription(question: FileQuestion, words: FileWords): string {
  if (question.kind !== 'conflict') return 'You can’t undo this action.'
  return question.names.length === 1
    ? `Replace it with the one you’re moving, or keep both? A replaced item goes to the ${words.trash}.`
    : `Replace them with the ones you’re moving, or keep both? Replaced items go to the ${words.trash}.`
}

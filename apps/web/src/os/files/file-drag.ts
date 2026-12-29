import {
  canAddToVfsFolder,
  canChangeVfsItem,
  canMoveVfsItems,
  getVfsItemById,
} from '@/services/vfs'
import { useWindowSurface } from '@atom63/os63/windowing/components'
import { type DragEvent, useState } from 'react'
import { copyFiles, isSystemFile, moveFiles } from './file-actions'

const DRAG_TYPE = 'application/x-os63-files'

// A browser tells what is dragged only on the drop, and where it can go must show before that.
let draggedIds: readonly string[] = []

export const isFileDraggable = (id: string) => canChangeVfsItem(id) || isSystemFile(id)

export function startFileDrag(event: DragEvent, ids: readonly string[]): void {
  draggedIds = ids.filter(isFileDraggable)
  if (draggedIds.length === 0) {
    event.preventDefault()
    return
  }
  event.dataTransfer.setData(DRAG_TYPE, draggedIds.join('\n'))
  event.dataTransfer.effectAllowed = 'copyMove'
}

export function endFileDrag(): void {
  draggedIds = []
}

/** What a drop on a folder does: Option copies, and files of the system can only be copied. */
export function getFileDropEffect(event: DragEvent, folderId: string): 'copy' | 'move' | null {
  if (draggedIds.length === 0 || !event.dataTransfer.types.includes(DRAG_TYPE)) return null
  const areAtHome = getVfsItemById(folderId)?.path === '/Pictures' && draggedIds.every(isSystemFile)
  const isCopy = event.altKey || (draggedIds.some(isSystemFile) && !areAtHome)
  if (isCopy && canAddToVfsFolder(folderId)) return 'copy'
  return canMoveVfsItems(draggedIds, folderId) ? 'move' : null
}

export function dropFiles(
  event: DragEvent,
  folderId: string,
  windowId: string | null = null
): void {
  const effect = getFileDropEffect(event, folderId)
  const ids = draggedIds
  endFileDrag()
  if (effect === 'copy') copyFiles(ids, folderId)
  if (effect === 'move') moveFiles(ids, folderId, windowId)
}

/** Lets files be dropped on an element that stands for a folder. Null for one that takes none. */
export function useFileDrop(folderId: string | null) {
  const [isDropTarget, setIsDropTarget] = useState(false)
  const { windowId } = useWindowSurface()
  return {
    dropProps: {
      onDragLeave: (event: DragEvent) => {
        const { relatedTarget } = event
        const isStillInside =
          relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget)
        if (!isStillInside) setIsDropTarget(false)
      },
      onDragOver: (event: DragEvent) => {
        // A folder inside this one, when it takes the files, is the only target.
        const isTaken = event.defaultPrevented
        const effect = !isTaken && folderId && getFileDropEffect(event, folderId)
        setIsDropTarget(Boolean(effect))
        if (!effect) return
        event.preventDefault()
        event.dataTransfer.dropEffect = effect
      },
      onDrop: (event: DragEvent) => {
        setIsDropTarget(false)
        if (event.defaultPrevented || !folderId || !getFileDropEffect(event, folderId)) return
        event.preventDefault()
        dropFiles(event, folderId, windowId)
      },
    },
    isDropTarget,
  }
}

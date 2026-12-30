import { AlertDialog, type AlertDialogProps } from '@atom63/ui-react'
import { useEffect } from 'react'
import { holdWindow } from './stores/window-alert-store'
import { useWindowManager } from './stores/window-manager'
import { useWindowSurface } from './window-chrome'

/**
 * An `AlertDialog` that belongs to the window it is rendered in: it sits in the middle of that window and
 * covers nothing else, so the other windows stay in use. On a phone, where a window is the whole screen,
 * and outside a window, it is a dialog of the page. The parts inside it are the usual ones.
 */
export function WindowAlertDialog({ open = false, ...props }: Omit<AlertDialogProps, 'container'>) {
  const { surface, windowId } = useWindowSurface()

  useEffect(() => {
    if (!open || !surface || !windowId) return
    // A file dropped on a window behind asks its question there.
    useWindowManager.getState().focusWindow(windowId)
    return holdWindow(windowId)
  }, [open, surface, windowId])

  return <AlertDialog container={surface ?? undefined} open={open} {...props} />
}

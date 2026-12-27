import { useWindowManager } from '@atom63/os63/windowing/components'
import { platformCommands } from '@atom63/ui-react'
import type { AppCommand } from '@atom63/ui-react/desktop'

/** Close Window, the last command of every app's File menu. */
export function closeWindowCommand(windowId: string): AppCommand {
  return {
    id: 'close',
    label: 'Close Window',
    keys: platformCommands.closeWindow,
    run: () => useWindowManager.getState().closeWindow(windowId),
  }
}

interface ZoomCommandOptions {
  canZoomIn: boolean
  canZoomOut: boolean
  fitLabel: string
  /** Set where fitting is a mode that stays on, not a single jump. */
  isFit?: boolean
  onActualSize: () => void
  onFit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}

/** The zoom commands of a View menu, with the same keys in every viewer. */
export function zoomCommands(options: ZoomCommandOptions): AppCommand[] {
  return [
    {
      id: 'zoom-in',
      label: 'Zoom In',
      keys: 'Mod++',
      disabled: !options.canZoomIn,
      run: options.onZoomIn,
    },
    {
      id: 'zoom-out',
      label: 'Zoom Out',
      keys: 'Mod+-',
      disabled: !options.canZoomOut,
      run: options.onZoomOut,
    },
    { id: 'actual-size', label: 'Actual Size', keys: 'Mod+0', run: options.onActualSize },
    {
      id: 'fit',
      label: options.fitLabel,
      keys: 'Mod+9',
      checked: options.isFit,
      run: options.onFit,
    },
  ]
}

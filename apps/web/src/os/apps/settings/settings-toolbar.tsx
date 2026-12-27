import { Icons } from '@/lib/icons'
import { ToolbarButtonGroup, WindowToolbar } from '@/os/components/window'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Button } from '@atom63/ui-react'
import type { ReactNode } from 'react'

interface SettingsToolbarProps {
  /** A page's own reset, in place of the one for the appearance settings. */
  pageReset?: ReactNode
}

export function SettingsToolbar({ pageReset }: SettingsToolbarProps) {
  const canUndo = usePersonalizationStore(state => state.undoStack.length > 0)
  const canRedo = usePersonalizationStore(state => state.redoStack.length > 0)
  const undo = usePersonalizationStore(state => state.undo)
  const redo = usePersonalizationStore(state => state.redo)
  const reset = usePersonalizationStore(state => state.reset)

  return (
    <WindowToolbar
      right={
        <div className="flex items-center gap-1">
          <ToolbarButtonGroup>
            <Button
              aria-label="Undo"
              disabled={!canUndo}
              onClick={undo}
              size="icon-sm"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.undo aria-hidden />
            </Button>
            <Button
              aria-label="Redo"
              disabled={!canRedo}
              onClick={redo}
              size="icon-sm"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.redo aria-hidden />
            </Button>
          </ToolbarButtonGroup>
          <ToolbarButtonGroup size="sm">
            {pageReset ?? (
              <Button onClick={reset} size="sm" type="button" tone="muted" variant="ghost">
                <Icons.reset aria-hidden />
                Reset
              </Button>
            )}
          </ToolbarButtonGroup>
        </div>
      }
    />
  )
}

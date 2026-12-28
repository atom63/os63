import { Button, Dialog, DialogContent, DialogTitle } from '@atom63/ui-react'
import { useRef } from 'react'
import type { FileSystemItem } from '../file-system'
import { FilePicture, getFileSummary } from './file-preview'

const STEPS: Partial<Record<string, number>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
}

interface QuickLookProps {
  /** The file to go back to when the panel closes. */
  getFinalFocus: () => HTMLElement | null
  isOpen: boolean
  item: FileSystemItem | undefined
  onClose: () => void
  onOpen: (item: FileSystemItem) => void
  /** To the file before or after this one, with the panel open. */
  onStep: (step: number) => void
}

/** A look at a file without opening it. Space shows it and puts it away, and the arrows go on to the next. */
export function QuickLook({
  getFinalFocus,
  isOpen,
  item,
  onClose,
  onOpen,
  onStep,
}: QuickLookProps) {
  // The file stays in the panel while it fades out.
  const last = useRef(item)
  if (item) last.current = item
  const shown = last.current
  const panelRef = useRef<HTMLDivElement>(null)

  return (
    <Dialog
      // The desktop stays as it is behind the panel, and a press on it goes through.
      modal={false}
      onOpenChange={open => {
        if (!open) onClose()
      }}
      open={isOpen && item !== undefined}
    >
      {shown && (
        <DialogContent
          className="w-fit max-w-[min(90vw,--spacing(240))] min-w-80"
          closeProps={{ 'aria-label': 'Close Quick Look' }}
          finalFocus={() => getFinalFocus() ?? true}
          initialFocus={panelRef}
          mobilePlacement="center"
          onKeyDown={event => {
            const step = STEPS[event.key]
            const isOnPanel = event.target === panelRef.current
            if (step === undefined && !(event.key === ' ' && isOnPanel)) return
            event.preventDefault()
            event.stopPropagation()
            if (step === undefined) onClose()
            else onStep(step)
          }}
        >
          <div
            className="gap-group p-inset flex flex-col outline-none"
            ref={panelRef}
            // The panel takes the keys, and has nothing to press by itself.
            tabIndex={-1}
          >
            <div className="gap-group flex items-center pe-10">
              <div className="min-w-0 flex-1">
                <DialogTitle>
                  {/* The title has rounded corners, which would cut the first letter. */}
                  <span className="block truncate">{shown.name}</span>
                </DialogTitle>
                <p className="text-muted-foreground text-xs">{getFileSummary(shown)}</p>
              </div>
              <Button onClick={() => onOpen(shown)} size="sm">
                Open
              </Button>
            </div>
            <div className="flex min-h-56 items-center justify-center">
              <FilePicture className="max-h-112" item={shown} />
            </div>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}

import { Icons } from '@atom63/icons/icons'
import {
  Dialog,
  DialogClose,
  DialogPortal,
  DialogPrimitive,
  DialogViewport,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@atom63/ui-react'
import { Window, WindowBody, WindowTitleBar } from '@atom63/ui-react/desktop'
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

/**
 * A look at a file without opening it, in a window of its own as on a Mac. Space shows it and puts it away, and the arrows go
 * on to the next.
 */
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
        <DialogPortal>
          <DialogViewport data-mobile-placement="center" data-modal="false">
            <DialogPrimitive.Popup
              // eslint-disable-next-line atom63/no-component-override -- the bare part has no look: the window is the look
              className="duration-normal pointer-events-auto row-start-2 max-h-full w-fit max-w-[min(90vw,--spacing(240))] min-w-80 transition-[opacity,scale] outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none"
              data-slot="quick-look"
              finalFocus={() => getFinalFocus() ?? true}
              initialFocus={panelRef}
              onKeyDown={event => {
                const step = STEPS[event.key]
                const isOnPanel = event.target === panelRef.current
                // With the focus on a long text, up and down scroll it.
                const isInText =
                  event.target instanceof Element && event.target.closest('[role="group"]')
                if (isInText && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) return
                if (step === undefined && !(event.key === ' ' && isOnPanel)) return
                event.preventDefault()
                event.stopPropagation()
                if (step === undefined) onClose()
                else onStep(step)
              }}
              ref={panelRef}
              render={<Window />}
            >
              <WindowTitleBar
                leading={
                  <Toolbar aria-label="Quick Look">
                    <ToolbarGroup>
                      <DialogClose
                        render={<ToolbarButton aria-label="Close Quick Look" size="icon" />}
                      >
                        <Icons.close aria-hidden />
                      </DialogClose>
                    </ToolbarGroup>
                  </Toolbar>
                }
                title={
                  <>
                    <DialogPrimitive.Title render={<span className="block truncate" />}>
                      {shown.name}
                    </DialogPrimitive.Title>
                    <span className="block truncate text-xs font-normal">
                      {getFileSummary(shown)}
                    </span>
                  </>
                }
                variant="toolbar"
              >
                <Toolbar aria-label="File">
                  <ToolbarGroup>
                    <ToolbarButton onClick={() => onOpen(shown)}>Open</ToolbarButton>
                  </ToolbarGroup>
                </Toolbar>
              </WindowTitleBar>
              {/* A text goes to the edges of the window, and so does its scrollbar. Its window has one size,
                  which is right before the text has come. */}
              <WindowBody className="p-inset flex min-h-56 items-center justify-center has-data-file-text:items-stretch has-data-file-text:p-0">
                <FilePicture
                  className="max-h-[min(--spacing(112),60dvh)] data-file-text:h-[min(--spacing(120),70dvh)] data-file-text:max-h-none data-file-text:w-[min(--spacing(160),90vw)]"
                  item={shown}
                />
              </WindowBody>
            </DialogPrimitive.Popup>
          </DialogViewport>
        </DialogPortal>
      )}
    </Dialog>
  )
}

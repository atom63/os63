/**
 * Window dialog — a confirmation scoped to one OS window rather than the page.
 *
 * `WindowDialog` composes Base UI Dialog parts so the confirmation is a real
 * `alertdialog`: labelled by its title, described by its description, focus
 * trapped, Cancel focused first, and Escape cancelling. The Root is `Dialog`
 * with `modal="trap-focus"` rather than `AlertDialog`, because Base UI's
 * `AlertDialogRoot` always forces `modal={true}`, which locks the whole
 * document's scroll — wrong for an overlay that only covers a window inside a
 * desktop that must stay interactive. `disablePointerDismissal` keeps outside
 * presses from closing the dialog, so backdrop cancellation stays local to
 * this component. `Dialog`'s Popup defaults to `role="dialog"`, hence the
 * explicit `role="alertdialog"`. It carries no `aria-modal`: focus is
 * contained and Escape cancels, but the confirmation is host-local — page
 * scroll is untouched and pointer interaction outside this window stays
 * available — so claiming page-level modality would overstate it.
 *
 * The parts are portalled into an always-mounted `display: contents` anchor
 * rendered at this component's own position in the tree. Keeping that sibling
 * anchor mounted even while closed guarantees the Portal's `container` ref is
 * ready before Base UI mounts a dialog that starts open, while the two
 * `display: contents` wrappers avoid introducing a layout box. The backdrop
 * and viewport therefore keep resolving `absolute inset-0` against the window
 * frame instead of the page.
 *
 * Entrance/exit motion is CSS-driven (`data-starting-style` /
 * `data-ending-style`), which is the lifecycle Base UI waits on before
 * unmounting; an `AnimatePresence` exit could never run for a popup whose
 * mounting Base UI owns. The presentation primitives exported below keep their
 * Framer Motion behaviour for direct composition and share the class constants
 * with the semantic parts above.
 */

import { Button, Dialog, DialogPortal, DialogPrimitive } from '@atom63/ui-react'
import { motion, useReducedMotion } from 'motion/react'
import type { ComponentProps, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { cn } from '../../core/cn'

type MotionDivProps = ComponentProps<typeof motion.div>
type WindowDialogKeyDownEvent = ReactKeyboardEvent<HTMLDivElement> & {
  preventBaseUIHandler: () => void
}

interface WindowDialogPrimitiveProps {
  children: ReactNode
  className?: string
}

export interface WindowDialogProps {
  cancelLabel?: string
  children?: ReactNode
  /** Element to focus after a confirm, when the trigger no longer exists. */
  confirmFocus?: () => HTMLElement | null
  confirmLabel?: string
  description?: string
  onConfirm?: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  title: string
  variant?: 'default' | 'destructive'
}

const BACKDROP_CLASS =
  'absolute inset-0 z-[var(--z-layer-window-chrome)] [background:rgb(0_0_0_/_50%)]'
const VIEWPORT_CLASS =
  'absolute inset-0 z-[var(--z-layer-window-chrome)] flex items-center justify-center p-5'
const PANEL_CLASS =
  'relative w-full max-w-sm overflow-hidden rounded-lg border [border-color:var(--a63-border-subtle)] [box-shadow:var(--a63-elevation-3)] [background:var(--a63-surface-panel)]'
const HEADER_CLASS = 'px-5 pt-5 pb-3'
const TITLE_CLASS = 'text-lg leading-6 font-semibold [color:var(--a63-text-primary)]'
const DESCRIPTION_CLASS =
  'text-muted-foreground mt-1.5 text-sm leading-5 [color:var(--a63-text-secondary)]'
const CONTENT_CLASS = 'px-5 pt-2 pb-5'
const FOOTER_CLASS =
  'flex w-full flex-col-reverse gap-2 [border-top-width:1px] [border-top-style:solid] [border-color:var(--a63-border-subtle)] px-5 py-4 [background:var(--a63-surface-muted)] sm:min-h-13 sm:flex-row sm:items-center sm:justify-end'

const FADE_CLASS =
  'transition-opacity duration-normal data-[ending-style]:opacity-0 data-[starting-style]:opacity-0'
const PANEL_MOTION_CLASS =
  'transition-[opacity,transform] duration-normal data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-opacity'
const PANEL_SCALE_CLASS = 'data-[ending-style]:scale-95 data-[starting-style]:scale-95'

export function WindowDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmFocus,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  variant = 'default',
}: WindowDialogProps) {
  const anchorRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const confirmedRef = useRef(false)
  const wasOpenRef = useRef(open)
  const reduceMotion = Boolean(useReducedMotion())

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      confirmedRef.current = false
    }

    wasOpenRef.current = open
  }, [open])

  const handleConfirm = () => {
    confirmedRef.current = true
    onConfirm?.()
    onOpenChange(false)
  }

  const handleCancel = () => {
    confirmedRef.current = false
    onOpenChange(false)
  }

  return (
    <Dialog
      disablePointerDismissal
      modal="trap-focus"
      onOpenChange={nextOpen => {
        if (nextOpen) {
          confirmedRef.current = false
          onOpenChange(true)
          return
        }

        // Confirm already closed the dialog through `handleConfirm`; re-entering
        // the cancel path here would reset the confirm-focus decision.
        if (confirmedRef.current) {
          return
        }

        handleCancel()
      }}
      open={open}
    >
      {/* Keep the local portal container mounted so first-render controlled opens stay inside the window. */}
      <div className="contents" data-slot="window-dialog-anchor" ref={anchorRef} />

      <DialogPortal className="contents" container={anchorRef}>
        <DialogPrimitive.Backdrop
          className={cn(BACKDROP_CLASS, FADE_CLASS)}
          data-slot="window-dialog-backdrop"
          onClick={handleCancel}
        />

        <DialogPrimitive.Viewport className={VIEWPORT_CLASS} data-slot="window-dialog-viewport">
          <DialogPrimitive.Popup
            className={cn(PANEL_CLASS, PANEL_MOTION_CLASS, !reduceMotion && PANEL_SCALE_CLASS)}
            data-slot="window-dialog-panel"
            finalFocus={() => {
              if (!confirmedRef.current) {
                return true
              }

              return confirmFocus?.() ?? true
            }}
            initialFocus={cancelRef}
            onKeyDown={(event: WindowDialogKeyDownEvent) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                event.preventBaseUIHandler()
                handleCancel()
              }
            }}
            role="alertdialog"
          >
            <WindowDialogHeader>
              <DialogPrimitive.Title className={TITLE_CLASS} data-slot="window-dialog-title">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description
                  className={DESCRIPTION_CLASS}
                  data-slot="window-dialog-description"
                >
                  {description}
                </DialogPrimitive.Description>
              )}
            </WindowDialogHeader>

            {children && <WindowDialogContent>{children}</WindowDialogContent>}

            <WindowDialogFooter>
              <Button
                className="w-full sm:w-auto"
                onClick={handleCancel}
                ref={cancelRef}
                type="button"
                variant="outline"
              >
                {cancelLabel}
              </Button>
              <Button
                className="w-full sm:w-auto"
                onClick={handleConfirm}
                type="button"
                variant={variant === 'destructive' ? 'destructive' : 'default'}
              >
                {confirmLabel}
              </Button>
            </WindowDialogFooter>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPortal>
    </Dialog>
  )
}

export function WindowDialogBackdrop({ className, ...props }: MotionDivProps) {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className={cn(BACKDROP_CLASS, className)}
      data-slot="window-dialog-backdrop"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      {...props}
    />
  )
}

export function WindowDialogViewport({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <div className={cn(VIEWPORT_CLASS, className)} data-slot="window-dialog-viewport">
      {children}
    </div>
  )
}

export function WindowDialogPanel({ className, children, ...props }: MotionDivProps) {
  return (
    <motion.div
      animate={{ scale: 1, opacity: 1 }}
      className={cn(PANEL_CLASS, className)}
      data-slot="window-dialog-panel"
      exit={{ scale: 0.95, opacity: 0 }}
      initial={{ scale: 0.95, opacity: 0 }}
      transition={{ duration: 0.2 }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function WindowDialogHeader({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <div className={cn(HEADER_CLASS, className)} data-slot="window-dialog-header">
      {children}
    </div>
  )
}

export function WindowDialogTitle({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <h2 className={cn(TITLE_CLASS, className)} data-slot="window-dialog-title">
      {children}
    </h2>
  )
}

export function WindowDialogDescription({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <p className={cn(DESCRIPTION_CLASS, className)} data-slot="window-dialog-description">
      {children}
    </p>
  )
}

export function WindowDialogContent({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <div className={cn(CONTENT_CLASS, className)} data-slot="window-dialog-content">
      {children}
    </div>
  )
}

export function WindowDialogFooter({ children, className }: WindowDialogPrimitiveProps) {
  return (
    <div className={cn(FOOTER_CLASS, className)} data-slot="window-dialog-footer">
      {children}
    </div>
  )
}

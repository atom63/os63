/**
 * Agent chrome — the composable visual anatomy every agent surface shares.
 *
 * `AgentChrome` owns one `useAgentChromeController` and one controlled, contained
 * `AlertDialog` root; the primitives below read
 * that controller from context and render only neutral structure. Material,
 * width, radius, docking, and layout stay with the host: the same anatomy
 * has to work in a docked rail, a website action bar, and an OS window
 * without prop changes.
 *
 * The Root is the design system's `AlertDialog` with `container` set to the
 * chrome root: the confirmation covers the agent surface only, keeps focus
 * trapped and ignores outside presses, and leaves the page scrolling and in
 * reach, so the popup does not claim `aria-modal`.
 *
 * Chrome and transcript both receive their runtime explicitly, so mounting
 * chrome cannot fork the state identity the transcript reads.
 */

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  type ButtonProps,
} from '@atom63/ui-react'
import { Trash2, X } from 'lucide-react'
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react'
import type { AgentRuntime } from '@atom63/agent'
import { cn } from '../utils'
import {
  useAgentChromeController,
  type AgentChromeController,
  type AgentChromeLabels,
} from '@atom63/agent/react'
import { mergeRefs } from './merge-refs'

/**
 * The confirm latch is exposed as commands rather than as the raw ref so the
 * only component that mutates it is the one that owns it.
 */
interface AgentChromeContextValue {
  chromeRootRef: RefObject<HTMLDivElement | null>
  clearTriggerRef: RefObject<HTMLButtonElement | null>
  controller: AgentChromeController
  markClearConfirmed: (confirmed: boolean) => void
  wasClearConfirmed: () => boolean
}

const AgentChromeContext = createContext<AgentChromeContextValue | null>(null)

function useAgentChrome(component: string): AgentChromeContextValue {
  const context = use(AgentChromeContext)
  if (!context) {
    throw new Error(`${component} must be rendered inside <AgentChrome>.`)
  }
  return context
}

export interface AgentChromeProps extends React.ComponentProps<'div'> {
  labels?: Partial<AgentChromeLabels>
  runtime: AgentRuntime
}

export function AgentChrome({
  children,
  className,
  labels,
  ref,
  runtime,
  ...props
}: AgentChromeProps): React.ReactElement {
  const controller = useAgentChromeController({ labels, runtime })
  const chromeRootRef = useRef<HTMLDivElement | null>(null)
  const clearTriggerRef = useRef<HTMLButtonElement | null>(null)
  const clearDialogWasOpenRef = useRef(false)
  const clearConfirmedRef = useRef(false)

  const markClearConfirmed = useCallback((confirmed: boolean) => {
    clearConfirmedRef.current = confirmed
  }, [])
  const wasClearConfirmed = useCallback(() => clearConfirmedRef.current, [])

  useEffect(() => {
    if (controller.clearConfirmationOpen) {
      clearDialogWasOpenRef.current = true
      return
    }

    // On the confirmed path Clear also unmounts, so this condition is true even
    // though `AgentClearOverlay`'s `finalFocus` is already on its way to the
    // composer. Focusing the root here would steal that focus first.
    if (clearDialogWasOpenRef.current && !controller.canClear && !wasClearConfirmed()) {
      chromeRootRef.current?.focus({ preventScroll: true })
    }

    clearDialogWasOpenRef.current = false
  }, [controller.canClear, controller.clearConfirmationOpen, wasClearConfirmed])

  const context = useMemo<AgentChromeContextValue>(
    () => ({
      chromeRootRef,
      clearTriggerRef,
      controller,
      markClearConfirmed,
      wasClearConfirmed,
    }),
    [controller, markClearConfirmed, wasClearConfirmed]
  )
  const chromeRootMergedRef = useMemo(() => mergeRefs(chromeRootRef, ref), [ref])

  return (
    <AgentChromeContext value={context}>
      <AlertDialog
        container={chromeRootRef}
        onOpenChange={open => {
          if (open) {
            clearConfirmedRef.current = false
            controller.requestClear()
            return
          }

          // Confirm already closed through `confirmClear`. Base UI still emits
          // its own close event for the Action part, and re-entering the cancel
          // path here would fight the controller for the same state.
          if (clearConfirmedRef.current) {
            return
          }

          controller.cancelClear()
        }}
        open={controller.clearConfirmationOpen}
      >
        <div
          {...props}
          className={cn('relative isolate flex min-h-0 min-w-0 flex-1 flex-col', className)}
          data-slot="agent-chrome"
          ref={chromeRootMergedRef}
          tabIndex={-1}
        >
          {children}
        </div>
      </AlertDialog>
    </AgentChromeContext>
  )
}

export type AgentChromeHeaderProps = React.ComponentProps<'div'>

export function AgentChromeHeader({
  className,
  ...props
}: AgentChromeHeaderProps): React.ReactElement {
  return (
    <div
      {...props}
      className={cn(
        'border-border flex h-[var(--agent-chrome-header-height,var(--agent-side-panel-header-height,3.5rem))] min-w-0 shrink-0 items-center justify-between gap-2 border-b px-4',
        className
      )}
      data-slot="agent-chrome-header"
    />
  )
}

/** `title` names the identity heading here, so the native tooltip attribute is
 *  omitted rather than narrowed. */
export interface AgentChromeIdentityProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  accessory?: ReactNode
  context?: ReactNode
  contextClassName?: string
  headingLevel?: 2 | 3 | 4
  leading?: ReactNode
  showRuntimeStatus?: boolean
  title: ReactNode
  titleClassName?: string
}

export function AgentChromeIdentity({
  accessory,
  className,
  context,
  contextClassName,
  headingLevel = 2,
  leading,
  showRuntimeStatus = false,
  title,
  titleClassName,
  ...props
}: AgentChromeIdentityProps): React.ReactElement {
  const { controller } = useAgentChrome('AgentChromeIdentity')
  const Heading = `h${headingLevel}` as const
  const statusLabel = showRuntimeStatus ? controller.statusLabel : null
  const secondary = statusLabel ?? context

  return (
    <div
      {...props}
      className={cn('flex min-w-0 items-center gap-2', className)}
      data-slot="agent-chrome-identity"
    >
      {leading}
      <div className="flex min-w-0 flex-col">
        <Heading
          className={cn('truncate text-sm leading-tight font-semibold', titleClassName)}
          data-slot="agent-chrome-title"
        >
          {title}
        </Heading>
        {secondary != null && secondary !== false && (
          <span
            className={cn('text-muted-foreground truncate text-xs leading-tight', contextClassName)}
            data-slot="agent-chrome-context"
            data-status={statusLabel ? controller.runtimeStatus : undefined}
          >
            {secondary}
          </span>
        )}
      </div>
      {accessory}
    </div>
  )
}

export type AgentChromeActionsProps = React.ComponentProps<'div'>

export function AgentChromeActions({
  className,
  ...props
}: AgentChromeActionsProps): React.ReactElement {
  return (
    <div
      {...props}
      className={cn('gap-tight flex min-w-0 shrink-0 items-center', className)}
      data-slot="agent-chrome-actions"
    />
  )
}

export interface AgentChromeActionProps extends Omit<ButtonProps, 'children' | 'onClick'> {
  showLabel?: boolean
}

export interface AgentChromeCloseProps extends AgentChromeActionProps {
  onClose: () => void
}

/**
 * Clear is the AlertDialog trigger, so the controller — not the button — decides
 * whether confirmation opens. It stays mounted and disabled during a run so the
 * header does not reflow mid-stream.
 *
 * It renders no confirmation of its own: compose it with `AgentClearOverlay`
 * for the default presentation, or read the controller directly when the host
 * supplies its own dialog.
 */
export function AgentChromeClear({
  className,
  showLabel = false,
  size,
  tone = 'muted',
  variant = 'ghost',
  ...props
}: AgentChromeActionProps): React.ReactElement | null {
  const { clearTriggerRef, controller } = useAgentChrome('AgentChromeClear')

  if (!controller.showClear) {
    return null
  }

  return (
    <AlertDialogTrigger
      render={
        <Button
          {...props}
          className={className}
          data-slot="agent-chrome-clear"
          disabled={!controller.canClear}
          ref={clearTriggerRef}
          size={size ?? (showLabel ? 'sm' : 'icon-sm')}
          title={controller.labels.clear}
          tone={tone}
          type="button"
          variant={variant}
        >
          <Trash2 aria-hidden className="size-4" />
          {showLabel ? (
            controller.labels.clear
          ) : (
            <span className="sr-only">{controller.labels.clear}</span>
          )}
        </Button>
      }
    />
  )
}

export function AgentChromeClose({
  className,
  onClose,
  showLabel = false,
  size,
  tone = 'muted',
  variant = 'ghost',
  ...props
}: AgentChromeCloseProps): React.ReactElement {
  const { controller } = useAgentChrome('AgentChromeClose')

  return (
    <Button
      {...props}
      className={className}
      data-slot="agent-chrome-close"
      onClick={onClose}
      size={size ?? (showLabel ? 'sm' : 'icon-sm')}
      title={controller.labels.close}
      tone={tone}
      type="button"
      variant={variant}
    >
      <X aria-hidden className="size-4" />
      {showLabel ? (
        controller.labels.close
      ) : (
        <span className="sr-only">{controller.labels.close}</span>
      )}
    </Button>
  )
}

export type AgentChromeBodyProps = React.ComponentProps<'div'>

export function AgentChromeBody({ className, ...props }: AgentChromeBodyProps): React.ReactElement {
  return (
    <div
      {...props}
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden', className)}
      data-slot="agent-chrome-body"
    />
  )
}

export type AgentClearOverlayProps = Omit<
  React.ComponentProps<typeof AlertDialogContent>,
  'children' | 'finalFocus' | 'initialFocus' | 'onKeyDown' | 'render'
>

/**
 * The default clear confirmation.
 *
 * `AgentChromeClear` is only a trigger; composing it without this overlay
 * leaves the confirmation unrendered. Controller-only integrations — OS63's
 * window, for example — supply their own dialog instead and skip this.
 *
 * It is the design system's `AlertDialogContent` inside `AgentChrome`'s contained
 * `AlertDialog`, so it renders into the chrome root and covers the agent
 * surface only: a rail confirming its own clear must not black out the page
 * behind it. Because that container is an *ancestor* of this component, its
 * ref only exists after the first commit, so the confirmation must start
 * closed on first render; the controller guarantees that by initialising
 * `clearConfirmationOpen` to `false`.
 */
export function AgentClearOverlay(props: AgentClearOverlayProps): React.ReactElement {
  const { chromeRootRef, clearTriggerRef, controller, markClearConfirmed, wasClearConfirmed } =
    useAgentChrome('AgentClearOverlay')
  const cancelRef = useRef<HTMLButtonElement | null>(null)

  return (
    <AlertDialogContent
      {...props}
      finalFocus={() => {
        if (!wasClearConfirmed()) {
          const clearTrigger = clearTriggerRef.current
          if (clearTrigger && !clearTrigger.disabled) {
            return clearTrigger
          }

          return chromeRootRef.current
        }

        // Clear unmounts with the emptied thread, so the composer — then the
        // focusable chrome root — is the only destination left.
        return (
          chromeRootRef.current?.querySelector<HTMLElement>(
            '[data-slot="chat-composer"] textarea'
          ) ?? chromeRootRef.current
        )
      }}
      initialFocus={cancelRef}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault()
          markClearConfirmed(false)
          controller.cancelClear()
        }
      }}
      size="sm"
    >
      <AlertDialogHeader>
        <AlertDialogTitle>{controller.labels.clearTitle}</AlertDialogTitle>
        <AlertDialogDescription>{controller.labels.clearDescription}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel
          onClick={() => {
            markClearConfirmed(false)
          }}
          ref={cancelRef}
          variant="outline"
        >
          {controller.labels.cancel}
        </AlertDialogCancel>
        <AlertDialogAction
          onClick={() => {
            markClearConfirmed(true)
            controller.confirmClear()
          }}
          variant="destructive"
        >
          {controller.labels.clearConfirm}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  )
}

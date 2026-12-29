import {
  Alert,
  AlertAction,
  AlertIcon,
  AlertTitle,
  Button,
  ChatMessage,
  ChatTypingIndicator,
  DestinationLink,
  ScrollArea,
} from '@atom63/ui-react'
import { AlertTriangle, Check, Copy } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { createContext, lazy, memo, Suspense, use, useContext, useMemo, useState } from 'react'
import type { Components } from 'react-markdown'

// Lazy-load react-markdown (157KB) — only needed for completed (non-streaming) messages
// Once loaded, the renderer is used directly: `lazy` would still suspend for
// a tick on its first render even when the module is already in, and React
// holds a Suspense fallback on screen for a while once it shows.
let loadedMarkdownRenderer: (typeof import('./lazy-markdown'))['LazyMarkdownRenderer'] | null = null
const loadMarkdownRenderer = () =>
  import('./lazy-markdown').then(m => {
    loadedMarkdownRenderer = m.LazyMarkdownRenderer
    return m
  })
const LazyMarkdownRenderer = lazy(() =>
  loadMarkdownRenderer().then(m => ({ default: m.LazyMarkdownRenderer }))
)

/**
 * Starts loading the markdown renderer ahead of the first message, so a
 * surface that is about to show a chat does not flash the "Loading..."
 * fallback before its first bubble. Safe to call any number of times.
 */
export function preloadMarkdownRenderer(): void {
  void loadMarkdownRenderer()
}

import { isExternalMdxHref } from '@atom63/mdx'
import type React from 'react'
import { getMessageText, type AgentMessage, type AgentMessageRole } from '@atom63/agent'
import { cn } from '../utils'
import { MessageBubble } from './message-bubble'
import { WidgetErrorBoundary } from './widget-error-boundary'

/** Mirrors `WidgetSize` in @atom63/ui-react/widgets — see ChatWidgetSize below. */
type WidgetSlotComponent = React.ComponentType<{ size: ChatWidgetSize; variant?: string }>

// Cache keyed by the registry entry itself, not its id: two hosts can both
// register `profile` with different components, and an id-keyed cache would
// serve one host's component to the other. WeakMap so a discarded registry
// takes its cached component with it.
const widgetPromiseCache = new WeakMap<ChatWidgetDefinition, Promise<WidgetSlotComponent>>()
const widgetResolvedCache = new WeakMap<ChatWidgetDefinition, WidgetSlotComponent>()

// Context to track if we're inside a list (to prevent nested bubble styling on paragraphs)
const ListContext = createContext(false)
// Code inside a block keeps the block's chrome; only inline code draws its own chip.
const CodeBlockContext = createContext(false)

function MarkdownCode({ children }: { children?: React.ReactNode }): React.ReactElement {
  const insideBlock = useContext(CodeBlockContext)
  return insideBlock ? (
    <code>{children}</code>
  ) : (
    <code className="bg-accent rounded-sm px-1.5 py-0.5 font-mono text-sm font-medium">
      {children}
    </code>
  )
}

/* ── Static animation configs hoisted out of render ──
   Avoids re-creating transition/animate objects on every render,
   which is the #1 framer-motion performance pitfall. */

const MESSAGE_ENTER = { opacity: 0, y: 10 } as const
const MESSAGE_VISIBLE = { opacity: 1, y: 0 } as const
/* Exits run shorter and travel less than enters — attention has already moved on. */
const MESSAGE_EXIT = {
  opacity: 0,
  transition: { duration: 0.14, ease: 'easeIn' },
  y: -6,
} as const
const MESSAGE_TRANSITION = { duration: 0.2, ease: 'easeOut' } as const
const STILL = { duration: 0 } as const

const CARET_ANIMATE = { opacity: [0.5, 1, 0.5] }
const CARET_TRANSITION = {
  duration: 1.5,
  repeat: Number.POSITIVE_INFINITY,
} as const

/**
 * Factory function to create markdown components for ReactMarkdown
 * This is extracted to avoid linter issues with useContext in nested functions
 */
export type ChatLinkRenderer = (props: {
  children: React.ReactNode
  className: string
  href: string
}) => React.ReactNode

/**
 * Mirrors `WidgetSize` in @atom63/ui-react/widgets. Declared locally so the agent
 * package does not take a dependency on the widget package for one union.
 */
export type ChatWidgetSize = 'large' | 'medium' | 'small'

export interface ChatWidgetDefinition {
  component: () => Promise<WidgetSlotComponent>
  /** Size this widget prefers in chat. Hosts spread it in from their catalog. */
  defaultSize?: ChatWidgetSize
  id: string
}

/** Chat is a sized host; a widget that declares no preference gets the 2×1. */
const FALLBACK_WIDGET_SIZE: ChatWidgetSize = 'medium'

/**
 * Intrinsic chat footprints mirror the canonical OS63 widget cells (188px with
 * an 8px gap). Width remains fluid below the canonical footprint.
 *
 * The frame is only the BOX. A widget's composition is authored on a 256
 * design-px canvas that resolves against real pixels only once a host
 * publishes `--widget-u`, and this package does not own that unit. Registry
 * entries must therefore hand back an already-scaled component — see
 * `withWidgetViewport` in `@atom63/ui-react/widgets` — or the widget renders design px
 * at 1:1 and the shell clips whatever overflows.
 */
const CHAT_WIDGET_FRAME_STYLE: Record<ChatWidgetSize, React.CSSProperties> = {
  small: {
    aspectRatio: '1 / 1',
    maxWidth: '188px',
    width: '100%',
  },
  medium: {
    aspectRatio: '384 / 188',
    maxWidth: '384px',
    width: '100%',
  },
  large: {
    aspectRatio: '1 / 1',
    maxWidth: '384px',
    width: '100%',
  },
}

export type AgentRenderableSlot = {
  id: string
  kind: 'widget'
  variant?: string
  widgetId: string
}

export type AgentSlotRenderer = (slot: AgentRenderableSlot) => React.ReactNode

/**
 * How assistant responses are laid out.
 *
 * - `bubbles` (default) is the iMessage-style transcript: every top-level
 *   block gets its own bubble. Good for short conversational answers.
 * - `prose` renders the assistant as a flat document — no bubbles, real
 *   heading weights, bordered code blocks. Long, reference-style answers
 *   (docs assistants) read far better this way. User messages stay
 *   bubbled in both modes so the transcript still reads as a dialogue.
 */
export type AgentAssistantPresentation = 'bubbles' | 'prose'

function createMarkdownComponents(
  role: AgentMessageRole,
  presentation: AgentAssistantPresentation,
  renderLink?: ChatLinkRenderer
): Components {
  // Only render for user and assistant roles
  if (role === 'system') {
    return {}
  }

  // System messages already render with assistant styling elsewhere, so
  // "not the user" is the right test for who gets the prose treatment.
  const isProse = presentation === 'prose' && role !== 'user'

  return {
    // Each paragraph becomes its own bubble
    // UNLESS it's inside a list (to avoid nested bubbles)
    p: ({ children }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- react-markdown renders each `components` entry as a real component (hast-util-to-jsx-runtime calls jsx(Component, props)), so this IS a component boundary; the rule's PascalCase heuristic can't see it through the lowercase HTML tag name.
      const insideList = useContext(ListContext)

      // If inside a list, render without bubble styling
      if (insideList) {
        return <span className="block">{children}</span>
      }

      if (isProse) {
        return <p className="mb-3 last:mb-0">{children}</p>
      }

      // Top-level paragraph gets bubble styling
      return <MessageBubble role={role}>{children}</MessageBubble>
    },
    // Inline formatting - same text size, just styled
    strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
    em: ({ children }) => <em className="italic">{children}</em>,
    code: MarkdownCode,
    a: ({ children, href }) => {
      if (!href) {
        return <span>{children}</span>
      }

      const isAppRoute = href.startsWith('/') || href.startsWith('#')
      if (isAppRoute) {
        const className =
          'font-medium underline decoration-border underline-offset-4 transition-colors hover:text-(--a63-text-accent) hover:decoration-primary'

        return renderLink ? (
          renderLink({ children, className, href })
        ) : (
          <DestinationLink href={href} kind="internal" variant="inline">
            {children}
          </DestinationLink>
        )
      }

      if (isExternalMdxHref(href)) {
        return (
          <DestinationLink href={href} kind="external" variant="inline">
            {children}
          </DestinationLink>
        )
      }

      return (
        <DestinationLink href={href} kind="internal" variant="inline">
          {children}
        </DestinationLink>
      )
    },
    // Lists - in their own bubble
    // BUT: Nested lists (inside other lists) should NOT get bubble styling
    ul: ({ children }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- see the `p` renderer above: react-markdown `components` entries are real component boundaries.
      const insideList = useContext(ListContext)

      // If nested list, render without bubble
      if (insideList) {
        return (
          <ListContext.Provider value={true}>
            <ul className={cn('list-outside list-disc space-y-1 ps-5')}>{children}</ul>
          </ListContext.Provider>
        )
      }

      if (isProse) {
        return (
          <ListContext.Provider value={true}>
            <ul className="mb-3 list-outside list-disc space-y-1 ps-5 last:mb-0">{children}</ul>
          </ListContext.Provider>
        )
      }

      // Top-level list gets bubble styling
      return (
        <ListContext.Provider value={true}>
          <MessageBubble className="w-full" role={role}>
            <ul className="list-outside list-disc space-y-1 ps-5">{children}</ul>
          </MessageBubble>
        </ListContext.Provider>
      )
    },
    ol: ({ children }) => {
      // eslint-disable-next-line react-hooks/rules-of-hooks -- see the `p` renderer above: react-markdown `components` entries are real component boundaries.
      const insideList = useContext(ListContext)

      // If nested list, render without bubble
      if (insideList) {
        return (
          <ListContext.Provider value={true}>
            <ol className={'list-outside list-decimal space-y-1 ps-5'}>{children}</ol>
          </ListContext.Provider>
        )
      }

      if (isProse) {
        return (
          <ListContext.Provider value={true}>
            <ol className="mb-3 list-outside list-decimal space-y-1 ps-5 last:mb-0">{children}</ol>
          </ListContext.Provider>
        )
      }

      // Top-level list gets bubble styling
      return (
        <ListContext.Provider value={true}>
          <MessageBubble className="w-full" role={role}>
            <ol className="list-outside list-decimal space-y-1 ps-5">{children}</ol>
          </MessageBubble>
        </ListContext.Provider>
      )
    },
    li: ({ children }) => <li className="space-y-1">{children}</li>,
    // Headings - in their own bubble
    h1: renderHeading(role, isProse, 'text-lg'),
    h2: renderHeading(role, isProse, 'text-base'),
    h3: renderHeading(role, isProse, 'text-sm'),
    h4: renderHeading(role, isProse, 'text-sm'),
    h5: renderHeading(role, isProse, 'text-sm'),
    h6: renderHeading(role, isProse, 'text-sm'),
    // Blockquote - in its own bubble
    blockquote: ({ children }) =>
      isProse ? (
        <blockquote className="border-primary/30 text-muted-foreground mb-3 border-s-2 ps-3 last:mb-0">
          {children}
        </blockquote>
      ) : (
        <MessageBubble className="block" role={role}>
          {/* Paragraphs inside the quote stay plain: one bubble, not two. */}
          <div className="border-primary/40 border-s-2 ps-3 italic">
            <ListContext.Provider value={true}>{children}</ListContext.Provider>
          </div>
        </MessageBubble>
      ),
    // Code blocks - in their own bubble
    pre: ({ children }) =>
      isProse ? (
        <div className="border-border bg-muted/60 mb-3 max-w-full overflow-hidden rounded-lg border last:mb-0">
          <ScrollArea orientation="horizontal">
            <pre className="p-3 font-mono text-sm">
              <CodeBlockContext.Provider value={true}>{children}</CodeBlockContext.Provider>
            </pre>
          </ScrollArea>
        </div>
      ) : (
        <MessageBubble className="w-full max-w-full min-w-0" role={role}>
          {/* Code keeps its lines: it scrolls sideways instead of wrapping mid-token. */}
          <ScrollArea className="max-w-full" orientation="horizontal">
            <pre className="font-mono text-sm [overflow-wrap:normal] whitespace-pre">
              <CodeBlockContext.Provider value={true}>{children}</CodeBlockContext.Provider>
            </pre>
          </ScrollArea>
        </MessageBubble>
      ),
  }
}

/**
 * Headings collapse to a single weighted paragraph in prose mode — a chat
 * answer is a fragment, not a document, so real `h1`-`h6` semantics would
 * inject bogus landmarks into the host page's outline.
 */
function renderHeading(_role: AgentMessageRole, isProse: boolean, sizeClassName: string) {
  return function MarkdownHeading({ children }: { children?: React.ReactNode }) {
    if (isProse) {
      return <p className={cn('mb-2 font-semibold last:mb-0', sizeClassName)}>{children}</p>
    }

    // A heading labels the bubbles under it rather than reading as a message
    // of its own: weighted text aligned with the bubble text, no bubble.
    return <p className={cn('px-4 pt-1 font-semibold', sizeClassName)}>{children}</p>
  }
}

/**
 * Wrapper for in-flight text. Prose mode streams straight onto the page so
 * the answer doesn't visibly jump out of a bubble when streaming completes.
 */
function StreamingBody({
  children,
  isProse,
  role,
}: {
  children: React.ReactNode
  isProse: boolean
  role: AgentMessageRole
}) {
  if (isProse) {
    return (
      <div className="text-foreground max-w-full min-w-0 text-base leading-[1.6] [overflow-wrap:anywhere]">
        {children}
      </div>
    )
  }

  return (
    <MessageBubble className="inline-flex items-center" role={role}>
      <div className="text-base leading-[1.5]">{children}</div>
    </MessageBubble>
  )
}

interface ChatMessageProps {
  /** Layout for assistant responses. Defaults to the bubbled transcript. */
  assistantPresentation?: AgentAssistantPresentation
  message: AgentMessage
  /** Called when the user clicks "Try again" on an error message. */
  onRetry?: (messageId: string) => void
  renderLink?: ChatLinkRenderer
  renderSlot?: AgentSlotRenderer
  widgetRegistry?: ChatWidgetDefinition[]
}

function ChatMessageComponentInner({
  assistantPresentation = 'bubbles',
  message,
  onRetry,
  renderLink,
  renderSlot,
  widgetRegistry = [],
}: ChatMessageProps) {
  const reduceMotion = useReducedMotion()
  const MarkdownRenderer = loadedMarkdownRenderer ?? LazyMarkdownRenderer
  const isUser = message.role === 'user'
  const isError = message.status === 'error'
  const isStreaming = message.status === 'streaming'
  const isProse = assistantPresentation === 'prose' && !isUser

  // Parse message content for widgets. Memoized because the streaming message
  // re-renders on every token: an unmemoized scan re-ran `matchAll` and
  // `replace` over the whole answer so far each time, which is quadratic in
  // the length of the answer being streamed.
  const content = getMessageText(message) || (isError ? (message.error?.message ?? '') : '')
  const { textContent, slots } = useMemo(() => parseMessageContent(content), [content])

  // Copy-to-clipboard state for the hover-reveal button. Shows a check
  // for ~1.4s then reverts.
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      // Clipboard access denied — silently no-op.
    }
  }

  // Timestamp + Copy button — revealed on hover like macOS Messages, and on
  // keyboard focus so the copy action is reachable without a pointer. Copy
  // only appears for finished assistant messages with content.
  const actions = (
    <div
      className={cn(
        'text-muted-foreground flex h-5 items-center gap-2 text-xs opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100',
        isUser ? 'justify-end' : 'justify-start'
      )}
    >
      {!(isUser || isStreaming || isError) && textContent && (
        <button
          aria-label={copied ? 'Copied' : 'Copy message'}
          className="hover:text-foreground focus-visible:outline-ring/50 inline-flex items-center gap-1 rounded-sm px-1 py-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-solid"
          onClick={() => {
            void handleCopy()
          }}
          type="button"
        >
          {copied ? (
            <Check aria-hidden className="size-3" />
          ) : (
            <Copy aria-hidden className="size-3" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      )}
      <span>
        {new Date(message.createdAt).toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        })}
      </span>
    </div>
  )

  return (
    <motion.div
      animate={MESSAGE_VISIBLE}
      className={cn('flex px-6 py-0.5', isUser && 'justify-end')}
      exit={reduceMotion ? { opacity: 0, transition: STILL } : MESSAGE_EXIT}
      initial={reduceMotion ? false : MESSAGE_ENTER}
      transition={reduceMotion ? STILL : MESSAGE_TRANSITION}
    >
      {/* One turn: the design system ChatMessage holds the structure (an
          article named for its speaker, busy while streaming, and the action
          row); the assistant's blocks keep their macOS Messages bubbles. */}
      <ChatMessage
        actions={actions}
        appearance="plain"
        className={cn('group relative w-full max-w-xl', isUser && 'ms-auto')}
        from={isUser ? 'user' : 'assistant'}
        streaming={isStreaming}
      >
        {isUser ? (
          textContent
        ) : (
          <>
            <div className={cn('w-auto max-w-full min-w-0', isProse && !isError && 'w-full')}>
              {isError ? (
                <Alert variant="error">
                  <AlertIcon>
                    <AlertTriangle aria-hidden />
                  </AlertIcon>
                  <AlertTitle>{textContent || 'Something went wrong.'}</AlertTitle>
                  {onRetry && (
                    <AlertAction>
                      <Button
                        onClick={() => onRetry(message.id)}
                        size="sm"
                        type="button"
                        variant="outline"
                      >
                        Try again
                      </Button>
                    </AlertAction>
                  )}
                </Alert>
              ) : isStreaming ? (
                // Streaming: either the typing indicator (no content yet) or
                // plain streaming text with a blinking caret. The condition is
                // `isStreaming` alone — keying it on empty text as well made a
                // finished-but-textless answer (a widget-only reply, say) animate
                // "typing" forever after the run was already over. Plain
                // text is intentional — the previous per-word fade animation
                // spawned hundreds of motion.span components per message which
                // crushed render performance on long responses. A caret is
                // enough to signal "still typing".
                <StreamingBody isProse={isProse} role={message.role}>
                  {textContent ? (
                    <span>
                      {textContent}
                      <motion.span
                        animate={reduceMotion ? undefined : CARET_ANIMATE}
                        className="ms-1 inline-block"
                        transition={CARET_TRANSITION}
                      >
                        |
                      </motion.span>
                    </span>
                  ) : (
                    <ChatTypingIndicator />
                  )}
                </StreamingBody>
              ) : (
                // Not streaming: bubbles per block (iMessage style), or a
                // single flat document in prose mode.
                <div
                  className={cn(
                    'max-w-full min-w-0 text-base [overflow-wrap:anywhere] [&>*]:max-w-full',
                    isProse
                      ? 'text-foreground w-full leading-[1.6]'
                      : 'flex w-auto flex-col gap-2 leading-[1.5]'
                  )}
                >
                  <Suspense
                    fallback={<div className="text-muted-foreground text-sm">Loading...</div>}
                  >
                    <MarkdownRenderer
                      components={createMarkdownComponents(
                        message.role,
                        assistantPresentation,
                        renderLink
                      )}
                    >
                      {textContent}
                    </MarkdownRenderer>
                  </Suspense>
                </div>
              )}
            </div>
            {/* Render host slots such as widgets and future content cards. */}
            {!isUser && slots.length > 0 && (
              <div className="mt-1 flex w-full flex-col gap-2 overflow-visible">
                {slots.map(slot => (
                  <SlotRenderer
                    key={`${message.id}-${slot.id}`}
                    renderSlot={renderSlot}
                    slot={slot}
                    widgetRegistry={widgetRegistry}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </ChatMessage>
    </motion.div>
  )
}

/**
 * Memoized wrapper — prevents every message from re-rendering when one
 * streams. The runtime updates messages immutably and reuses the object for
 * every message it did not touch, so the default shallow prop comparison
 * correctly skips re-rendering for them. The streaming message still
 * re-renders on every token update (its reference changes), which is what we
 * want.
 */
export const ChatMessageComponent = memo(ChatMessageComponentInner)

/**
 * Parse message content for widget tags
 * Format: [WIDGET:widget-id] or [WIDGET:widget-id variant="name"]
 */
function parseMessageContent(content: string): {
  slots: AgentRenderableSlot[]
  textContent: string
} {
  const widgetRegex = /\[WIDGET:([a-z0-9/-]+)(?:\s+variant="([a-z0-9-]+)")?\]/g
  const slots: AgentRenderableSlot[] = []

  for (const [index, match] of Array.from(content.matchAll(widgetRegex)).entries()) {
    const widgetId = match[1]
    if (!widgetId) {
      continue
    }
    slots.push({
      id: `widget-${widgetId}-${index}`,
      kind: 'widget',
      variant: match[2],
      widgetId,
    })
  }

  const textContent = content.replace(widgetRegex, '').trim()

  return { slots, textContent }
}

/** Inner component that uses React.use() to suspend while loading */
function WidgetLoader({
  definition,
  size,
  variant,
}: {
  definition: ChatWidgetDefinition
  size: ChatWidgetSize
  variant?: string
}) {
  const Cached = widgetResolvedCache.get(definition)
  if (Cached) {
    return <Cached size={size} variant={variant} />
  }

  let promise = widgetPromiseCache.get(definition)
  if (!promise) {
    promise = definition.component().then(Comp => {
      widgetResolvedCache.set(definition, Comp)
      return Comp
    })
    // A rejection must not stay in the cache: the key is the host's
    // module-scope definition object, so a single failed chunk load would
    // otherwise be replayed on every future render for the life of the page.
    // The catch is attached to a branch of the chain, so `use()` still sees
    // the rejection — it only stops the browser reporting it as unhandled.
    promise.catch(() => {
      widgetPromiseCache.delete(definition)
    })
    widgetPromiseCache.set(definition, promise)
  }

  const Comp = use(promise)
  return <Comp size={size} variant={variant} />
}

/**
 * Dynamically render widget by ID using the widget registry
 */
function SlotRenderer({
  renderSlot,
  slot,
  widgetRegistry,
}: {
  renderSlot?: AgentSlotRenderer
  slot: AgentRenderableSlot
  widgetRegistry: ChatWidgetDefinition[]
}) {
  const renderedSlot = renderSlot?.(slot)
  if (renderedSlot !== undefined && renderedSlot !== null) {
    return (
      <div className="max-w-full" data-slot="agent-host-slot-frame">
        <ScrollArea orientation="horizontal">{renderedSlot}</ScrollArea>
      </div>
    )
  }

  const definition = widgetRegistry.find(widget => widget.id === slot.widgetId)
  if (!definition) {
    // The LLM can emit an id that isn't registered for this host (registries
    // differ per app). Silently no-op rather than leaking debug text to users.
    return null
  }

  const size = definition.defaultSize ?? FALLBACK_WIDGET_SIZE

  return (
    <div
      className="relative max-w-full"
      data-slot="agent-widget-frame"
      data-widget-size={size}
      style={CHAT_WIDGET_FRAME_STYLE[size]}
    >
      <WidgetErrorBoundary
        onError={() => {
          widgetPromiseCache.delete(definition)
        }}
      >
        <Suspense
          fallback={
            <div className="bg-accent flex size-full items-center justify-center rounded-2xl p-6">
              <div className="border-primary size-5 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          }
        >
          <WidgetLoader definition={definition} size={size} variant={slot.variant} />
        </Suspense>
      </WidgetErrorBoundary>
    </div>
  )
}

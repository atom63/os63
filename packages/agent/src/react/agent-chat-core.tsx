/**
 * AgentChatCore - Shared chat UI used by both OS window and website sidebar.
 * Contains messages list, input, and suggested prompts. No OS-specific chrome.
 *
 * Every lifecycle concern — streaming, cancellation, retry, draft state — lives
 * in the `AgentRuntime` this component binds to. The component only renders
 * runtime state and dispatches intents back into it.
 */

import { ChatComposer, ChatConversation, ChatSuggestions } from '@atom63/ui-react'
import { AnimatePresence } from 'motion/react'
import type React from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import {
  getMessageText,
  hasContent,
  type AgentMessage,
  type AgentRuntime,
  type AgentRuntimeStatus,
} from '@atom63/agent'
import {
  type AgentAssistantPresentation,
  type AgentSlotRenderer,
  type ChatLinkRenderer,
  ChatMessageComponent,
  type ChatWidgetDefinition,
} from './chat-message'
import { cn } from '../utils'
import { mergeRefs } from './merge-refs'

/**
 * One coarse phrase per lifecycle transition. Screen readers get "something
 * changed", not a token stream.
 */
const LIFECYCLE_ANNOUNCEMENTS = {
  aborted: 'Response stopped',
  complete: 'Response complete',
  error: 'Response failed',
  streaming: 'Response in progress',
  submitted: 'Message sent',
} as const

/**
 * The runtime keeps an answer stopped before its first word, with nothing in
 * it. The transcript leaves it out: an empty bubble says nothing.
 */
function isShown(message: AgentMessage): boolean {
  return message.status !== 'stopped' || hasContent(message)
}

/** The longest draft the composer takes; the footnote counts toward it. */
const MAX_DRAFT_LENGTH = 2000

/** Keyboard hints, and the draft's length once it nears the limit. */
function ComposerFootnote({ busy, length }: { busy: boolean; length: number }) {
  return (
    <span className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <span className="hidden sm:inline">
        {busy
          ? 'Esc to stop · ↑ to edit last message'
          : 'Enter to send · Shift+Enter for new line · ↑ to edit last'}
      </span>
      <span className="sm:hidden">{busy ? 'Tap ■ to stop' : 'AI-generated response'}</span>
      {length > 0 && (
        <span className={cn(length > MAX_DRAFT_LENGTH * 0.9 && 'text-destructive-text')}>
          {length} / {MAX_DRAFT_LENGTH}
        </span>
      )}
    </span>
  )
}

export interface AgentChatPresentationProps {
  /**
   * Layout for assistant responses. `bubbles` (default) is the
   * conversational transcript; `prose` renders flat document-style
   * answers, which reads better for long reference responses.
   */
  assistantPresentation?: AgentAssistantPresentation
  /** Whether the agent is disabled (e.g. loading) */
  disabled?: boolean
  /** Placeholder for the composer. */
  placeholder?: string
  /** Optional link renderer for app routers. */
  renderLink?: ChatLinkRenderer
  /** Optional host renderer for widgets, cards, and other rich response slots. */
  renderSlot?: AgentSlotRenderer
  /** Ref for the scroll container - OS uses useWindowScroll, website can omit */
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
  /**
   * Prompt list shown while the transcript is empty, and retired once the
   * conversation starts. There is no built-in fallback: omit it and the empty
   * state shows no prompts.
   */
  suggestedPrompts?: readonly string[]
  /**
   * Greeting shown in the empty state. There is no built-in default: omit it,
   * or pass `null`, and the transcript starts blank.
   */
  welcomeMessage?: string | null
  /** Optional widget registry used to render [WIDGET:id] tags. */
  widgetRegistry?: ChatWidgetDefinition[]
}

/** Host owns the runtime: transport, history, and isolation are its call. */
export interface AgentChatCoreProps extends AgentChatPresentationProps {
  runtime: AgentRuntime
}

/**
 * Turns runtime status transitions into one polite announcement each. A run
 * that ends at `idle` is either complete or user-stopped, which the state
 * alone cannot tell apart — the composer reports the stop through
 * `noteStopRequested` before it asks the runtime to abort.
 */
function useLifecycleAnnouncement(status: AgentRuntimeStatus) {
  const [announcement, setAnnouncement] = useState('')
  const previousStatusRef = useRef(status)
  const stopRequestedRef = useRef(false)

  useEffect(() => {
    const previous = previousStatusRef.current
    previousStatusRef.current = status

    if (previous === status) {
      return
    }

    if (status === 'submitted') {
      setAnnouncement(LIFECYCLE_ANNOUNCEMENTS.submitted)
      return
    }

    if (status === 'streaming') {
      setAnnouncement(LIFECYCLE_ANNOUNCEMENTS.streaming)
      return
    }

    if (status === 'error') {
      stopRequestedRef.current = false
      setAnnouncement(LIFECYCLE_ANNOUNCEMENTS.error)
      return
    }

    if (status === 'idle' && (previous === 'submitted' || previous === 'streaming')) {
      setAnnouncement(
        stopRequestedRef.current
          ? LIFECYCLE_ANNOUNCEMENTS.aborted
          : LIFECYCLE_ANNOUNCEMENTS.complete
      )
      stopRequestedRef.current = false
    }
  }, [status])

  const noteStopRequested = useCallback(() => {
    stopRequestedRef.current = true
  }, [])

  return { announcement, noteStopRequested }
}

export function AgentChatCore(props: AgentChatCoreProps) {
  const { runtime, ...presentation } = props

  return <AgentChatSurface {...presentation} runtime={runtime} />
}

function AgentChatSurface({
  assistantPresentation = 'bubbles',
  disabled = false,
  placeholder,
  renderLink,
  renderSlot,
  scrollContainerRef,
  suggestedPrompts: suggestedPromptsProp,
  welcomeMessage,
  widgetRegistry = [],
  runtime,
}: AgentChatCoreProps) {
  const messages = useStore(runtime.store, state => state.messages)
  const status = useStore(runtime.store, state => state.status)
  const draft = useStore(runtime.store, state => state.draft)

  // Custom greetings need a stable object reference for the same reason
  // as runtime messages: the memoized row must not re-render on every token.
  const welcome = useMemo<AgentMessage | null>(() => {
    if (welcomeMessage == null) {
      return null
    }

    return {
      createdAt: new Date().toISOString(),
      id: 'welcome',
      parts: [{ text: welcomeMessage, type: 'text' }],
      role: 'assistant',
      status: 'complete',
    }
  }, [welcomeMessage])

  const suggestedPrompts = messages.length === 0 ? (suggestedPromptsProp ?? []) : []
  // A fresh callback-ref identity makes React detach and reattach the node on
  // every render — once per streamed token here. ChatConversation follows the
  // bottom as content grows, pauses when the reader scrolls up, and offers a
  // jump-to-latest button; the host only gets the scrolling element.
  const viewportRef = useMemo(() => mergeRefs(scrollContainerRef), [scrollContainerRef])

  const isBusy = status === 'submitted' || status === 'streaming'
  const suggestedPromptsDisabled = disabled || isBusy
  const { announcement, noteStopRequested } = useLifecycleAnnouncement(status)
  const handleSend = useCallback(
    (content: string) => {
      // Rejections here are lifecycle guards (empty input, a run already in
      // flight); failures the user must see are already written into the
      // transcript as an error message.
      runtime.send({ text: content }).catch(() => {})
    },
    [runtime]
  )

  const handleRetry = useCallback(
    (messageId: string) => {
      runtime.retry(messageId).catch(() => {})
    },
    [runtime]
  )

  // Phase 1 has no branching or positional replay: the runtime only accepts a
  // retry for the newest transcript entry when it is the failed assistant
  // answer. Older error rows therefore render without a control that the
  // runtime would only reject with `invalid-state`.
  //
  // `error.retryable` is the second gate. `unauthorized` and `invalid-state`
  // are settled: re-running them reproduces the same failure, so offering the
  // control would only invite the user to fail again.
  const lastMessage = messages[messages.length - 1]
  const retryableMessageId =
    lastMessage?.role === 'assistant' &&
    lastMessage.status === 'error' &&
    lastMessage.error?.retryable !== false
      ? lastMessage.id
      : null

  const handleStop = useCallback(() => {
    noteStopRequested()
    runtime.stop('user')
  }, [noteStopRequested, runtime])

  const handleDraftChange = useCallback(
    (value: string) => {
      runtime.setDraft(value)
    },
    [runtime]
  )

  // Last user message content — passed to ChatComposer so Up-arrow can
  // populate the input for edit-and-resend. Walk backward rather than use
  // findLast, which requires an es2023 lib that tsc -b may not target.
  let lastUserMessage: string | undefined
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m?.role === 'user') {
      lastUserMessage = getMessageText(m)
      break
    }
  }

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      {/* One coarse announcement per lifecycle change. Tokens are not
          announced — a live region that reads every delta is unusable. */}
      <div className="sr-only" role="status">
        {announcement}
      </div>

      {/* A vertical scroll area: the transcript stays at the viewport width,
          so only explicit children such as code blocks scroll sideways. */}
      <ChatConversation className="min-h-0 min-w-0 flex-1" viewportRef={viewportRef}>
        <div className="space-y-1">
          {/* Welcome message only shows in the empty state.
              Once the user has sent a first message, hide it to reclaim
              vertical space. Object reference is stable so the memoized
              component doesn't re-render on every token. */}
          {messages.length === 0 && welcome && (
            <ChatMessageComponent assistantPresentation={assistantPresentation} message={welcome} />
          )}
          <AnimatePresence mode="popLayout">
            {messages.filter(isShown).map(message => (
              <ChatMessageComponent
                assistantPresentation={assistantPresentation}
                key={message.id}
                message={message}
                onRetry={message.id === retryableMessageId ? handleRetry : undefined}
                renderLink={renderLink}
                renderSlot={renderSlot}
                widgetRegistry={widgetRegistry}
              />
            ))}
          </AnimatePresence>
        </div>
      </ChatConversation>

      <div className="flex min-w-0 shrink-0 flex-col gap-2 px-4 pb-4">
        <ChatSuggestions
          disabled={suggestedPromptsDisabled}
          onSelect={handleSend}
          suggestions={suggestedPrompts}
        />
        <ChatComposer
          disabled={disabled}
          footnote={<ComposerFootnote busy={isBusy} length={draft.length} />}
          onStop={handleStop}
          onSubmit={handleSend}
          onValueChange={handleDraftChange}
          placeholder={placeholder ?? 'Ask me anything...'}
          recallValue={lastUserMessage}
          status={status === 'submitted' || status === 'streaming' ? status : 'idle'}
          stopLabel="Stop generating response"
          textareaProps={{ maxLength: MAX_DRAFT_LENGTH }}
          value={draft}
        />
      </div>
    </div>
  )
}

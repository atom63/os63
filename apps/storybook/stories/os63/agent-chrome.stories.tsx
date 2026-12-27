import {
  AgentTransportError,
  createAgentRuntime,
  type AgentRuntime,
  type AgentTransport,
  type AgentTransportEvent,
} from '@atom63/agent'
import { useAgentChromeController, useOwnedAgentRuntime } from '@atom63/agent/react'
import {
  AgentChatCore,
  AgentChrome,
  AgentChromeActions,
  AgentChromeBody,
  AgentChromeClear,
  AgentChromeClose,
  AgentChromeHeader,
  AgentChromeIdentity,
  AgentClearOverlay,
  AgentSidePanel,
} from '@atom63/agent-chat/react'
import { Button } from '@atom63/ui-react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Sparkles, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * The chrome system, reviewed on its own.
 *
 * `AgentChrome` owns behavior and semantic anatomy — identity, status language,
 * action visibility, and the accessible clear confirmation. Placement, material,
 * radius, and width stay with the host, which is why the same primitives read as
 * a docked rail, a floating website card, an OS window, and a full-screen sheet
 * without prop changes.
 *
 * Every runtime here is a deterministic scripted transport. No provider is
 * called, so each story renders the same thing on every open.
 */
const meta = {
  title: 'OS63 Apps/Agent Chrome',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

type RunPhase = 'complete' | 'error' | 'streaming' | 'submitted'

/** Resolves on the delay or the moment the run is aborted, whichever is first. */
function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    if (signal.aborted) {
      resolve()
      return
    }
    const timeout = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timeout)
      resolve()
    }
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Never settles until the run is aborted — parks one status on screen. */
function hold(signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    if (signal.aborted) {
      resolve()
      return
    }
    signal.addEventListener('abort', () => resolve(), { once: true })
  })
}

/**
 * Deterministic stand-in for the network transport. `phase` decides where the
 * scripted run stops, which is how a story parks the chrome in one lifecycle
 * state without depending on timing luck.
 */
function createScriptedTransport(options: {
  phase: RunPhase
  reply: string
  wordDelayMs: number
}): AgentTransport {
  const { phase, reply, wordDelayMs } = options

  return {
    async *stream(request, { signal }): AsyncGenerator<AgentTransportEvent> {
      if (phase === 'error') {
        throw new AgentTransportError({
          code: 'network',
          message: 'The agent service could not be reached.',
          retryable: true,
        })
      }

      if (phase === 'submitted') {
        await hold(signal)
        return
      }

      yield { runId: request.runId, type: 'response-start' }

      for (const word of reply.split(' ')) {
        await wait(wordDelayMs, signal)
        if (signal.aborted) {
          return
        }
        yield { delta: `${word} `, runId: request.runId, type: 'text-delta' }
      }

      if (phase === 'streaming') {
        await hold(signal)
        return
      }

      yield { runId: request.runId, type: 'finish' }
    },
  }
}

function createStoryRuntime(options: {
  phase: RunPhase
  reply: string
  threadId: string
  wordDelayMs: number
}): AgentRuntime {
  return createAgentRuntime({
    getSystemPrompt: query => `Storybook chrome review: ${query}`,
    threadId: options.threadId,
    transport: createScriptedTransport(options),
  })
}

/**
 * Sends one scripted message on mount so a story can be reviewed in a lifecycle
 * state rather than in an empty transcript.
 */
function useScriptedRuntime(options: {
  phase: RunPhase
  prompt?: string | null
  reply: string
  threadId: string
  wordDelayMs?: number
}): AgentRuntime {
  const { phase, prompt = null, reply, threadId, wordDelayMs = 90 } = options
  const runtime = useOwnedAgentRuntime(() =>
    createStoryRuntime({ phase, reply, threadId, wordDelayMs })
  )
  const sentRef = useRef(false)

  useEffect(() => {
    if (!prompt || sentRef.current) {
      return
    }
    sentRef.current = true
    void runtime.send({ text: prompt })
  }, [prompt, runtime])

  return runtime
}

/**
 * Close is host-owned dismissal: it neither clears nor disposes. Each host form
 * unmounts its surface and offers a reopen, which is also how a reviewer can
 * check that the transcript survived the close.
 */
function useDismissal() {
  const [dismissed, setDismissed] = useState(false)
  const dismiss = useCallback(() => setDismissed(true), [])
  const reopen = useCallback(() => setDismissed(false), [])

  return { dismiss, dismissed, reopen }
}

function ReopenNotice({ onReopen }: { onReopen: () => void }) {
  return (
    <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-sm">
      <p>Closed by the host. The runtime was neither cleared nor disposed.</p>
      <Button onClick={onReopen} size="sm" type="button" variant="outline">
        Reopen agent
      </Button>
    </div>
  )
}

function Caption({ children, title }: { children: ReactNode; title: string }) {
  return (
    <div className="mb-3">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-muted-foreground text-xs">{children}</p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Anatomy                                                                     */
/* -------------------------------------------------------------------------- */

const ANATOMY_REPLY =
  'Chrome owns identity, status, actions, and the clear confirmation. The host owns everything spatial.'

function AnatomyPlayground() {
  const runtime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'What does the chrome own?',
    reply: ANATOMY_REPLY,
    threadId: 'story-chrome-anatomy',
  })
  const { dismiss, dismissed, reopen } = useDismissal()

  return (
    <div className="bg-background text-foreground min-h-screen p-6">
      <p className="text-muted-foreground mb-4 max-w-3xl text-sm">
        One <code>AgentChrome</code> with every part mounted: identity (title plus context or
        status), the actions cluster, the body, and the default clear overlay. Open{' '}
        <strong>Clear chat history</strong> to see the contained confirmation — it covers this
        surface only, never the page behind it.
      </p>

      <div className="border-border bg-card shadow-elevation-4 h-140 max-w-2xl overflow-hidden rounded-xl border">
        {dismissed ? (
          <ReopenNotice onReopen={reopen} />
        ) : (
          <AgentChrome className="h-full" labels={{ close: 'Dismiss agent' }} runtime={runtime}>
            <AgentChromeHeader>
              <AgentChromeIdentity
                context="Storybook"
                leading={
                  <span
                    aria-hidden
                    className="bg-primary/10 flex size-7 shrink-0 items-center justify-center rounded-md text-(--a63-text-accent)"
                  >
                    <Sparkles className="size-4" />
                  </span>
                }
                showRuntimeStatus
                title="Agent chrome"
              />
              <AgentChromeActions>
                <AgentChromeClear />
                <AgentChromeClose onClose={dismiss} />
              </AgentChromeActions>
            </AgentChromeHeader>
            <AgentChromeBody>
              <AgentChatCore
                runtime={runtime}
                suggestedPrompts={['What does the chrome own?', 'What does the host own?']}
                welcomeMessage="Chrome anatomy review surface."
              />
            </AgentChromeBody>
            <AgentClearOverlay />
          </AgentChrome>
        )}
      </div>
    </div>
  )
}

export const Anatomy: Story = {
  render: () => <AnatomyPlayground />,
}

/* -------------------------------------------------------------------------- */
/* Clear confirmation, open                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The clear confirmation open over a finished thread, as the website card shows
 * it. The PR screenshot job captures this story, so a design-system bump that
 * changes or drops the confirmation's styles shows up in the PR's before/after
 * images instead of on the live site.
 */
function ClearConfirmationOpen() {
  const runtime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'Can I start over?',
    reply: 'Clear the chat to start a new thread.',
    threadId: 'story-chrome-clear-open',
    wordDelayMs: 0,
  })
  const surfaceRef = useRef<HTMLDivElement>(null)

  // Open the confirmation the way a visitor does, once Clear is enabled.
  useEffect(() => {
    const interval = window.setInterval(() => {
      const clear = surfaceRef.current?.querySelector<HTMLButtonElement>(
        '[data-trigger-slot="agent-chrome-clear"]'
      )
      if (clear && !clear.disabled) {
        window.clearInterval(interval)
        clear.click()
      }
    }, 50)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <div className="bg-background text-foreground min-h-screen p-6">
      <div
        className="border-border/60 bg-card/80 shadow-elevation-4 h-105 max-w-md overflow-hidden rounded-2xl border backdrop-blur-md"
        ref={surfaceRef}
      >
        <AgentChrome className="size-full" runtime={runtime}>
          <AgentChromeHeader>
            <AgentChromeIdentity context="Help" title="Chat with A63" />
            <AgentChromeActions>
              <AgentChromeClear />
              <AgentChromeClose onClose={() => {}} />
            </AgentChromeActions>
          </AgentChromeHeader>
          <AgentChromeBody>
            <AgentChatCore runtime={runtime} welcomeMessage="Ask about this desktop." />
          </AgentChromeBody>
          <AgentClearOverlay />
        </AgentChrome>
      </div>
    </div>
  )
}

export const ClearConfirmation: Story = {
  render: () => <ClearConfirmationOpen />,
}

/* -------------------------------------------------------------------------- */
/* Host forms                                                                  */
/* -------------------------------------------------------------------------- */

/** Website-like floating card: same primitives, product typography and material. */
function WebsiteCardForm() {
  const runtime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'Does the card keep its own material?',
    reply: 'The website card keeps its own display type and floating material.',
    threadId: 'story-chrome-website-card',
  })
  const { dismiss, dismissed, reopen } = useDismissal()

  return (
    <div className="border-border/60 bg-card/80 shadow-elevation-4 h-105 overflow-hidden rounded-2xl border backdrop-blur-md">
      {dismissed ? (
        <ReopenNotice onReopen={reopen} />
      ) : (
        <AgentChrome className="size-full" runtime={runtime}>
          <AgentChromeHeader>
            <AgentChromeIdentity
              context="Help"
              showRuntimeStatus
              title="Chat with A63"
              titleClassName="font-secondary text-lg"
            />
            <AgentChromeActions>
              <AgentChromeClear />
              <AgentChromeClose onClose={dismiss} />
            </AgentChromeActions>
          </AgentChromeHeader>
          <AgentChromeBody>
            <AgentChatCore runtime={runtime} welcomeMessage="Ask about this desktop." />
          </AgentChromeBody>
          <AgentClearOverlay />
        </AgentChrome>
      )}
    </div>
  )
}

/**
 * OS-like frame: the window title bar already carries application identity, so
 * this form consumes the controller directly and renders no second Agent
 * header — only a toolbar summary, the Clear action, and an OS-native
 * confirmation surface driven by the same controller.
 */
function OsWindowForm() {
  const runtime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'How many title bars does the OS window get?',
    reply: 'The OS window keeps one title bar; the toolbar maps the same controller.',
    threadId: 'story-chrome-os-window',
  })
  const chrome = useAgentChromeController({ runtime })
  const messageLabel = chrome.userMessageCount === 1 ? 'message' : 'messages'
  const toolbarLabel = chrome.statusLabel
    ? `${chrome.userMessageCount} ${messageLabel} · ${chrome.statusLabel}`
    : `${chrome.userMessageCount} ${messageLabel}`

  return (
    <div className="border-border bg-card shadow-elevation-4 relative flex h-105 flex-col overflow-hidden rounded-xl border">
      {/* Visual stand-in for the OS63 title bar — the only identity row here. */}
      <div className="border-border bg-muted/40 flex h-9 shrink-0 items-center gap-2 border-b px-3">
        <span aria-hidden className="bg-destructive/70 size-3 rounded-full" />
        <span aria-hidden className="bg-muted-foreground/40 size-3 rounded-full" />
        <span aria-hidden className="bg-muted-foreground/40 size-3 rounded-full" />
        <span className="text-muted-foreground ms-2 text-xs font-medium">Agent Chat</span>
      </div>

      {chrome.messageCount > 0 && (
        <div className="border-border flex h-10 shrink-0 items-center justify-between border-b px-3">
          <span className="text-muted-foreground text-sm">{toolbarLabel}</span>
          {chrome.showClear ? (
            <Button
              disabled={!chrome.canClear}
              onClick={chrome.requestClear}
              size="sm"
              title={chrome.labels.clear}
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Trash2 className="size-4" />
              {chrome.labels.clear}
            </Button>
          ) : null}
        </div>
      )}

      <AgentChatCore runtime={runtime} welcomeMessage="OS window agent surface." />

      {chrome.clearConfirmationOpen && (
        <div className="border-border bg-popover/95 absolute inset-x-0 bottom-0 border-t p-3 text-sm">
          <p className="font-medium">{chrome.labels.clearTitle}</p>
          <p className="text-muted-foreground text-xs">{chrome.labels.clearDescription}</p>
          <div className="mt-2 flex justify-end gap-2">
            <Button onClick={chrome.cancelClear} size="sm" type="button" variant="outline">
              {chrome.labels.cancel}
            </Button>
            <Button onClick={chrome.confirmClear} size="sm" type="button" variant="destructive">
              {chrome.labels.clearConfirm}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function FullScreenForm() {
  const runtime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'Does the full-screen form change any props?',
    reply: 'No. The same AgentSidePanel fills whatever box the host gives it.',
    threadId: 'story-chrome-full-screen',
  })
  const { dismiss, dismissed, reopen } = useDismissal()

  return (
    <div className="border-border h-105 overflow-hidden rounded-xl border">
      {dismissed ? (
        <ReopenNotice onReopen={reopen} />
      ) : (
        <AgentSidePanel
          context="Full screen"
          onClose={dismiss}
          runtime={runtime}
          showRuntimeStatus
          welcomeMessage="Full-screen sheet form."
        />
      )}
    </div>
  )
}

function HostFormsPlayground() {
  const railRuntime = useScriptedRuntime({
    phase: 'complete',
    prompt: 'What stays with the host?',
    reply: 'Placement, breakpoints, portals, and material stay with the host.',
    threadId: 'story-chrome-rail',
  })

  return (
    <div className="bg-background text-foreground min-h-screen p-6">
      <p className="text-muted-foreground mb-6 max-w-3xl text-sm">
        Four host forms, one chrome system. Nothing below changes a chrome prop to get a different
        shape — the host changes the box.
      </p>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <section className="min-w-0">
          <Caption title="1 · Docked rail (blessed composition)">
            <code>AgentSidePanel</code> unchanged, dropped into a fixed-width column.
          </Caption>
          <div className="border-border h-105 w-full max-w-95 overflow-hidden rounded-xl border">
            <AgentSidePanel
              context="Design system"
              runtime={railRuntime}
              showRuntimeStatus
              side="right"
              welcomeMessage="Docked rail form."
            />
          </div>
        </section>

        <section className="min-w-0">
          <Caption title="2 · Website card (primitives)">
            Same primitives, product display type, rounded floating material.
          </Caption>
          <WebsiteCardForm />
        </section>

        <section className="min-w-0">
          <Caption title="3 · OS window (controller only)">
            Visual stand-in only. The real OS app maps this controller into{' '}
            <code>WindowToolbar</code> and <code>WindowDialog</code>; this story does not claim live
            dialog semantics.
          </Caption>
          <OsWindowForm />
        </section>

        <section className="min-w-0">
          <Caption title="4 · Full-screen host frame">
            <code>AgentSidePanel</code> again — the host supplies a full-bleed box instead of a
            rail.
          </Caption>
          <FullScreenForm />
        </section>
      </div>
    </div>
  )
}

export const HostForms: Story = {
  render: () => <HostFormsPlayground />,
}

/* -------------------------------------------------------------------------- */
/* States                                                                      */
/* -------------------------------------------------------------------------- */

function StateCell({
  children,
  description,
  title,
}: {
  children: ReactNode
  description: string
  title: string
}) {
  return (
    // `min-w-0` so a grid item can shrink below its content's min-content width,
    // the same way every real host clips the panel instead of widening the page.
    <section className="min-w-0">
      <Caption title={title}>{description}</Caption>
      <div className="border-border h-95 overflow-hidden rounded-xl border">{children}</div>
    </section>
  )
}

function StatePanel({
  context,
  phase,
  prompt,
  reply,
  threadId,
}: {
  context: string
  phase: RunPhase
  prompt?: string | null
  reply: string
  threadId: string
}) {
  const runtime = useScriptedRuntime({
    phase,
    prompt,
    reply,
    threadId,
    // Slow enough that the streaming state stays legible while it is reviewed.
    wordDelayMs: phase === 'streaming' ? 700 : 90,
  })

  return (
    <AgentSidePanel
      context={context}
      runtime={runtime}
      showRuntimeStatus
      welcomeMessage="Ask the agent anything."
    />
  )
}

function StatesPlayground() {
  return (
    <div className="bg-background text-foreground min-h-screen p-6">
      <p className="text-muted-foreground mb-6 max-w-3xl text-sm">
        Each panel owns a scripted runtime parked in one lifecycle state. Clear is hidden while the
        thread is empty, mounted-but-disabled during a run, and enabled once the run settles. Status
        language comes from the controller and is visible only — <code>AgentChatCore</code> stays
        the single live region.
      </p>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <StateCell
          description="No messages yet, so no Clear action and no status line."
          title="Empty"
        >
          <StatePanel
            context="Empty thread"
            phase="complete"
            prompt={null}
            reply=""
            threadId="story-state-empty"
          />
        </StateCell>

        <StateCell
          description="Sent, nothing streamed back yet. Clear is mounted but disabled."
          title="Submitted"
        >
          <StatePanel
            context="Idle context"
            phase="submitted"
            prompt="Tell me about the chrome system"
            reply=""
            threadId="story-state-submitted"
          />
        </StateCell>

        <StateCell
          description="Tokens arriving. The header keeps its height; only the status word changes."
          title="Streaming"
        >
          <StatePanel
            context="Idle context"
            phase="streaming"
            prompt="Stream me an answer"
            reply="Streaming answer that stays mid-flight so the responding status is reviewable."
            threadId="story-state-streaming"
          />
        </StateCell>

        <StateCell
          description="Run settled. Status hands the row back to the host context and Clear is enabled."
          title="Complete"
        >
          <StatePanel
            context="Idle context"
            phase="complete"
            prompt="Finish an answer"
            reply="Completed answer. The status line hands the row back to the host context."
            threadId="story-state-complete"
          />
        </StateCell>

        <StateCell
          description="Transport failed. Status reads Unavailable, retry is offered, and Clear stays usable."
          title="Error"
        >
          <StatePanel
            context="Idle context"
            phase="error"
            prompt="Break the transport"
            reply=""
            threadId="story-state-error"
          />
        </StateCell>

        <StateCell
          description="Press Clear chat history: focus enters the alertdialog on Cancel; Escape closes it and restores focus to the trigger."
          title="Clear confirmation (interactive)"
        >
          <StatePanel
            context="Idle context"
            phase="complete"
            prompt="Show me the clear confirmation"
            reply="Answer to clear. Open the confirmation from the header action."
            threadId="story-state-clear-confirm"
          />
        </StateCell>
      </div>
    </div>
  )
}

export const States: Story = {
  render: () => <StatesPlayground />,
}

import {
  createAgentRuntime,
  type AgentRuntime,
  type AgentTransport,
  type AgentTransportEvent,
} from '@atom63/agent'
import { useOwnedAgentRuntime } from '@atom63/agent/react'
import { AgentSidePanel, type ChatWidgetDefinition } from '@atom63/agent-chat/react'
import type { Meta, StoryObj } from '@storybook/react-vite'

/**
 * Two panels, two runtimes, one page. Everything a runtime owns — draft,
 * transcript, run state, widget registry — has to stay on its own side of the
 * split: typing or clearing on the left must never touch the right, and both
 * can stream at the same time.
 */
const meta = {
  title: 'OS63 Apps/Agent Runtime Isolation',
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta

type Story = StoryObj<typeof meta>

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

/**
 * Deterministic stand-in for the network transport: the same prompt always
 * produces the same reply, one word at a time, so two panels can be compared
 * side by side while both are mid-stream.
 */
function createScriptedTransport(reply: string, wordDelayMs: number): AgentTransport {
  return {
    async *stream(request, { signal }): AsyncGenerator<AgentTransportEvent> {
      yield { runId: request.runId, type: 'response-start' }

      for (const word of reply.split(' ')) {
        await wait(wordDelayMs, signal)
        if (signal.aborted) {
          return
        }
        yield { delta: `${word} `, runId: request.runId, type: 'text-delta' }
      }

      yield { runId: request.runId, type: 'finish' }
    },
  }
}

function createScriptedRuntime(options: {
  persona: string
  reply: string
  threadId: string
  wordDelayMs: number
}): AgentRuntime {
  return createAgentRuntime({
    getSystemPrompt: query => `${options.persona}: ${query}`,
    threadId: options.threadId,
    transport: createScriptedTransport(options.reply, options.wordDelayMs),
  })
}

/**
 * Both registries answer to `profile`. Resolution is by registry entry, not by
 * id, so each panel renders its own card.
 */
const alphaRegistry: ChatWidgetDefinition[] = [
  {
    component: async () => WorkspaceProfileCard,
    defaultSize: 'medium',
    id: 'profile',
  },
]

const bravoRegistry: ChatWidgetDefinition[] = [
  {
    component: async () => SupportProfileCard,
    defaultSize: 'medium',
    id: 'profile',
  },
]

function WorkspaceProfileCard() {
  return (
    <div className="border-border bg-card rounded-lg border p-3 text-sm">
      <p className="font-medium">Workspace profile</p>
      <p className="text-muted-foreground">Rendered from the left panel&apos;s registry.</p>
    </div>
  )
}

function SupportProfileCard() {
  return (
    <div className="border-border bg-card rounded-lg border p-3 text-sm">
      <p className="font-medium">Support profile</p>
      <p className="text-muted-foreground">Rendered from the right panel&apos;s registry.</p>
    </div>
  )
}

function RuntimeIsolationPlayground() {
  const workspaceRuntime = useOwnedAgentRuntime(() =>
    createScriptedRuntime({
      persona: 'workspace',
      reply: 'Workspace runtime answering on its own thread. [WIDGET:profile]',
      threadId: 'story-workspace',
      wordDelayMs: 110,
    })
  )
  const supportRuntime = useOwnedAgentRuntime(() =>
    createScriptedRuntime({
      persona: 'support',
      reply: 'Support runtime streaming at a different pace entirely. [WIDGET:profile]',
      threadId: 'story-support',
      wordDelayMs: 220,
    })
  )

  return (
    <div className="bg-background text-foreground min-h-screen p-6">
      <p className="text-muted-foreground mb-4 max-w-3xl text-sm">
        Send a message in both composers: each transcript, draft, and clear action stays with its
        own runtime, both streams run at once, and both registries resolve <code>profile</code> to
        their own component.
      </p>
      <div className="border-border shadow-elevation-4 grid h-160 grid-cols-2 overflow-hidden rounded-xl border">
        <AgentSidePanel
          runtime={workspaceRuntime}
          side="left"
          suggestedPrompts={['What is this workspace?', 'Show me the profile widget']}
          title="Workspace agent"
          welcomeMessage="Workspace runtime. Nothing here reaches the panel on the right."
          widgetRegistry={alphaRegistry}
        />
        <AgentSidePanel
          runtime={supportRuntime}
          side="right"
          suggestedPrompts={['Open a ticket', 'Show me the profile widget']}
          title="Support agent"
          welcomeMessage="Support runtime. Its own thread, draft, and transcript."
          widgetRegistry={bravoRegistry}
        />
      </div>
    </div>
  )
}

export const TwoIsolatedRuntimes: Story = {
  render: () => <RuntimeIsolationPlayground />,
}

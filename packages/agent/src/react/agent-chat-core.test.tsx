import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type React from 'react'
import { createRef } from 'react'
import type { Components } from 'react-markdown'
import { describe, expect, it, vi } from 'vitest'
import {
  AgentTransportError,
  createAgentRuntime,
  type AgentRuntime,
  type AgentTransport,
} from '@atom63/agent'
import { AgentChatCore } from './agent-chat-core'
import { AgentSidePanel } from './agent-side-panel'

vi.mock('./lazy-markdown', () => ({
  LazyMarkdownRenderer({ children, components }: { children: string; components: Components }) {
    const Paragraph = components.p as React.ComponentType<{ children: React.ReactNode }> | undefined

    return Paragraph ? <Paragraph>{children}</Paragraph> : <p>{children}</p>
  },
}))

const successfulTransport: AgentTransport = {
  async *stream(request) {
    yield { runId: request.runId, type: 'response-start' }
    yield { delta: 'Answer', runId: request.runId, type: 'text-delta' }
    yield { runId: request.runId, type: 'finish' }
  },
}

/** Streams one chunk and then hangs until the run is aborted. */
const pendingTransport: AgentTransport = {
  async *stream(request, { signal }) {
    yield { runId: request.runId, type: 'response-start' }
    yield { delta: 'Working', runId: request.runId, type: 'text-delta' }
    await new Promise<void>(resolve => {
      signal.addEventListener('abort', () => resolve(), { once: true })
    })
  },
}

function createTestRuntime(transport: AgentTransport, threadId: string): AgentRuntime {
  return createAgentRuntime({
    getSystemPrompt: query => `system: ${query}`,
    threadId,
    transport,
  })
}

async function sendThroughComposer(index: number, text: string) {
  const composer = screen.getAllByLabelText('Message')[index]
  if (!composer) {
    throw new Error(`No composer at index ${index}`)
  }

  // Scope the send button to this composer's form: a sibling core that is
  // already streaming shows Stop instead, so global indexes drift.
  const form = composer.closest('form')
  const send = form?.querySelector<HTMLButtonElement>('button[type="submit"]')
  if (!send) {
    throw new Error(`No send button at index ${index}`)
  }

  await act(async () => {
    fireEvent.change(composer, { target: { value: text } })
  })
  await act(async () => {
    fireEvent.click(send)
  })
}

describe('AgentChatCore with an explicit runtime', () => {
  it('holds the transcript in the design system ChatConversation', () => {
    const runtime = createTestRuntime(successfulTransport, 'scroll-area')
    const scrollContainerRef = createRef<HTMLDivElement>()
    const { container } = render(
      <AgentChatCore runtime={runtime} scrollContainerRef={scrollContainerRef} />
    )

    const conversation = container.querySelector('[data-slot="chat-conversation"]')
    const viewport = conversation?.querySelector('[data-slot="scroll-area-viewport"]')

    expect(conversation).toHaveAttribute('data-state', 'following')
    expect(viewport).toHaveAttribute('data-scroll-fade')
    expect(scrollContainerRef.current).toBe(viewport)
  })

  it('composes with the design system composer and suggestions', () => {
    const runtime = createTestRuntime(successfulTransport, 'composer')
    const { container } = render(
      <AgentChatCore runtime={runtime} suggestedPrompts={['What do you build?']} />
    )

    expect(container.querySelector('[data-slot="chat-composer"] textarea')).toHaveAccessibleName(
      'Message'
    )
    expect(screen.getByRole('group', { name: 'Suggestions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'What do you build?' })).toBeEnabled()
  })

  it('streams through the supplied runtime and announces status', async () => {
    const runtime = createTestRuntime(successfulTransport, 'explicit-success')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'Question')

    expect(await screen.findByText('Answer')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Response complete')
    expect(runtime.getState().messages).toHaveLength(2)
  })

  it('leaves an answer stopped before its first word out of the transcript', async () => {
    const silentTransport: AgentTransport = {
      async *stream(request, { signal }) {
        yield { runId: request.runId, type: 'response-start' }
        await new Promise<void>(resolve => {
          signal.addEventListener('abort', () => resolve(), { once: true })
        })
      },
    }
    const runtime = createTestRuntime(silentTransport, 'stopped-silent')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'Question')
    await waitFor(() => {
      expect(screen.getAllByRole('article')).toHaveLength(2)
    })

    act(() => {
      runtime.stop()
    })

    await waitFor(() => {
      expect(screen.getAllByRole('article')).toHaveLength(1)
    })
  })

  it('stops only the supplied runtime', async () => {
    const first = createTestRuntime(pendingTransport, 'pending-first')
    const second = createTestRuntime(pendingTransport, 'pending-second')

    render(
      <>
        <AgentChatCore runtime={first} />
        <AgentChatCore runtime={second} />
      </>
    )

    await sendThroughComposer(0, 'First')
    await sendThroughComposer(1, 'Second')

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: 'Stop generating response' })).toHaveLength(2)
    })

    const stop = screen.getAllByRole('button', { name: 'Stop generating response' })[0]
    if (!stop) {
      throw new Error('No stop button rendered')
    }
    await act(async () => {
      fireEvent.click(stop)
    })

    expect(first.getState().activeRunId).toBeNull()
    expect(second.getState().activeRunId).not.toBeNull()

    // Stopping releases the hanging transport, so let React apply the
    // resulting state update inside act instead of after the test ends.
    await act(async () => {
      second.stop('test cleanup')
    })
  })

  it('keeps composer drafts isolated per runtime', async () => {
    const first = createTestRuntime(pendingTransport, 'draft-first')
    const second = createTestRuntime(pendingTransport, 'draft-second')

    render(
      <>
        <AgentChatCore runtime={first} />
        <AgentChatCore runtime={second} />
      </>
    )

    const composers = screen.getAllByLabelText('Message')
    await act(async () => {
      fireEvent.change(composers[0] as HTMLTextAreaElement, { target: { value: 'only first' } })
    })

    expect(first.getState().draft).toBe('only first')
    expect(second.getState().draft).toBe('')
    expect((composers[1] as HTMLTextAreaElement).value).toBe('')
  })

  it('announces a stopped response without announcing every token', async () => {
    const runtime = createTestRuntime(pendingTransport, 'announce-stop')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'Question')

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Response in progress')
    })

    const stop = screen.getByRole('button', { name: 'Stop generating response' })
    await act(async () => {
      fireEvent.click(stop)
    })

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Response stopped')
    })
  })

  it('surfaces the runtime error message in the transcript', async () => {
    const failingTransport: AgentTransport = {
      // eslint-disable-next-line require-yield -- this transport only ever fails.
      async *stream() {
        throw new AgentTransportError({
          code: 'rate-limited',
          message: 'Too many requests. Please wait and try again.',
          retryable: true,
        })
      },
    }
    const runtime = createTestRuntime(failingTransport, 'explicit-error')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'Question')

    expect(
      await screen.findByText('Too many requests. Please wait and try again.')
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Response failed')
    })
  })

  it('retries a failed response through the supplied runtime', async () => {
    let attempt = 0
    const flakyTransport: AgentTransport = {
      async *stream(request) {
        attempt += 1
        if (attempt === 1) {
          throw new Error('boom')
        }
        yield { runId: request.runId, type: 'response-start' }
        yield { delta: 'Recovered', runId: request.runId, type: 'text-delta' }
        yield { runId: request.runId, type: 'finish' }
      },
    }
    const runtime = createTestRuntime(flakyTransport, 'explicit-retry')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'Question')

    const retry = await screen.findByRole('button', { name: /try again/i })
    await act(async () => {
      fireEvent.click(retry)
    })

    expect(await screen.findByText('Recovered')).toBeInTheDocument()
    expect(runtime.getState().status).toBe('idle')
  })

  it('offers retry only on the most recent failed response', async () => {
    const failingTransport: AgentTransport = {
      // eslint-disable-next-line require-yield -- this transport only ever fails.
      async *stream() {
        throw new AgentTransportError({
          code: 'rate-limited',
          message: 'Too many requests. Please wait and try again.',
          retryable: true,
        })
      },
    }
    const runtime = createTestRuntime(failingTransport, 'explicit-stale-retry')

    render(<AgentChatCore runtime={runtime} />)
    await sendThroughComposer(0, 'First question')
    await sendThroughComposer(0, 'Second question')

    await waitFor(() => {
      expect(screen.getAllByText('Too many requests. Please wait and try again.')).toHaveLength(2)
    })

    // Phase 1 cannot replay an older turn, so the stale error row must not
    // render a control that would only throw `invalid-state`.
    expect(screen.getAllByRole('button', { name: /try again/i })).toHaveLength(1)
  })
})

describe('AgentSidePanel with explicit runtimes', () => {
  it('keeps the outer panel slot, material, border side, and header variable fallback', () => {
    const runtime = createTestRuntime(successfulTransport, 'panel-compatibility')
    const { container } = render(
      <AgentSidePanel
        className="host-panel"
        runtime={runtime}
        side="left"
        title="Ask AI"
        welcomeMessage={null}
      />
    )

    const panel = container.querySelector('[data-slot="agent-side-panel"]')
    expect(panel).toHaveClass('host-panel', 'bg-background', 'border-e')
    expect(panel?.querySelector('[data-slot="agent-chrome"]')).not.toBeNull()
    expect(panel?.querySelector('[data-slot="agent-chrome-header"]')).not.toBeNull()
  })

  it('clears only the panel whose runtime was cleared', async () => {
    const first = createTestRuntime(successfulTransport, 'panel-first')
    const second = createTestRuntime(successfulTransport, 'panel-second')

    render(
      <>
        <AgentSidePanel runtime={first} title="First" welcomeMessage={null} />
        <AgentSidePanel runtime={second} title="Second" welcomeMessage={null} />
      </>
    )

    await sendThroughComposer(0, 'First question')
    await sendThroughComposer(1, 'Second question')
    expect(await screen.findAllByText('Answer')).toHaveLength(2)

    const clear = screen.getAllByRole('button', { name: 'Clear chat history' })[0]
    if (!clear) {
      throw new Error('No clear control rendered')
    }
    await act(async () => {
      fireEvent.click(clear)
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Clear All' }))
    })

    expect(first.getState().messages).toHaveLength(0)
    expect(second.getState().messages).toHaveLength(2)
    // The cleared transcript unmounts through AnimatePresence, so give the
    // exit a tick before counting what is left on screen.
    await waitFor(() => {
      expect(screen.getAllByText('Answer')).toHaveLength(1)
    })
  })
  it('offers retry only when the error says it is retryable', async () => {
    // `unauthorized` is settled: re-running reproduces the same failure, so a
    // Try again control would only invite the user to fail twice. Live QA
    // against a keyless proxy showed exactly that — a 401 offered retry, and
    // the retry returned the same 401.
    function transportFailingWith(retryable: boolean): AgentTransport {
      return {
        // eslint-disable-next-line require-yield -- the run fails before any event
        async *stream() {
          throw new AgentTransportError({
            code: retryable ? 'network' : 'unauthorized',
            message: retryable ? 'Temporarily unavailable.' : 'No longer authorized.',
            retryable,
          })
        },
      }
    }

    const settled = render(
      <AgentChatCore runtime={createTestRuntime(transportFailingWith(false), 'settled')} />
    )
    await sendThroughComposer(0, 'Question')
    await waitFor(() => {
      expect(screen.getByText('No longer authorized.')).toBeInTheDocument()
    })
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()

    settled.unmount()

    render(<AgentChatCore runtime={createTestRuntime(transportFailingWith(true), 'transient')} />)
    await sendThroughComposer(0, 'Question')
    await waitFor(() => {
      expect(screen.getByText('Temporarily unavailable.')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

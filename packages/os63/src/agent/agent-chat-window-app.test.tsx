import {
  createAgentRuntime,
  createAgentStore,
  type AgentMessage,
  type AgentRuntime,
  type AgentRuntimeStatus,
} from '@atom63/agent'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AgentChatWindowApp } from './agent-chat-window-app'

vi.mock('@atom63/agent-chat/react', async () => {
  const actual = await vi.importActual<typeof import('@atom63/agent-chat/react')>(
    '@atom63/agent-chat/react'
  )
  return {
    ...actual,
    AgentChatCore: ({ scrollContainerRef }: { scrollContainerRef?: unknown }) => (
      <div data-testid="agent-core">
        scroll ref: {scrollContainerRef ? 'provided' : 'missing'}
        <form data-slot="chat-composer">
          <textarea aria-label="Message" />
        </form>
      </div>
    ),
  }
})

function createMessage(role: AgentMessage['role'], text: string): AgentMessage {
  return {
    createdAt: '2026-06-14T19:00:00.000Z',
    id: `${role}-message`,
    parts: [{ text, type: 'text' }],
    role,
    status: 'complete',
  }
}

function createSeededRuntime(messages: AgentMessage[]) {
  const store = createAgentStore({
    initialMessages: messages,
    threadId: 'agent-window-test',
  })
  return createAgentRuntime({
    getSystemPrompt: () => 'system',
    store,
    threadId: 'agent-window-test',
    transport: {
      async *stream(request) {
        yield { runId: request.runId, type: 'response-start' }
        yield { runId: request.runId, type: 'finish' }
      },
    },
  })
}

function setStatus(runtime: AgentRuntime, status: AgentRuntimeStatus) {
  act(() => {
    runtime.store.setState(state => ({ ...state, status }))
  })
}

describe('AgentChatWindowApp', () => {
  it('uses shared controller labels, status, and clear lifecycle', async () => {
    const runtime = createSeededRuntime([createMessage('user', 'Hello')])
    const user = userEvent.setup()

    render(
      <AgentChatWindowApp
        chromeLabels={{ clearConfirm: 'Erase All' }}
        runtime={runtime}
        windowId="agent-window"
      />
    )

    expect(screen.getByText('1 message')).toBeInTheDocument()
    expect(screen.getByTestId('agent-core')).toHaveTextContent('scroll ref: provided')

    await user.click(screen.getByRole('button', { name: 'Clear chat history' }))

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Erase All' })).toBeInTheDocument()
  })

  it('shows controller runtime status while preserving the user-message count', () => {
    const runtime = createSeededRuntime([createMessage('user', 'Hello')])
    render(<AgentChatWindowApp runtime={runtime} windowId="agent-window" />)

    expect(screen.getByText('1 message')).toBeInTheDocument()

    setStatus(runtime, 'submitted')
    expect(screen.getByText('1 message · Thinking')).toBeInTheDocument()

    setStatus(runtime, 'streaming')
    expect(screen.getByText('1 message · Responding')).toBeInTheDocument()

    setStatus(runtime, 'error')
    expect(screen.getByText('1 message · Unavailable')).toBeInTheDocument()
  })

  it('cancel restores focus to Clear chat history', async () => {
    const runtime = createSeededRuntime([createMessage('user', 'Hello')])
    const user = userEvent.setup()
    render(<AgentChatWindowApp runtime={runtime} windowId="agent-window" />)
    const clear = screen.getByRole('button', { name: 'Clear chat history' })

    await user.click(clear)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(clear).toHaveFocus()
    })
  })

  it('confirm clears and focuses the composer', async () => {
    const runtime = createSeededRuntime([createMessage('user', 'Hello')])
    const user = userEvent.setup()
    render(<AgentChatWindowApp runtime={runtime} windowId="agent-window" />)

    await user.click(screen.getByRole('button', { name: 'Clear chat history' }))
    await user.click(screen.getByRole('button', { name: 'Clear All' }))

    expect(runtime.getState().messages).toEqual([])
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus()
    })
  })

  it('hides the decorative toolbar icon from assistive tech', () => {
    const runtime = createSeededRuntime([createMessage('user', 'Hello')])
    render(<AgentChatWindowApp runtime={runtime} windowId="agent-window" />)

    // The label is already on the button, so the glyph is duplicate noise.
    expect(
      screen.getByRole('button', { name: 'Clear chat history' }).querySelector('svg')
    ).toHaveAttribute('aria-hidden', 'true')
  })

  it('hides the toolbar clear action for an empty thread', () => {
    const runtime = createSeededRuntime([])
    render(<AgentChatWindowApp runtime={runtime} windowId="agent-window" />)

    expect(screen.queryByRole('button', { name: 'Clear chat history' })).not.toBeInTheDocument()
    expect(screen.queryByText(/message$/)).not.toBeInTheDocument()
  })
})

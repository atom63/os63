import { render, screen, within } from '@testing-library/react'
import type React from 'react'
import type { Components } from 'react-markdown'
import { describe, expect, it, vi } from 'vitest'
import { ChatMessageComponent } from './chat-message'

vi.mock('./lazy-markdown', () => ({
  LazyMarkdownRenderer({ children, components }: { children: string; components: Components }) {
    const Paragraph = components.p as React.ComponentType<{ children: React.ReactNode }> | undefined
    const Heading = components.h2 as React.ComponentType<{ children: React.ReactNode }> | undefined
    const Pre = components.pre as React.ComponentType<{ children: React.ReactNode }> | undefined
    const Code = components.code as React.ComponentType<{ children: React.ReactNode }> | undefined

    return (
      <>
        {Paragraph && <Paragraph>{children}</Paragraph>}
        {Heading && <Heading>Section</Heading>}
        {Pre && <Pre>{Code ? <Code>code sample</Code> : 'code sample'}</Pre>}
      </>
    )
  },
}))

const timestamp = new Date('2026-06-14T12:00:00-07:00')

/** Bubbles wrap every block in the shared bubble shell; prose never does. */
function bubbleCount(container: HTMLElement) {
  return container.querySelectorAll('.rounded-2xl.border').length
}

describe('ChatMessageComponent assistant presentation', () => {
  it('renders the canonical runtime message shape directly', async () => {
    render(
      <ChatMessageComponent
        message={{
          createdAt: '2026-06-14T19:00:00.000Z',
          id: 'message-canonical',
          parts: [{ text: 'Canonical answer', type: 'text' }],
          role: 'assistant',
          status: 'complete',
        }}
      />
    )

    expect(await screen.findByText('Canonical answer')).toBeInTheDocument()
  })

  it('bubbles every assistant block by default', async () => {
    const { container } = render(
      <ChatMessageComponent
        message={{
          createdAt: timestamp.toISOString(),
          id: 'message-bubbles',
          parts: [{ text: 'Answer body', type: 'text' }],
          role: 'assistant',
          status: 'complete',
        }}
      />
    )

    expect(await screen.findByText('Answer body')).toBeInTheDocument()
    expect(bubbleCount(container)).toBeGreaterThan(0)
    const code = screen.getByText('code sample')
    // Code inside a block takes the block's chrome; only inline code draws a chip.
    expect(code).not.toHaveClass('bg-accent')
    expect(code.closest('[data-slot="scroll-area-viewport"]')).toBeInTheDocument()
  })

  it('renders assistant answers as flat prose when asked', async () => {
    const { container } = render(
      <ChatMessageComponent
        assistantPresentation="prose"
        message={{
          createdAt: timestamp.toISOString(),
          id: 'message-prose',
          parts: [{ text: 'Answer body', type: 'text' }],
          role: 'assistant',
          status: 'complete',
        }}
      />
    )

    expect(await screen.findByText('Answer body')).toBeInTheDocument()
    expect(bubbleCount(container)).toBe(0)
    // Headings collapse to a weighted paragraph rather than a real h2, so
    // chat answers don't pollute the host page's heading outline.
    expect(screen.getByText('Section').tagName).toBe('P')
    const code = screen.getByText('code sample')
    const codeBlock = code.parentElement
    expect(code.tagName).toBe('CODE')
    expect(code).not.toHaveClass('bg-accent')
    expect(codeBlock?.tagName).toBe('PRE')
    expect(codeBlock?.closest('[data-slot="scroll-area-viewport"]')).toBeInTheDocument()

    const response = screen.getByText('Answer body').parentElement
    expect(response).toHaveClass(
      'min-w-0',
      'max-w-full',
      '[overflow-wrap:anywhere]',
      '[&>*]:max-w-full'
    )
  })

  it('keeps user messages bubbled even in prose mode', () => {
    const { container } = render(
      <ChatMessageComponent
        assistantPresentation="prose"
        message={{
          createdAt: timestamp.toISOString(),
          id: 'message-user',
          parts: [{ text: 'My question', type: 'text' }],
          role: 'user',
          status: 'complete',
        }}
      />
    )

    // The user's turn is the design system ChatMessage, which always draws
    // the person's words in a bubble.
    const turn = container.querySelector('[data-slot="chat-message"]')
    expect(turn).toHaveAttribute('data-role', 'user')
    expect(turn).toHaveAttribute('data-appearance', 'bubble')
    expect(screen.getByText('My question')).toBeInTheDocument()
  })
})

describe('ChatMessageComponent keyboard affordances', () => {
  it('reveals the message action row on keyboard focus, not just hover', async () => {
    render(
      <ChatMessageComponent
        message={{
          createdAt: timestamp.toISOString(),
          id: 'message-copy-focus',
          parts: [{ text: 'Answer body', type: 'text' }],
          role: 'assistant',
          status: 'complete',
        }}
      />
    )

    const copy = await screen.findByRole('button', { name: 'Copy message' })
    const actionRow = copy.parentElement
    expect(actionRow?.className).toContain('group-focus-within:opacity-100')
    expect(copy.className).toContain('focus-visible:outline-2')
  })

  it('gives the retry control a visible focus ring', () => {
    render(
      <ChatMessageComponent
        message={{
          createdAt: timestamp.toISOString(),
          error: {
            code: 'network',
            message: 'It failed',
            retryable: true,
          },
          id: 'message-retry-focus',
          parts: [],
          role: 'assistant',
          status: 'error',
        }}
        onRetry={() => {}}
      />
    )

    // The error is the design system's Alert and its action is a system Button,
    // which brings the visible :focus-visible outline and the tone in both modes.
    const alert = screen.getByRole('alert')
    expect(alert).toHaveAttribute('data-variant', 'error')
    expect(within(alert).getByRole('button', { name: /try again/i })).toHaveClass('a63-Button')
  })
})

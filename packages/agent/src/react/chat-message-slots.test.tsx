import { act, render, screen } from '@testing-library/react'
import type React from 'react'
import type { Components } from 'react-markdown'
import { describe, expect, it, vi } from 'vitest'
import type { AgentMessage } from '@atom63/agent'
import {
  type AgentRenderableSlot,
  ChatMessageComponent,
  type ChatWidgetDefinition,
} from './chat-message'

vi.mock('./lazy-markdown', () => ({
  LazyMarkdownRenderer({ children, components }: { children: string; components: Components }) {
    const Paragraph = components.p as React.ComponentType<{ children: React.ReactNode }> | undefined

    return Paragraph ? <Paragraph>{children}</Paragraph> : <p>{children}</p>
  },
}))

const timestamp = new Date('2026-06-14T12:00:00-07:00')

function createMessage(content: string, id: string): AgentMessage {
  return {
    createdAt: timestamp.toISOString(),
    id,
    parts: [{ text: content, type: 'text' }],
    role: 'assistant',
    status: 'complete',
  }
}

describe('ChatMessageComponent slots', () => {
  it('parses [WIDGET:id] tags into host-rendered widget slots', async () => {
    const slots: AgentRenderableSlot[] = []

    render(
      <ChatMessageComponent
        message={createMessage('Here is the weather.\n\n[WIDGET:weather]', 'message-widget')}
        renderSlot={slot => {
          slots.push(slot)
          return <div data-testid="slot-widget">{slot.kind === 'widget' && slot.widgetId}</div>
        }}
      />
    )

    expect(await screen.findByText('Here is the weather.')).toBeInTheDocument()
    expect(screen.getByTestId('slot-widget')).toHaveTextContent('weather')
    // A wide widget scrolls sideways inside the message, in a ScrollArea (#38).
    const viewport = screen.getByTestId('slot-widget').closest('[data-slot="scroll-area-viewport"]')
    expect(viewport?.closest('[data-slot="agent-host-slot-frame"]')).toHaveClass('max-w-full')
    expect(slots).toEqual([
      {
        id: 'widget-weather-0',
        kind: 'widget',
        widgetId: 'weather',
      },
    ])
  })

  it('parses [WIDGET:id variant=...] tags with variant into widget slots', async () => {
    const slots: AgentRenderableSlot[] = []

    render(
      <ChatMessageComponent
        message={createMessage(
          'Here is the windows guide.\n\n[WIDGET:docs/windows variant="gallery"]',
          'message-widget-variant'
        )}
        renderSlot={slot => {
          slots.push(slot)
          return (
            <div data-testid="slot-widget-variant">{slot.kind === 'widget' && slot.widgetId}</div>
          )
        }}
      />
    )

    expect(await screen.findByText('Here is the windows guide.')).toBeInTheDocument()
    expect(screen.getByTestId('slot-widget-variant')).toHaveTextContent('docs/windows')
    expect(slots).toEqual([
      {
        id: 'widget-docs/windows-0',
        kind: 'widget',
        variant: 'gallery',
        widgetId: 'docs/windows',
      },
    ])
  })

  it('falls back to widgetRegistry when no renderSlot is provided', async () => {
    await act(async () => {
      render(
        <ChatMessageComponent
          message={createMessage('[WIDGET:profile]', 'message-registry-widget')}
          widgetRegistry={[
            {
              component: async () => () => <div>Profile widget fallback</div>,
              id: 'profile',
            },
          ]}
        />
      )
    })

    expect(await screen.findByText('Profile widget fallback')).toBeInTheDocument()
  })

  it('renders a registry widget at its declared defaultSize', async () => {
    // The registry entries spread the widget catalog, which carries defaultSize
    // — but the loader used to pass only `variant`, so every adapter received
    // size=undefined and fell through to the unsized card branch. The chat is a
    // sized host like any other; it must say which size it is asking for.
    await act(async () => {
      render(
        <ChatMessageComponent
          message={createMessage('[WIDGET:sized-widget]', 'message-default-size')}
          widgetRegistry={[
            {
              component: async () => (props: { size?: string }) => <div>size:{props.size}</div>,
              defaultSize: 'large',
              id: 'sized-widget',
            },
          ]}
        />
      )
    })

    expect(await screen.findByText('size:large')).toBeInTheDocument()
  })

  it('gives registry widgets their declared footprint so fill-sized cards have geometry', async () => {
    await act(async () => {
      render(
        <ChatMessageComponent
          message={createMessage('[WIDGET:fill-sized-widget]', 'message-widget-viewport')}
          widgetRegistry={[
            {
              component: async () => () => (
                <div data-testid="fill-sized-widget">Widget content</div>
              ),
              defaultSize: 'medium',
              id: 'fill-sized-widget',
            },
          ]}
        />
      )
    })

    const widget = await screen.findByTestId('fill-sized-widget')
    const frame = widget.closest('[data-slot="agent-widget-frame"]')

    expect(frame).toHaveAttribute('data-widget-size', 'medium')
    expect(frame).toHaveStyle({
      aspectRatio: '384 / 188',
      maxWidth: '384px',
      width: '100%',
    })
  })

  it('keeps two registries that share a widget id on their own components', async () => {
    // Registries are per host, so the same id can mean different components.
    // A cache keyed by id served whichever component resolved first.
    const first: ChatWidgetDefinition[] = [
      {
        component: async () => () => <div>First host profile</div>,
        id: 'profile',
      },
    ]
    const second: ChatWidgetDefinition[] = [
      {
        component: async () => () => <div>Second host profile</div>,
        id: 'profile',
      },
    ]

    await act(async () => {
      render(
        <>
          <ChatMessageComponent
            message={createMessage('[WIDGET:profile]', 'message-registry-first')}
            widgetRegistry={first}
          />
          <ChatMessageComponent
            message={createMessage('[WIDGET:profile]', 'message-registry-second')}
            widgetRegistry={second}
          />
        </>
      )
    })

    expect(await screen.findByText('First host profile')).toBeInTheDocument()
    expect(await screen.findByText('Second host profile')).toBeInTheDocument()
  })

  it('falls back to a medium size when the registry entry declares none', async () => {
    await act(async () => {
      render(
        <ChatMessageComponent
          message={createMessage('[WIDGET:sizeless]', 'message-no-default-size')}
          widgetRegistry={[
            {
              component: async () => (props: { size?: string }) => <div>size:{props.size}</div>,
              id: 'sizeless',
            },
          ]}
        />
      )
    })

    expect(await screen.findByText('size:medium')).toBeInTheDocument()
  })

  it('renders nothing for a widget id that is not in the registry', async () => {
    // The LLM can emit an id that isn't registered for this host (e.g. an
    // os63-only widget in the atom63.io chat). It must silently no-op, not
    // leak "Widget not found" debug text to end users.
    await act(async () => {
      render(
        <ChatMessageComponent
          message={createMessage('Here.\n\n[WIDGET:film-showcase]', 'message-unknown-widget')}
          widgetRegistry={[
            {
              component: async () => () => <div>Profile widget fallback</div>,
              id: 'profile',
            },
          ]}
        />
      )
    })

    expect(await screen.findByText(/Here\./)).toBeInTheDocument()
    expect(screen.queryByText(/Widget not found/i)).not.toBeInTheDocument()
  })

  it('no longer parses the retired [CONTENT:] grammar', async () => {
    render(
      <ChatMessageComponent
        message={createMessage('Here.\n\n[CONTENT:docs/windows]', 'message-retired-content')}
        renderSlot={slot => {
          return <div data-testid="slot-retired">{slot.kind === 'widget' && slot.widgetId}</div>
        }}
      />
    )

    expect(await screen.findByText(/Here\./)).toBeInTheDocument()
    expect(screen.queryByTestId('slot-retired')).not.toBeInTheDocument()
  })
  it('does not animate a typing indicator for a finished widget-only reply', () => {
    // The transcript keyed its "still typing" branch on empty text as well as
    // on streaming, so a completed answer that is nothing but a widget tag
    // pulsed typing dots forever next to the rendered widget.
    const { container } = render(
      <ChatMessageComponent
        message={createMessage('[WIDGET:weather]', 'message-widget-only')}
        renderSlot={slot => <div data-testid="slot-widget">{slot.widgetId}</div>}
      />
    )

    expect(screen.getByTestId('slot-widget')).toHaveTextContent('weather')
    expect(container.querySelector('[data-slot="chat-typing-indicator"]')).toBeNull()
  })

  it('animates a typing indicator only while the answer is still streaming', () => {
    const streaming: AgentMessage = {
      ...createMessage('', 'message-streaming'),
      status: 'streaming',
    }

    const { container } = render(<ChatMessageComponent message={streaming} />)

    expect(container.querySelector('[data-slot="chat-typing-indicator"]')).not.toBeNull()
  })
  it('evicts a widget definition from the load cache when its import fails', async () => {
    // The rejected promise used to stay in the module-scope cache, keyed by
    // this definition object, so a single failed chunk load was replayed on
    // every future render for the life of the page.
    //
    // Only the eviction is asserted here. The rendered outcome cannot be:
    // registry-driven widget loading does not resolve under Testing Library at
    // all — `use()` on a promise created during render never pings React in
    // this environment — which is true of the success path too, so there is no
    // way to observe the boundary from this component in a test.
    let attempts = 0
    const definition: ChatWidgetDefinition = {
      component: () => {
        attempts += 1
        return attempts === 1
          ? Promise.reject(new Error('Failed to fetch dynamically imported module'))
          : Promise.resolve(function Weather() {
              return <div data-testid="widget-loaded">loaded</div>
            })
      },
      id: 'weather',
    }

    const message = createMessage('Here.\n\n[WIDGET:weather]', 'message-widget-fail')
    const first = render(<ChatMessageComponent message={message} widgetRegistry={[definition]} />)

    // The rest of the transcript renders regardless of the widget's fate.
    expect(await screen.findByText(/Here\./)).toBeInTheDocument()
    await vi.waitFor(() => {
      expect(attempts).toBe(1)
    })

    first.unmount()

    render(<ChatMessageComponent message={message} widgetRegistry={[definition]} />)
    await vi.waitFor(() => {
      expect(attempts).toBe(2)
    })
  })
})

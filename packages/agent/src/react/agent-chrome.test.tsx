import { Button } from '@atom63/ui-react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  createAgentRuntime,
  createAgentStore,
  type AgentMessage,
  type AgentRuntime,
  type AgentRuntimeStatus,
  type AgentTransport,
} from '@atom63/agent'
import {
  AgentChrome,
  AgentChromeActions,
  AgentChromeBody,
  AgentChromeClear,
  AgentChromeClose,
  AgentChromeHeader,
  AgentChromeIdentity,
  AgentClearOverlay,
  type AgentClearOverlayProps,
} from './agent-chrome'

type _AgentClearOverlayProps = AgentClearOverlayProps
// @ts-expect-error AgentClearOverlay owns the popup render contract.
type _OwnedRender = _AgentClearOverlayProps['render']
// @ts-expect-error AgentClearOverlay owns its children.
type _OwnedChildren = _AgentClearOverlayProps['children']
// @ts-expect-error AgentClearOverlay owns the initial focus target.
type _OwnedInitialFocus = _AgentClearOverlayProps['initialFocus']
// @ts-expect-error AgentClearOverlay owns the final focus target.
type _OwnedFinalFocus = _AgentClearOverlayProps['finalFocus']
// @ts-expect-error AgentClearOverlay owns Escape handling.
type _OwnedOnKeyDown = _AgentClearOverlayProps['onKeyDown']

const transport: AgentTransport = {
  async *stream(request) {
    yield { runId: request.runId, type: 'response-start' }
    yield { runId: request.runId, type: 'finish' }
  },
}

function createMessage(role: AgentMessage['role'], text: string): AgentMessage {
  return {
    createdAt: '2026-09-01T00:00:00.000Z',
    id: `${role}-${text}`,
    parts: [{ text, type: 'text' }],
    role,
    status: 'complete',
  }
}

function createSeededRuntime(): AgentRuntime {
  return createAgentRuntime({
    getSystemPrompt: () => 'system',
    store: createAgentStore({
      initialMessages: [createMessage('user', 'Question')],
      threadId: 'thread-chrome',
    }),
    transport,
  })
}

function setStatus(runtime: AgentRuntime, status: AgentRuntimeStatus) {
  act(() => {
    runtime.store.setState(state => ({ ...state, status }))
  })
}

function ChromeExample({
  onClose = vi.fn(),
  runtime = createSeededRuntime(),
}: {
  onClose?: () => void
  runtime?: AgentRuntime
}) {
  return (
    <AgentChrome runtime={runtime}>
      <AgentChromeHeader>
        <AgentChromeIdentity context="Design system" showRuntimeStatus title="Ask AI" />
        <AgentChromeActions>
          <AgentChromeClear showLabel />
          <AgentChromeClose onClose={onClose} />
        </AgentChromeActions>
      </AgentChromeHeader>
      <AgentChromeBody>
        <form data-slot="chat-composer">
          <textarea aria-label="Message" />
        </form>
      </AgentChromeBody>
      <AgentClearOverlay />
    </AgentChrome>
  )
}

describe('AgentChrome primitives', () => {
  it('renders the neutral anatomy without host material or width', () => {
    const { container } = render(<ChromeExample />)
    const root = container.querySelector('[data-slot="agent-chrome"]')

    expect(root).toHaveClass('relative', 'isolate', 'min-h-0')
    expect(root).not.toHaveClass('bg-background', 'rounded-lg', 'w-96')
    expect(container.querySelector('[data-slot="agent-chrome-header"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="agent-chrome-identity"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="agent-chrome-actions"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="agent-chrome-body"]')).not.toBeNull()
  })

  it('mirrors action slots through the Button trigger-slot contract', () => {
    render(<ChromeExample />)

    // `Button` keeps `data-slot="button"` on its root and mirrors a supplied
    // slot name to `data-trigger-slot`, the same way AlertDialog's own
    // action/cancel buttons are identified.
    expect(screen.getByRole('button', { name: 'Clear chat history' })).toHaveAttribute(
      'data-trigger-slot',
      'agent-chrome-clear'
    )
    expect(screen.getByRole('button', { name: 'Close chat' })).toHaveAttribute(
      'data-trigger-slot',
      'agent-chrome-close'
    )
  })

  it('forwards host props and keeps the chrome slot', () => {
    const { container } = render(
      <AgentChrome className="host-class" data-testid="chrome" runtime={createSeededRuntime()}>
        <AgentChromeBody />
      </AgentChrome>
    )
    const root = container.querySelector('[data-slot="agent-chrome"]')

    expect(root).toHaveClass('host-class')
    expect(root).toHaveAttribute('data-testid', 'chrome')
  })

  it('opens an alertdialog and focuses Cancel', async () => {
    render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })
  })

  it('labels and describes the alertdialog from controller labels', () => {
    render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    const dialog = screen.getByRole('alertdialog')

    expect(dialog).toHaveAccessibleName('Clear chat history?')
    expect(dialog).toHaveAccessibleDescription(
      'This conversation will be permanently cleared. This action cannot be undone.'
    )
  })

  it('wraps the DS alert-dialog parts in the popup class their recipe is scoped to', () => {
    render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    // The DS recipe styles the header, title, description and footer only as
    // descendants of `.a63-AlertDialog-popup`; without it the confirmation
    // renders with no padding and unstyled type.
    const dialog = screen.getByRole('alertdialog')
    expect(dialog).toHaveClass('a63-AlertDialog-popup')
    expect(dialog.querySelector('.a63-AlertDialog-header')).not.toBeNull()
    expect(dialog.querySelector('.a63-AlertDialog-footer')).not.toBeNull()
  })

  it('does not claim page-level modality it does not enforce', () => {
    render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    // The confirmation is focus-contained and host-local: it covers the chrome
    // root, leaves page scroll alone, and leaves pointer interaction outside
    // the host surface available. `aria-modal` would promise the opposite.
    expect(screen.getByRole('alertdialog')).not.toHaveAttribute('aria-modal')
  })

  it('renders the overlay inside the chrome root rather than the page', () => {
    const { container } = render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    const root = container.querySelector('[data-slot="agent-chrome"]')

    expect(root?.contains(screen.getByRole('alertdialog'))).toBe(true)
    expect(root?.querySelector('[data-slot="alert-dialog-backdrop"]')).toHaveAttribute(
      'data-contained'
    )
  })

  it('does not lock document scroll while trapping focus inside the confirmation', async () => {
    render(<ChromeExample />)
    const htmlStyleBefore = document.documentElement.getAttribute('style')
    const bodyStyleBefore = document.body.getAttribute('style')

    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    const dialog = screen.getByRole('alertdialog')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })

    // Base UI defers its scroll lock by a macrotask (`setTimeout(0)`), so a
    // synchronous check after opening cannot observe the regression this
    // guards: a page-level `AlertDialog` is modal and locks page scroll even
    // though this overlay never leaves the chrome root. The contained
    // `AlertDialog` traps focus (asserted below) without ever touching
    // `documentElement`/`body` scroll styles.
    await new Promise(resolve => setTimeout(resolve, 50))

    expect(document.documentElement.getAttribute('style')).toBe(htmlStyleBefore)
    expect(document.body.getAttribute('style')).toBe(bodyStyleBefore)
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('suppresses the confirmation transition under reduced motion', () => {
    const { container } = render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    const backdrop = container.querySelector('[data-slot="alert-dialog-backdrop"]')

    // The backdrop's and popup's transitions, and their reduced-motion opt-out,
    // come from the DS AlertDialog recipe classes.
    expect(backdrop).toHaveClass('a63-AlertDialog-backdrop')
    expect(screen.getByRole('alertdialog')).toHaveClass('a63-AlertDialog-popup')
  })

  it('hides the surrounding chrome from assistive tech while confirming', () => {
    render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    // Role queries skip aria-hidden subtrees, so the composer disappearing from
    // the accessibility tree is the observable form of modal containment.
    expect(screen.queryByRole('textbox', { name: 'Message' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear All' })).toBeInTheDocument()
  })

  it('Escape cancels and returns focus to Clear', async () => {
    render(<ChromeExample />)
    const clear = screen.getByRole('button', { name: 'Clear chat history' })
    fireEvent.click(clear)
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })

    // Base UI unmounts the popup once its exit transition settles, so closing is
    // observed as behavior rather than as a synchronous DOM removal.
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    await waitFor(() => {
      expect(clear).toHaveFocus()
    })
  })

  it('cancel closes without clearing and returns focus to Clear', async () => {
    const runtime = createSeededRuntime()
    render(<ChromeExample runtime={runtime} />)
    const clear = screen.getByRole('button', { name: 'Clear chat history' })
    fireEvent.click(clear)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(runtime.getState().messages).toHaveLength(1)
    await waitFor(() => {
      expect(clear).toHaveFocus()
    })
  })

  it('falls back to the chrome root when Clear is unavailable as the final focus target', async () => {
    const runtime = createSeededRuntime()
    const { container } = render(
      <AgentChrome runtime={runtime}>
        <AgentChromeHeader>
          <AgentChromeActions>
            <AgentChromeClear showLabel />
          </AgentChromeActions>
        </AgentChromeHeader>
        <AgentClearOverlay />
      </AgentChrome>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    const root = container.querySelector<HTMLElement>('[data-slot="agent-chrome"]')
    setStatus(runtime, 'streaming')

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Clear chat history' })).toBeDisabled()
    await waitFor(() => {
      expect(root).toHaveFocus()
    })
  })

  it('controller auto-closes while a run keeps Clear mounted-disabled', async () => {
    const runtime = createSeededRuntime()
    render(<ChromeExample runtime={runtime} />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    setStatus(runtime, 'streaming')

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: 'Clear chat history' })).toBeDisabled()
  })

  it('confirm clears and focuses the composer after Clear unmounts', async () => {
    const runtime = createSeededRuntime()
    const { container } = render(<ChromeExample runtime={runtime} />)
    const root = container.querySelector<HTMLElement>('[data-slot="agent-chrome"]')
    const rootFocus = vi.spyOn(root as HTMLElement, 'focus')
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }))

    expect(runtime.getState().messages).toEqual([])
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus()
    })
    expect(screen.queryByRole('button', { name: 'Clear chat history' })).not.toBeInTheDocument()
    // Clear unmounting also makes the root fallback effect's condition true, so
    // it has to stand down on the confirmed path or it steals focus for a frame
    // before Base UI's `finalFocus` reaches the composer.
    expect(rootFocus).not.toHaveBeenCalled()

    rootFocus.mockRestore()
  })

  it('portals the confirmation without introducing a layout box', () => {
    const { container } = render(<ChromeExample />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear chat history' }))

    // The DS draws a contained alert dialog's portal with `display: contents`.
    expect(container.querySelector('[data-slot="alert-dialog-portal"]')).toHaveAttribute(
      'data-contained'
    )
  })

  it('close delegates without mutating or disposing the runtime', () => {
    const runtime = createSeededRuntime()
    const onClose = vi.fn()
    render(<ChromeExample onClose={onClose} runtime={runtime} />)
    fireEvent.click(screen.getByRole('button', { name: 'Close chat' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(runtime.getState().messages).toHaveLength(1)
    expect(runtime.getState().status).toBe('idle')
  })

  it('substitutes runtime status for the idle context', () => {
    const runtime = createSeededRuntime()
    render(<ChromeExample runtime={runtime} />)

    expect(screen.getByText('Design system')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()

    setStatus(runtime, 'submitted')
    expect(screen.getByText('Thinking')).toBeInTheDocument()
    expect(screen.queryByText('Design system')).not.toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()

    setStatus(runtime, 'streaming')
    expect(screen.getByText('Responding')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()

    setStatus(runtime, 'error')
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()

    setStatus(runtime, 'idle')
    expect(screen.getByText('Design system')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('keeps the supplied context when runtime status is not requested', () => {
    const runtime = createSeededRuntime()
    render(
      <AgentChrome runtime={runtime}>
        <AgentChromeHeader>
          <AgentChromeIdentity context="Design system" title="Ask AI" />
        </AgentChromeHeader>
      </AgentChrome>
    )

    setStatus(runtime, 'streaming')

    expect(screen.getByText('Design system')).toBeInTheDocument()
    expect(screen.queryByText('Responding')).not.toBeInTheDocument()
  })

  it('renders the requested heading level', () => {
    render(
      <AgentChrome runtime={createSeededRuntime()}>
        <AgentChromeHeader>
          <AgentChromeIdentity headingLevel={3} title="Ask AI" />
        </AgentChromeHeader>
      </AgentChrome>
    )

    expect(screen.getByRole('heading', { level: 3, name: 'Ask AI' })).toBeInTheDocument()
  })

  it('keeps Clear mounted but disabled during an active run', () => {
    const runtime = createSeededRuntime()
    render(<ChromeExample runtime={runtime} />)

    setStatus(runtime, 'streaming')
    const clear = screen.getByRole('button', { name: 'Clear chat history' })

    expect(clear).toBeDisabled()

    fireEvent.click(clear)

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('hides Clear until the thread has a message', () => {
    const runtime = createAgentRuntime({
      getSystemPrompt: () => 'system',
      threadId: 'thread-empty',
      transport,
    })
    render(<ChromeExample runtime={runtime} />)

    expect(screen.queryByRole('button', { name: 'Clear chat history' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close chat' })).toBeInTheDocument()
  })

  it('takes its touch target from the DS Button hit area, not a larger visual size', () => {
    render(<ChromeExample />)

    // The design system's Button draws a centred ::before at
    // --a63-control-min-target (44px under a coarse pointer), so the visible
    // icon button stays on the control ramp and lines up with its siblings.
    // Enlarging the box itself would break that row alignment.
    for (const name of ['Clear chat history', 'Close chat']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveClass('a63-Button')
      // `tile` is the one Button size without the hit-area pseudo-element.
      expect(button).not.toHaveAttribute('data-size', 'tile')
      expect(button).toHaveAttribute('data-variant', 'ghost')
      expect(button).toHaveAttribute('data-tone', 'muted')
      expect(button.className).not.toMatch(/min-[hw]-11/)
    }
  })

  it('leaves direct action children at their own DS sizes', () => {
    const { container } = render(
      <AgentChrome runtime={createSeededRuntime()}>
        <AgentChromeActions>
          <Button>Host action</Button>
        </AgentChromeActions>
      </AgentChrome>
    )

    const actions = container.querySelector('[data-slot="agent-chrome-actions"]')
    expect(actions?.className).not.toMatch(/min-[hw]-11|\[&>/)
  })

  it('keeps the merged root ref stable across controller rerenders', () => {
    const runtime = createSeededRuntime()
    const ref = vi.fn()
    const { container } = render(
      <AgentChrome ref={ref} runtime={runtime}>
        <AgentChromeBody />
      </AgentChrome>
    )

    expect(ref).toHaveBeenCalledOnce()
    expect(ref).toHaveBeenLastCalledWith(container.querySelector('[data-slot="agent-chrome"]'))

    setStatus(runtime, 'streaming')

    expect(ref).toHaveBeenCalledOnce()
  })
})

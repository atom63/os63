import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { WindowDialog } from './window-dialog'

const motionState = vi.hoisted(() => ({ reduce: false }))

vi.mock('motion/react', async importActual => {
  const actual = await importActual<typeof import('motion/react')>()
  return { ...actual, useReducedMotion: () => motionState.reduce }
})

beforeEach(() => {
  motionState.reduce = false
})

interface DialogHarnessProps {
  onConfirm?: () => void
  onOpenChangeSpy?: (open: boolean) => void
}

function DialogHarness({ onConfirm, onOpenChangeSpy }: DialogHarnessProps = {}) {
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChangeSpy?.(nextOpen)
    setOpen(nextOpen)
  }

  return (
    // Mirrors an OS window surface: the dialog is scoped to this box, not the page.
    <div className="relative" data-testid="window-surface">
      <button onClick={() => setOpen(true)} type="button">
        Open
      </button>
      <input aria-label="Composer" ref={inputRef} />
      <WindowDialog
        confirmFocus={() => inputRef.current}
        description="This cannot be undone."
        onConfirm={onConfirm}
        onOpenChange={handleOpenChange}
        open={open}
        title="Clear history?"
        variant="destructive"
      />
    </div>
  )
}

describe('WindowDialog', () => {
  it('opens a labelled alertdialog and focuses Cancel', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))

    const dialog = screen.getByRole('alertdialog', { name: 'Clear history?' })
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.')
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })
  })

  it('does not claim page-level modality it does not enforce', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))

    // The dialog is focus-contained inside one window on a desktop that stays
    // interactive: no page scroll lock, and pointer interaction outside the
    // window surface is allowed. `aria-modal` would promise the opposite.
    expect(screen.getByRole('alertdialog')).not.toHaveAttribute('aria-modal')
  })

  it('Escape cancels once and returns focus to the trigger', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChangeSpy = vi.fn()
    render(<DialogHarness onConfirm={onConfirm} onOpenChangeSpy={onOpenChangeSpy} />)
    const trigger = screen.getByRole('button', { name: 'Open' })
    await user.click(trigger)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })

    onOpenChangeSpy.mockClear()
    await user.keyboard('{Escape}')

    // Base UI keeps the popup for its exit, at least one frame.
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(onOpenChangeSpy).toHaveBeenCalledTimes(1)
    expect(onOpenChangeSpy).toHaveBeenCalledWith(false)
    expect(onConfirm).toHaveBeenCalledTimes(0)
    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
  })

  it('confirm focuses the supplied fallback', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    await user.click(await screen.findByRole('button', { name: 'Confirm' }))

    // Base UI keeps the popup for its exit, at least one frame.
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Composer' })).toHaveFocus()
    })
  })

  it('resets confirm focus mode across repeated programmatic opens before Escape restoration', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<DialogHarness onConfirm={onConfirm} />)
    const trigger = screen.getByRole('button', { name: 'Open' })

    await user.click(trigger)
    await user.click(await screen.findByRole('button', { name: 'Confirm' }))
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Composer' })).toHaveFocus()
    })

    await user.click(trigger)
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })
    await user.keyboard('{Escape}')

    // Base UI keeps the popup for its exit, at least one frame.
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await waitFor(() => {
      expect(trigger).toHaveFocus()
    })
  })

  it('keeps Tab and Shift+Tab inside the dialog while open', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))

    const dialog = screen.getByRole('alertdialog')
    await waitFor(() => {
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    })

    for (const _step of [0, 1, 2]) {
      await user.tab()
      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true)
      })
    }

    for (const _step of [0, 1, 2]) {
      await user.tab({ shift: true })
      await waitFor(() => {
        expect(dialog.contains(document.activeElement)).toBe(true)
      })
    }
  })

  it('drops scale movement under reduced motion but keeps the opacity transition', () => {
    motionState.reduce = true
    const { container } = render(<DialogHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    const dialog = screen.getByRole('alertdialog')
    const backdrop = container.querySelector('[data-slot="window-dialog-backdrop"]')

    expect(dialog.className).not.toMatch(/scale/)
    expect(dialog).toHaveClass(
      'data-[ending-style]:opacity-0',
      'data-[starting-style]:opacity-0',
      // CSS backstop for the pre-hydration frame, where the hook reads false.
      'motion-reduce:transition-opacity'
    )
    expect(backdrop).toHaveClass(
      'transition-opacity',
      'data-[ending-style]:opacity-0',
      'data-[starting-style]:opacity-0'
    )
  })

  it('animates scale when motion is allowed', () => {
    render(<DialogHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    expect(screen.getByRole('alertdialog')).toHaveClass(
      'data-[ending-style]:scale-95',
      'data-[starting-style]:scale-95'
    )
  })

  it('stays inside the window surface without locking document scroll', async () => {
    const htmlStyleBefore = document.documentElement.getAttribute('style')
    const bodyStyleBefore = document.body.getAttribute('style')
    render(<DialogHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))

    const dialog = screen.getByRole('alertdialog')
    expect(screen.getByTestId('window-surface')).toContainElement(dialog)

    // Base UI defers its scroll lock by a macrotask, so a synchronous check
    // cannot observe the `modal={true}` regression this guards against.
    await new Promise(resolve => setTimeout(resolve, 50))

    expect(document.documentElement.getAttribute('style')).toBe(htmlStyleBefore)
    expect(document.body.getAttribute('style')).toBe(bodyStyleBefore)
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('stays inside the window surface when mounted already open', () => {
    render(
      <div className="relative" data-testid="window-surface">
        <WindowDialog onOpenChange={() => {}} open title="Already open" />
      </div>
    )

    expect(screen.getByTestId('window-surface')).toContainElement(
      screen.getByRole('alertdialog', { name: 'Already open' })
    )
  })

  it('cancels from a backdrop click', async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))

    const backdrop = document.querySelector('[data-slot="window-dialog-backdrop"]')
    expect(backdrop).not.toBeNull()
    fireEvent.click(backdrop as Element)

    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    })
  })
})

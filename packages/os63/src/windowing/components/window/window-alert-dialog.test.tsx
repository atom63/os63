import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
  Button,
} from '@atom63/ui-react'
import { Window } from '@atom63/ui-react/desktop'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useWindowKeydown } from './hooks/use-window-keydown'
import { WindowAlertDialog } from './window-alert-dialog'
import { useWindowChromeSlots, WindowChromeProvider } from './window-chrome'

function App({ onKey }: { onKey: (key: string) => void }) {
  const [isOpen, setIsOpen] = useState(false)
  useWindowKeydown(event => onKey(event.key))
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Empty</Button>
      <WindowAlertDialog onOpenChange={setIsOpen} open={isOpen}>
        <AlertDialogContent>
          <AlertDialogTitle>Empty the bin?</AlertDialogTitle>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </WindowAlertDialog>
    </>
  )
}

function Frame({ isPhone = false, onKey }: { isPhone?: boolean; onKey: (key: string) => void }) {
  const { setSurface, slots } = useWindowChromeSlots('w1', isPhone)
  return (
    <Window active data-testid="window" ref={setSurface}>
      <WindowChromeProvider value={slots}>
        <App onKey={onKey} />
      </WindowChromeProvider>
    </Window>
  )
}

describe('WindowAlertDialog', () => {
  it('stays in the window that asked, whose keys are off until it is answered', async () => {
    const onKey = vi.fn()
    render(<Frame onKey={onKey} />)
    fireEvent.keyDown(window, { key: 'a' })
    expect(onKey).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Empty' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(screen.getByTestId('window')).toContainElement(dialog)
    fireEvent.keyDown(window, { key: 'b' })
    expect(onKey).toHaveBeenCalledTimes(1)

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' })))
    fireEvent.keyDown(window, { key: 'c' })
    expect(onKey).toHaveBeenLastCalledWith('c')
  })

  it('is a dialog of the page on a phone', async () => {
    render(<Frame isPhone onKey={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Empty' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByTestId('window')).not.toContainElement(dialog)
  })
})

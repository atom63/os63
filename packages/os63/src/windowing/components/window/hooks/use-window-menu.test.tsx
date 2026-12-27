import { UIProvider } from '@atom63/ui-react'
import { fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FocusedWindowShortcuts } from '../focused-window-shortcuts'
import { useWindowManager } from '../stores/window-manager'
import { useWindowKeyboard } from './use-window-keyboard'
import { useWindowMenu } from './use-window-menu'

const toFolder = vi.fn()

/** An app two folders deep whose Back goes up one, as Finder's does. */
function Browser({ windowId }: { windowId: string }) {
  const [depth, setDepth] = useState(2)
  useWindowMenu(windowId, [
    {
      id: 'go',
      label: 'Go',
      items: [
        {
          id: 'up',
          label: 'Enclosing Folder',
          keys: 'Mod+ArrowUp',
          disabled: depth === 0,
          run: () => {
            setDepth(depth - 1)
            toFolder(depth - 1)
          },
        },
      ],
    },
  ])
  return null
}

function Shell({ windowId }: { windowId: string }) {
  useWindowKeyboard()
  return (
    <UIProvider os="windows">
      <FocusedWindowShortcuts />
      <Browser windowId={windowId} />
    </UIProvider>
  )
}

function open(id: string): string {
  const manager = useWindowManager.getState()
  manager.registerApp({ component: () => null, description: id, icon: 'appWindow', id, name: id })
  const window = manager.launchApp(id)
  if (!window) throw new Error(`${id} did not launch`)
  return window.id
}

const pressUp = () => fireEvent.keyDown(document.body, { ctrlKey: true, key: 'ArrowUp' })

describe('useWindowMenu', () => {
  beforeEach(() => {
    toFolder.mockClear()
    useWindowManager.setState({
      apps: new Map(),
      focusedWindowId: null,
      hasRestoredWindowSession: true,
      isOverviewOpen: false,
      windows: new Map(),
    })
  })

  it('answers with the latest state of the app, and stops when the command is off', () => {
    const id = open('finder')
    render(<Shell windowId={id} />)
    pressUp()
    pressUp()
    pressUp()
    expect(toFolder.mock.calls).toEqual([[1], [0]])
  })

  it("takes a key the app has before the desktop's own use of it", () => {
    const id = open('finder')
    render(<Shell windowId={id} />)
    pressUp()
    expect(toFolder).toHaveBeenCalledOnce()
    expect(useWindowManager.getState().getWindow(id)?.state).toBe('normal')
  })

  it('answers for the window in front only', () => {
    const id = open('finder')
    const front = open('notes')
    render(<Shell windowId={id} />)
    pressUp()
    expect(toFolder).not.toHaveBeenCalled()
    expect(useWindowManager.getState().getWindow(front)?.state).toBe('maximized')
  })
})

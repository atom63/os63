import { Button } from '@atom63/ui-react'
import { Window } from '@atom63/ui-react/desktop'
import { fireEvent, render, screen } from '@testing-library/react'
import { createContext, useContext, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { useWindowChromeSlots, WindowChrome, WindowChromeProvider } from './window-chrome'
import { WindowSideColumn } from './window-side-column'
import { WindowTitleBar } from './window-title-bar'

const Place = createContext('nowhere')

function App({ hasSidebar = true, isOpen }: { hasSidebar?: boolean; isOpen?: boolean }) {
  const [count, setCount] = useState(0)
  return (
    <Place.Provider value="Documents">
      <WindowChrome
        isSidebarOpen={isOpen}
        leading={<Button>Back</Button>}
        sidebar={hasSidebar && <PlaceName />}
        sidebarTool={
          <Button onClick={() => setCount(count + 1)}>{isOpen ? 'Hide' : 'Show'} Sidebar</Button>
        }
        title="Documents folder"
        tools={<Button onClick={() => setCount(count + 1)}>Pressed {count}</Button>}
      />
    </Place.Provider>
  )
}

const PlaceName = () => <p>In {useContext(Place)}</p>

function Frame({ children, onDragStart }: { children?: React.ReactNode; onDragStart: () => void }) {
  const { setBars, setLeading, setSidebar, setSidebarTool, setTools, shape, slots } =
    useWindowChromeSlots('w1', false)
  return (
    <Window active>
      <WindowTitleBar
        isClosable
        isDraggable
        isMaximizable
        isMinimizable
        leading={shape?.hasLeading && <div ref={setLeading} />}
        onClose={vi.fn()}
        onDragStart={onDragStart}
        onMaximize={vi.fn()}
        onMinimize={vi.fn()}
        sidebarTool={shape?.hasSidebarTool && <div ref={setSidebarTool} />}
        title={shape?.title ?? 'Finder'}
      >
        {shape?.hasTools && <div ref={setTools} />}
      </WindowTitleBar>
      {shape?.hasBars && <div data-testid="bars" ref={setBars} />}
      {!shape?.hasBars && (shape?.hasMenus ?? true) && <div data-testid="menus" />}
      {shape?.hasSidebar && <WindowSideColumn slotRef={setSidebar} windowId="w1" />}
      <WindowChromeProvider value={slots}>{children}</WindowChromeProvider>
    </Window>
  )
}

describe('WindowChrome', () => {
  it("puts the app's tools and places in the window, with the app's state and context", () => {
    const onDragStart = vi.fn()
    render(
      <Frame onDragStart={onDragStart}>
        <App />
      </Frame>
    )
    const bar = document.querySelector('[data-slot="window-title-bar"]')
    const tool = screen.getByRole('button', { name: 'Pressed 0' })
    expect(bar).toContainElement(tool)
    expect(bar).toContainElement(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('region', { name: 'Documents folder' })).toBeInTheDocument()
    expect(document.querySelector('[data-slot="window-sidebar"]')).toHaveTextContent('In Documents')

    fireEvent.mouseDown(tool)
    fireEvent.click(tool)
    expect(screen.getByRole('button', { name: 'Pressed 1' })).toBeInTheDocument()
    expect(onDragStart).not.toHaveBeenCalled()
  })

  it('closes the column with the sidebar, and leaves a plain bar when the app goes', () => {
    const { rerender } = render(
      <Frame onDragStart={vi.fn()}>
        <App hasSidebar={false} />
      </Frame>
    )
    expect(document.querySelector('[data-slot="window-sidebar"]')).toBeNull()

    rerender(
      <Frame onDragStart={vi.fn()}>
        <App isOpen={false} />
      </Frame>
    )
    expect(document.querySelector('[data-slot="window-sidebar"]')).toBeNull()

    rerender(<Frame onDragStart={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull()
    expect(screen.getByRole('region', { name: 'Finder' })).toBeInTheDocument()
  })

  it('keeps one sidebar button, with its focus, as the column opens and closes', () => {
    const { rerender } = render(
      <Frame onDragStart={vi.fn()}>
        <App isOpen />
      </Frame>
    )
    const button = screen.getByRole('button', { name: 'Hide Sidebar' })
    expect(button.closest('.a63-Window-sidebar-tool')).not.toBeNull()
    button.focus()

    rerender(
      <Frame onDragStart={vi.fn()}>
        <App isOpen={false} />
      </Frame>
    )
    expect(screen.getByRole('button', { name: 'Show Sidebar' })).toBe(button)
    expect(button).toHaveFocus()
  })

  it('resizes the column with the arrow keys, between its limits', () => {
    render(
      <Frame onDragStart={vi.fn()}>
        <App />
      </Frame>
    )
    const handle = screen.getByRole('separator', { name: 'Resize sidebar' })
    fireEvent.keyDown(handle, { key: 'ArrowRight' })
    expect(handle).toHaveAttribute('aria-valuenow', '224')
    for (let press = 0; press < 20; press++) fireEvent.keyDown(handle, { key: 'ArrowLeft' })
    expect(handle).toHaveAttribute('aria-valuenow', '160')
  })

  it('has a place under the title for rows of tools, only while the app fills it', () => {
    const { rerender } = render(
      <Frame onDragStart={vi.fn()}>
        <WindowChrome bars={<Button>New folder</Button>} title="Documents" />
      </Frame>
    )
    expect(screen.getByTestId('bars')).toContainElement(
      screen.getByRole('button', { name: 'New folder' })
    )
    rerender(
      <Frame onDragStart={vi.fn()}>
        <WindowChrome title="Documents" />
      </Frame>
    )
    expect(screen.queryByTestId('bars')).toBeNull()
  })

  it('leaves nothing under the title, no empty row and no menus, when the app asks for no rows', () => {
    // The window finds its line by what follows the title bar, so an empty row would put it back.
    render(
      <Frame onDragStart={vi.fn()}>
        <WindowChrome bars={null} title="Settings" />
      </Frame>
    )
    expect(screen.queryByTestId('bars')).toBeNull()
    expect(screen.queryByTestId('menus')).toBeNull()
  })
})

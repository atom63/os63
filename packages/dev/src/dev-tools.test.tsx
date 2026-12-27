import { Button } from '@atom63/ui-react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DebugSettings, useDebugReset } from './debug-settings'
import { DevTools } from './dev-tools'
import { useDevToolsOn } from './use-dev-tools-on'

function App() {
  const [outlines, setOutlines] = useState(false)
  const toolsOn = useDevToolsOn()
  const { canReset, reset } = useDebugReset({ onOutlinesChange: setOutlines, outlines })
  return (
    <>
      <main>page</main>
      {toolsOn ? <DevTools /> : null}
      <DebugSettings onOutlinesChange={setOutlines} outlines={outlines} />
      <Button disabled={!canReset} onClick={reset} type="button">
        Reset all
      </Button>
    </>
  )
}

const STRUCTURE = 'Page structure'
const layer = () => document.querySelector('.a63-dev-layer')
const pressShortcut = () => fireEvent.keyDown(window, { ctrlKey: true, key: 'X', shiftKey: true })
const toolSwitch = (name: string) => screen.getByRole('switch', { name })
const spacingSwitch = () => toolSwitch('Spacing')

function hover(target: Element) {
  fireEvent.pointerMove(target)
  act(() => {
    vi.advanceTimersToNextFrame()
  })
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('DevTools and DebugSettings', () => {
  it('is off by default: nothing drawn, no pointer listener', () => {
    const listen = vi.spyOn(document, 'addEventListener')
    render(<App />)
    hover(screen.getByText('page'))

    expect(layer()).toBeNull()
    expect(listen.mock.calls.filter(([type]) => type === 'pointermove')).toEqual([])
  })

  it('measures the hovered element while on, and removes its listeners when off', () => {
    const unlisten = vi.spyOn(document, 'removeEventListener')
    render(<App />)
    pressShortcut()
    hover(screen.getByText('page'))
    expect(layer()).toHaveAttribute('aria-hidden', 'true')
    expect(layer()?.querySelector('[data-band="content"]')).not.toBeNull()
    // Cut around the panel: in OS63 a measured desktop reaches under the Settings window.
    expect(layer()?.firstElementChild?.getAttribute('style')).toContain('evenodd')

    pressShortcut()
    expect(layer()).toBeNull()
    expect(unlisten).toHaveBeenCalledWith('pointermove', expect.any(Function))
  })

  it('measures at most once a frame', () => {
    render(<App />)
    pressShortcut()
    const read = vi.spyOn(screen.getByText('page'), 'getBoundingClientRect')
    fireEvent.pointerMove(screen.getByText('page'))
    fireEvent.pointerMove(screen.getByText('page'))
    expect(read).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('hides over the debug settings, over <html>, and when the target is gone', () => {
    render(<App />)
    pressShortcut()
    const page = screen.getByText('page')

    for (const elsewhere of [spacingSwitch(), document.documentElement]) {
      hover(page)
      expect(layer()).not.toBeNull()
      hover(elsewhere)
      expect(layer()).toBeNull()
    }

    const temporary = document.body.appendChild(document.createElement('p'))
    hover(temporary)
    expect(layer()).not.toBeNull()
    temporary.remove()
    fireEvent.scroll(window)
    act(() => {
      vi.advanceTimersToNextFrame()
    })
    expect(layer()).toBeNull()
  })

  it('remembers the switch for the tab, and keeps the page and the shortcut in step', () => {
    const first = render(<App />)
    pressShortcut()
    first.unmount()

    render(<App />)
    expect(spacingSwitch()).toBeChecked()
    fireEvent.click(spacingSwitch())
    expect(spacingSwitch()).not.toBeChecked()
    expect(window.sessionStorage).toHaveLength(0)

    pressShortcut()
    expect(spacingSwitch()).toBeChecked()
  })

  it('shows the info card on its own, or together with the spacing', () => {
    render(<App />)
    fireEvent.click(toolSwitch('Element info'))
    hover(screen.getByText('page'))
    expect(layer()).toHaveTextContent('main · 0 × 0')
    expect(layer()?.querySelector('[data-band]')).toBeNull()

    pressShortcut()
    hover(screen.getByText('page'))
    expect(layer()?.querySelector('[data-band]')).not.toBeNull()
    expect(layer()?.querySelector('[data-chip="info"]')).not.toBeNull()
  })

  it('observes the page only while a whole-page tool is on', () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe')
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect')
    render(<App />)
    expect(observe).not.toHaveBeenCalled()

    fireEvent.click(toolSwitch(STRUCTURE))
    expect(observe).toHaveBeenCalledTimes(1)
    fireEvent.click(toolSwitch(STRUCTURE))
    expect(disconnect).toHaveBeenCalled()
    expect(layer()).toBeNull()
  })

  it('describes a switch with its colour legend', () => {
    render(<App />)
    expect(spacingSwitch()).toHaveAccessibleDescription('Margin Border Padding Content Gap')
    expect(toolSwitch('Debug outlines')).toHaveAccessibleDescription(
      'Action Text Media Box Unlabelled'
    )
  })

  it('turns every tool off with Reset all', () => {
    render(<App />)
    const names = ['Debug outlines', 'Layout grid', STRUCTURE, 'Spacing', 'Element info']
    for (const name of names) {
      fireEvent.click(toolSwitch(name))
      expect(toolSwitch(name)).toBeChecked()
    }

    const resetAll = screen.getByRole('button', { name: 'Reset all' })
    fireEvent.click(resetAll)
    expect(resetAll).toBeDisabled()
    for (const name of names) {
      expect(toolSwitch(name)).not.toBeChecked()
    }
  })

  it('says the window width and the breakpoint it falls in, and follows a resize', () => {
    render(<App />)
    const resize = (width: number) =>
      act(() => {
        vi.stubGlobal('innerWidth', width)
        window.dispatchEvent(new Event('resize'))
      })
    resize(1535)
    expect(screen.getByText('1535px · xl')).toBeInTheDocument()
    resize(1536)
    expect(screen.getByText('1536px · 2xl')).toBeInTheDocument()
    resize(639)
    expect(screen.getByText('639px · base')).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

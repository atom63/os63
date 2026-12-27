import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, expect, it } from 'vitest'
import { WindowContent } from './window-content'
import { useWindowPerformance } from './window-performance-context'

function PerformanceProbe() {
  const performance = useWindowPerformance()
  return (
    <output aria-label="performance-state">
      {JSON.stringify({
        isBackground: performance.isBackground,
        isDragging: performance.isDragging,
        isFocused: performance.isFocused,
        isMinimized: performance.isMinimized,
        isResizing: performance.isResizing,
        shouldPauseAnimations: performance.shouldPauseAnimations,
        shouldReduceWork: performance.shouldReduceWork,
      })}
    </output>
  )
}

function renderWindowContent(props: {
  isDragging?: boolean
  isFocused?: boolean
  isInOverview?: boolean
  isResizing?: boolean
  windowState?: 'normal' | 'minimized' | 'maximized' | 'snapped'
}) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  act(() => {
    root.render(
      <WindowContent
        isDragging={props.isDragging ?? false}
        isFocused={props.isFocused ?? true}
        isInOverview={props.isInOverview ?? false}
        isResizing={props.isResizing ?? false}
        windowState={props.windowState ?? 'normal'}
      >
        <PerformanceProbe />
      </WindowContent>
    )
  })

  const state = JSON.parse(
    container.querySelector('[aria-label="performance-state"]')?.textContent ?? '{}'
  ) as Record<string, boolean>
  act(() => root.unmount())
  container.remove()

  return state as Record<string, boolean>
}

describe('WindowPerformanceContext', () => {
  it('reports a focused active window as full performance', () => {
    expect(renderWindowContent({})).toMatchObject({
      isBackground: false,
      isMinimized: false,
      shouldPauseAnimations: false,
      shouldReduceWork: false,
    })
  })

  it('asks background windows to reduce non-essential work', () => {
    expect(renderWindowContent({ isFocused: false })).toMatchObject({
      isBackground: true,
      shouldPauseAnimations: false,
      shouldReduceWork: true,
    })
  })

  it('asks dragged, resized, and minimized windows to pause animations', () => {
    expect(renderWindowContent({ isDragging: true })).toMatchObject({
      shouldPauseAnimations: true,
      shouldReduceWork: true,
    })
    expect(renderWindowContent({ isResizing: true })).toMatchObject({
      shouldPauseAnimations: true,
      shouldReduceWork: true,
    })
    expect(renderWindowContent({ windowState: 'minimized' })).toMatchObject({
      isMinimized: true,
      shouldPauseAnimations: true,
      shouldReduceWork: true,
    })
  })

  it('asks overview windows to pause animations and reduce work', () => {
    expect(renderWindowContent({ isInOverview: true })).toMatchObject({
      shouldPauseAnimations: true,
      shouldReduceWork: true,
    })
  })

  it('keeps gifs visible in overview so thumbnails render a live preview', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    act(() => {
      root.render(
        <WindowContent
          isDragging={false}
          isFocused
          isInOverview
          isResizing={false}
          windowState="normal"
        >
          <img alt="" src="/demo.gif" />
        </WindowContent>
      )
    })

    const gif = container.querySelector('img') as HTMLImageElement
    expect(gif.style.visibility).not.toBe('hidden')

    act(() => root.unmount())
    container.remove()
  })

  it('hides gifs while dragging', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    act(() => {
      root.render(
        <WindowContent
          isDragging
          isFocused
          isInOverview={false}
          isResizing={false}
          windowState="normal"
        >
          <img alt="" src="/demo.gif" />
        </WindowContent>
      )
    })

    const gif = container.querySelector('img') as HTMLImageElement
    expect(gif.style.visibility).toBe('hidden')

    act(() => root.unmount())
    container.remove()
  })

  it('shields the content while the window moves, without restyling it', () => {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    const render = (isDragging: boolean, isResizing: boolean) =>
      act(() => {
        root.render(
          <WindowContent
            isDragging={isDragging}
            isFocused
            isInOverview={false}
            isResizing={isResizing}
            windowState="normal"
          >
            <p>Text</p>
          </WindowContent>
        )
      })
    const content = () => container.querySelector<HTMLElement>('[data-slot="window-content"]')
    const shield = () => container.querySelector('[data-slot="window-content-shield"]')

    render(false, false)
    const { className, style } = content() as HTMLElement
    const restingStyle = style.cssText
    expect(shield()).toBeNull()

    for (const [isDragging, isResizing] of [
      [true, false],
      [false, true],
    ] as const) {
      render(isDragging, isResizing)
      expect(shield()).not.toBeNull()
      // An inherited property here (`pointer-events`, `cursor`) restyles everything in the app.
      expect(content()?.className).toBe(className)
      expect(content()?.style.cssText).toBe(restingStyle)
    }

    act(() => root.unmount())
    container.remove()
  })
})

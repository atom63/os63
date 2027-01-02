import {
  FocusedWindowShortcuts,
  useWindowManager,
  WindowContent,
} from '@atom63/os63/windowing/components'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getAppMetadata } from '@/config/apps.metadata'
import { PreviewApp } from './preview-app'

const reader = vi.hoisted(() => {
  let arrive = () => {}
  const arrival = new Promise<void>(resolve => {
    arrive = resolve
  })
  return { arrival, arrive: () => arrive() }
})
vi.mock('./pdf-document', async () => {
  await reader.arrival
  return { default: () => <p>The pages</p>, PdfThumbnail: () => null }
})

let windowId: string

const getWindow = () => {
  const found = useWindowManager.getState().windows.get(windowId)
  if (!found) throw new Error('No window')
  return found
}
const getCommand = (id: string) =>
  listAppCommands(getWindow().menus ?? []).find(command => command.id === id)

function open(file: string[] | { src: string }) {
  const shown = Array.isArray(file) ? { images: file } : file
  render(
    <div data-window-frame="">
      <FocusedWindowShortcuts />
      <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
        <PreviewApp appId="preview" {...shown} windowId={windowId} />
      </WindowContent>
    </div>
  )
}

function load(name: string, width: number, height: number) {
  const picture = screen.getByRole<HTMLImageElement>('img', { hidden: true, name })
  Object.defineProperties(picture, {
    naturalHeight: { configurable: true, value: height },
    naturalWidth: { configurable: true, value: width },
  })
  fireEvent.load(picture)
  return picture
}

describe('Preview', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      }
    )
    Element.prototype.getAnimations = () => []
    Element.prototype.scrollIntoView = () => {}
    Element.prototype.scrollBy = () => {}
    Element.prototype.scrollTo = () => {}
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(800)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(650)
    vi.stubGlobal('innerWidth', 1440)
    vi.stubGlobal('innerHeight', 900)
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({
      ...getAppMetadata('preview'),
      component: () => null,
      icon: 'appGallery',
    } as never)
    windowId = launchApp('preview')?.id ?? ''
  })

  afterEach(() => {
    useWindowManager.getState().closeWindow(windowId)
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('shows a picture whole, and at its own size when asked', () => {
    open(['/pictures/hill.webp'])
    const picture = load('hill.webp', 1600, 1200)
    expect([picture.width, picture.height]).toEqual([800, 600])
    act(() => getCommand('actual-size')?.run?.())
    expect([picture.width, picture.height]).toEqual([1600, 1200])
    fireEvent.keyDown(document.body, { key: '-' })
    expect(picture.width).toBe(1280)
  })

  it('goes to the next picture, and starts it at the size that fits', () => {
    open(['/a.webp', '/b.webp'])
    load('a.webp', 1600, 1200)
    act(() => getCommand('actual-size')?.run?.())
    expect(getCommand('previous')?.disabled).toBe(true)
    act(() => getCommand('next')?.run?.())
    expect(load('b.webp', 1600, 1200).width).toBe(800)
    expect(getCommand('next')?.disabled).toBe(true)
  })

  it('has the shape of a picture of the system before the picture has loaded', () => {
    open(['/wallpaper/abstract/atom63-daybreak-light.webp'])
    const { size } = getWindow()
    expect(size).not.toEqual(getAppMetadata('preview')?.defaultSize)
    load('atom63-daybreak-light.webp', 3840, 2400)
    expect(getWindow().size).toEqual(size)
  })

  it('gives a new window the shape of its picture, and leaves one the person sized', () => {
    open(['/a.webp', '/b.webp'])
    load('a.webp', 400, 900)
    const { size } = getWindow()
    expect(size.height).toBeGreaterThan(600)
    act(() => useWindowManager.getState().resizeWindow(windowId, { height: 500, width: 700 }))
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    load('b.webp', 900, 400)
    expect(getWindow().size).toEqual({ height: 500, width: 700 })
  })

  it('keeps what the person did to the window of a PDF before its pages came', async () => {
    open({ src: '/finder/documents/os63-short-tour.pdf' })
    const isShown = () => getCommand('thumbnails')?.checked
    const wasShown = isShown()
    act(() => getCommand('thumbnails')?.run?.())
    expect(isShown()).toBe(!wasShown)
    expect(screen.queryByText('The pages')).toBeNull()
    reader.arrive()
    expect(await screen.findByText('The pages')).toBeTruthy()
    expect(isShown()).toBe(!wasShown)
  })

  it('says so when a file cannot be opened', () => {
    open(['/gone.webp'])
    fireEvent.error(screen.getByRole('img', { hidden: true, name: 'gone.webp' }))
    expect(screen.getByText('“gone.webp” can’t be opened')).toBeTruthy()
  })

  it('gives the next window the shape of its own picture, in a place of its own', () => {
    open(['/tall.webp'])
    load('tall.webp', 300, 3000)
    const first = getWindow()
    cleanup()
    windowId = useWindowManager.getState().launchApp('preview', {}, { isNewWindow: true })?.id ?? ''
    open(['/wide.webp'])
    load('wide.webp', 1200, 200)
    expect(getWindow().size.width).toBeGreaterThan(first.size.width)
    expect(getWindow().size.height).toBeLessThan(first.size.height)
    expect(getWindow().position).not.toEqual(first.position)
    useWindowManager.getState().closeWindow(first.id)
  })

  it('leaves a window that came back with the session where it was', () => {
    useWindowManager.setState(state => {
      const win = state.windows.get(windowId)
      if (!win) return state
      const restored = { ...win, metadata: { ...win.metadata, isRestored: true } }
      return { windows: new Map(state.windows).set(windowId, restored) }
    })
    const { position, size } = getWindow()
    open(['/a.webp'])
    load('a.webp', 300, 900)
    expect(getWindow()).toMatchObject({ position, size })
  })

  it('opens a file with a % in its name', () => {
    open(['/100%.png'])
    expect(load('100%.png', 10, 10)).toBeTruthy()
  })

  it('moves a picture wider than the window with the arrow keys', () => {
    const scrollBy = vi.fn()
    open(['/a.webp', '/b.webp'])
    load('a.webp', 1600, 1200)
    act(() => getCommand('actual-size')?.run?.())
    Element.prototype.scrollBy = scrollBy
    fireEvent.keyDown(document.body, { key: 'ArrowRight' })
    expect(scrollBy).toHaveBeenCalledWith(40, 0)
    expect(screen.getByRole('img', { name: 'a.webp' })).toBeTruthy()
  })
})

import { usePersonalizationStore } from '@/stores/personalization-store'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Wallpaper } from './wallpaper'

let isDark = false
let prefersReducedMotion = false
vi.mock('@/contexts/theme-context', () => ({ useTheme: () => ({ isDark }) }))
vi.mock('@atom63/os63', () => ({
  isImageCached: () => false,
  preloadImage: () => Promise.resolve(),
}))

let container: HTMLDivElement
let root: Root

async function renderedSrc() {
  await act(async () => {
    root.render(<Wallpaper />)
    await Promise.resolve()
  })
  return container.querySelector('img')?.getAttribute('src')
}

describe('Wallpaper', () => {
  beforeEach(() => {
    isDark = false
    prefersReducedMotion = false
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: prefersReducedMotion,
      removeEventListener() {},
    }))
    usePersonalizationStore.setState({ wallpaper: 'abstract-daybreak' })
    container = document.createElement('div')
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })

  // People who ask for less motion used to get a black desktop.
  it('shows the picture under reduced motion', async () => {
    prefersReducedMotion = true
    expect(await renderedSrc()).toContain('daybreak-light')
  })

  it('takes the dark version in dark mode', async () => {
    isDark = true
    expect(await renderedSrc()).toContain('daybreak-dark')
  })
})

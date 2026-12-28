import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useImageTopTone } from './use-image-top-tone'

let shade = 0

beforeEach(() => {
  vi.stubGlobal(
    'Image',
    class {
      naturalHeight = 100
      naturalWidth = 100
      src = ''
      decode() {
        return this.src === 'slow' ? new Promise(() => {}) : Promise.resolve()
      }
    }
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () =>
      ({
        drawImage() {},
        getImageData: () => ({ data: new Uint8ClampedArray(64 * 4 * 4).fill(shade) }),
      }) as unknown as CanvasRenderingContext2D
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('reads the image again when the window changes shape, and keeps its answer while the next loads', async () => {
  shade = 0
  const { rerender, result } = renderHook(({ src }) => useImageTopTone(src), {
    initialProps: { src: 'photo' },
  })
  await waitFor(() => expect(result.current?.tone).toBe('dark'))

  shade = 255
  act(() => void window.dispatchEvent(new Event('resize')))
  await waitFor(() => expect(result.current?.tone).toBe('light'))

  rerender({ src: 'slow' })
  await act(() => Promise.resolve())
  expect(result.current?.tone).toBe('light')
})

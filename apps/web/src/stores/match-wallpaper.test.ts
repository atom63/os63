import { beforeEach, expect, it, vi } from 'vitest'

const { extractDominantColor } = vi.hoisted(() => ({
  extractDominantColor: vi.fn((_src: string) => Promise.resolve({ hue: 25, saturation: 0.8 })),
}))
vi.mock('@atom63/ui-react/theme', async importOriginal => ({
  ...(await importOriginal<object>()),
  extractDominantColor,
}))
const { usePersonalizationStore } = await import('./personalization-store')

const store = () => usePersonalizationStore.getState()
const accent = () => document.documentElement.style.getPropertyValue('--color-auto-600')

beforeEach(() => {
  store().reset()
  document.documentElement.classList.remove('dark')
  extractDominantColor.mockClear()
})

it('takes the accent from the wallpaper, and again when the wallpaper changes', async () => {
  store().setMatchesWallpaper(false)
  store().setMatchesWallpaper(true)
  expect(store().primary).toBe('auto')
  expect(extractDominantColor).toHaveBeenLastCalledWith(
    '/wallpaper/thumbnails/atom63-daybreak-light.webp'
  )
  await vi.waitFor(() => expect(accent()).not.toBe(''))
  const daybreak = accent()

  extractDominantColor.mockResolvedValueOnce({ hue: 125, saturation: 0.6 })
  store().setWallpaper('floral-leko')
  expect(extractDominantColor.mock.lastCall?.[0]).toContain('niksa-leko')
  await vi.waitFor(() => expect(accent()).not.toBe(daybreak))

  store().setMatchesWallpaper(false)
  expect(accent()).toBe('')
})

// The accent came from the light picture in dark mode too.
it('reads the dark version of the wallpaper in dark mode', async () => {
  store().setMatchesWallpaper(true)
  document.documentElement.classList.add('dark')
  store().applyNow()
  await vi.waitFor(() =>
    expect(extractDominantColor).toHaveBeenLastCalledWith(
      '/wallpaper/thumbnails/atom63-daybreak-dark.webp'
    )
  )
})

it('gives back the accent picked before, however long ago', async () => {
  store().setPrimary('green')
  store().setMatchesWallpaper(true)
  // More changes than undo keeps, then a reload.
  for (let i = 0; i < 12; i++) store().setWallpaper(i % 2 ? 'nature-saha' : 'nature-himi')
  usePersonalizationStore.setState({ undoStack: [] })
  await usePersonalizationStore.persist.rehydrate()
  store().setMatchesWallpaper(false)
  expect(store().primary).toBe('green')
})

it('takes no colour from a picture that is gone', async () => {
  store().setWallpaper('none')
  store().setMatchesWallpaper(true)
  const plain = accent()
  extractDominantColor.mockResolvedValueOnce({ hue: 125, saturation: 0.6 })
  store().setWallpaper('floral-leko')
  await vi.waitFor(() => expect(accent()).not.toBe(plain))
  store().setWallpaper('none')
  expect(accent()).toBe(plain)
})

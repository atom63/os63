import { beforeEach, describe, expect, it } from 'vitest'
import { usePersonalizationStore } from './personalization-store'

function nextFrame() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve())
  })
}

/**
 * The store commits to the DOM inside its own `requestAnimationFrame`, so
 * awaiting a single frame is a race — under CI load the assertion can run
 * before the store's callback and read a stale `null`. Poll across frames until
 * the attribute settles, and let a wrong value fall through to the assertion
 * rather than throwing here, so failures still report the real diff.
 */
async function settledAttribute(name: string, expected: string, timeoutMs = 2000) {
  const startedAt = Date.now()
  let actual = document.documentElement.getAttribute(name)

  while (actual !== expected && Date.now() - startedAt < timeoutMs) {
    await nextFrame()
    actual = document.documentElement.getAttribute(name)
  }

  return actual
}

describe('personalization OS themes', () => {
  beforeEach(async () => {
    usePersonalizationStore.getState().reset()
    // `reset` schedules its own frame; let it land before stripping attributes
    // so it cannot re-stamp them in the middle of the next test.
    await nextFrame()
    document.documentElement.removeAttribute('data-a63-theme')
    document.documentElement.removeAttribute('data-ui-theme')
  })

  it('stamps data-a63-theme for Modern via applyPersonalization', async () => {
    // Switch away first: `modern` is the reset default, so setting it on a fresh
    // store changes nothing and stamps nothing. Asserting straight after reset
    // only ever observed the attribute `reset` itself wrote, which made this
    // pass for the wrong reason until frame ordering shifted under CI load.
    usePersonalizationStore.getState().setUITheme('terminal')
    await settledAttribute('data-a63-theme', 'terminal')

    usePersonalizationStore.getState().setUITheme('modern')

    expect(await settledAttribute('data-a63-theme', 'modern')).toBe('modern')
    expect(document.documentElement.getAttribute('data-ui-theme')).toBeNull()
  })

  it('sets Terminal CSS trigger and defaults', async () => {
    usePersonalizationStore.getState().setUITheme('terminal')

    expect(await settledAttribute('data-a63-theme', 'terminal')).toBe('terminal')
    const state = usePersonalizationStore.getState()
    expect(document.documentElement.getAttribute('data-ui-theme')).toBeNull()
    expect(state.fontFamily).toBe('mono')
    expect(state.iconTheme).toBe('neutral')
    expect(state.radiusScale).toBe('theme')
    // DS-native: the store applies [data-a63-radius]; @atom63/styles maps the
    // attribute to --radius-multiplier (it is no longer an inline token).
    expect(document.documentElement.getAttribute('data-a63-radius')).toBe('theme')
  })

  it('keeps the icon style a person picks, and undoes it as one step', () => {
    expect(usePersonalizationStore.getState().iconStyle).toBe('vivid')

    usePersonalizationStore.getState().setIconStyle('graphite')
    expect(usePersonalizationStore.getState().iconStyle).toBe('graphite')
    const partialize = usePersonalizationStore.persist.getOptions().partialize
    expect(partialize?.(usePersonalizationStore.getState())).toMatchObject({
      iconStyle: 'graphite',
    })

    usePersonalizationStore.getState().undo()
    expect(usePersonalizationStore.getState().iconStyle).toBe('vivid')
  })

  it('supports primary-tinted icon theme selection', () => {
    usePersonalizationStore.getState().setIconTheme('primary')

    expect(usePersonalizationStore.getState().iconTheme).toBe('primary')
  })

  it('lets radius control override sharp theme defaults', async () => {
    const store = usePersonalizationStore.getState()
    store.setUITheme('terminal')
    await settledAttribute('data-a63-theme', 'terminal')

    store.setRadiusScale('round')

    expect(await settledAttribute('data-a63-radius', 'round')).toBe('round')
    expect(usePersonalizationStore.getState().radiusScale).toBe('round')
  })

  it('keeps system architecture separate from cosmetic theme changes', async () => {
    const store = usePersonalizationStore.getState()
    store.setOSSystem('windows')
    store.setUITheme('aqua')

    expect(await settledAttribute('data-a63-theme', 'aqua')).toBe('aqua')
    const state = usePersonalizationStore.getState()
    expect(state.osSystem).toBe('windows')
    expect(state.uiTheme).toBe('aqua')
  })

  it('switches system architecture without changing cosmetic skin', async () => {
    usePersonalizationStore.getState().setUITheme('retro')
    usePersonalizationStore.getState().setOSSystem('macos')

    expect(await settledAttribute('data-a63-theme', 'retro')).toBe('retro')
    const state = usePersonalizationStore.getState()
    expect(state.osSystem).toBe('macos')
    expect(state.uiTheme).toBe('retro')
  })

  it('stamps data-a63-os when only the system changes', async () => {
    usePersonalizationStore.getState().setOSSystem('windows')
    expect(await settledAttribute('data-a63-os', 'windows')).toBe('windows')

    usePersonalizationStore.getState().setOSSystem('macos')
    expect(await settledAttribute('data-a63-os', 'macos')).toBe('macos')
  })

  it('stamps data-a63-icon-theme when only the icon theme changes', async () => {
    usePersonalizationStore.getState().setIconTheme('primary')
    expect(await settledAttribute('data-a63-icon-theme', 'primary')).toBe('primary')

    usePersonalizationStore.getState().setIconTheme('neutral')
    expect(await settledAttribute('data-a63-icon-theme', 'neutral')).toBe('neutral')
  })

  it('applies portable token variables through the store', async () => {
    const store = usePersonalizationStore.getState()
    store.setUITheme('aqua')
    store.setSurfaceTint(18)
    store.setTypographyScale('comfortable')
    store.setRadiusScale('round')

    expect(await settledAttribute('data-a63-theme', 'aqua')).toBe('aqua')
    const root = document.documentElement
    expect(root.getAttribute('data-a63-type-scale')).toBe('comfortable')
    expect(root.getAttribute('data-a63-radius')).toBe('round')
  })

  it('moves the old default radius to the theme, and keeps a chosen one', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const radius = (state: object, version = 6) =>
      (migrate?.(state, version) as { radiusScale: string }).radiusScale

    expect(radius({ uiTheme: 'modern', radiusScale: 'default' })).toBe('theme')
    expect(radius({ uiTheme: 'retro', radiusScale: 'none' })).toBe('theme')
    expect(radius({ uiTheme: 'modern', radiusScale: 'none' })).toBe('none')
    expect(radius({ uiTheme: 'retro', radiusScale: 'round' })).toBe('round')
    expect(radius({ uiTheme: 'modern', radiusScale: 'default' }, 7)).toBe('default')
  })

  it('keeps expressive theme ids during migration', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ uiTheme: 'terminal' }, 1) as {
      osSystem: string
      uiTheme: string
    }

    expect(migrated.osSystem).toBe('macos')
    expect(migrated.uiTheme).toBe('terminal')
  })

  it('migrates legacy Windows 11 theme into explicit Windows system', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ uiTheme: 'windows11' }, 1) as {
      osSystem: string
      uiTheme: string
    }

    expect(migrated.osSystem).toBe('windows')
    expect(migrated.uiTheme).toBe('modern')
  })

  it('migrates stored b1–b6 / n1–n6 ids to color names', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const migrated = migrate?.({ primary: 'b2', surface: 'n3' }, 4) as {
      primary: string
      surface: string
    }

    expect(migrated.primary).toBe('orange')
    expect(migrated.surface).toBe('slate')
  })

  it('tracks undo history after appearance changes', () => {
    const store = usePersonalizationStore.getState()
    const startingPrimary = store.primary
    const nextPrimary = startingPrimary === 'blue' ? 'orange' : 'blue'

    store.setPrimary(nextPrimary)
    expect(usePersonalizationStore.getState().primary).toBe(nextPrimary)
    expect(usePersonalizationStore.getState().undoStack.length).toBeGreaterThan(0)

    store.undo()
    expect(usePersonalizationStore.getState().primary).toBe(startingPrimary)
    expect(usePersonalizationStore.getState().redoStack).toHaveLength(1)

    store.redo()
    expect(usePersonalizationStore.getState().primary).toBe(nextPrimary)
  })

  // A change made after an undo was not recorded, so the next undo skipped a step; and a filter
  // change was recorded without the filter, so undoing it did nothing.
  it('takes back one change at a time, also after an undo', () => {
    const store = usePersonalizationStore.getState()
    store.setSurfaceTint(10)
    store.setSurfaceTint(20)
    store.undo()
    store.setSurfaceTint(30)
    store.setWallpaperFilter('noir')

    store.undo()
    expect(usePersonalizationStore.getState()).toMatchObject({
      surfaceTint: 30,
      wallpaperFilter: 'none',
    })
    store.undo()
    expect(usePersonalizationStore.getState().surfaceTint).toBe(10)
    expect(usePersonalizationStore.getState().redoStack).toHaveLength(2)
  })

  it("moves a stored default font to the theme's own face and keeps a picked one", () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    expect(migrate?.({ fontFamily: 'sans' }, 5)).toMatchObject({
      fontFamily: 'theme',
    })
    expect(migrate?.({ fontFamily: 'serif' }, 5)).toMatchObject({
      fontFamily: 'serif',
    })
    expect(migrate?.({ fontFamily: 'sans' }, 6)).toMatchObject({
      fontFamily: 'sans',
    })
  })

  it('moves someone off a removed Retro wallpaper and keeps any other', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const fallback = usePersonalizationStore.getInitialState().wallpaper
    expect(
      migrate?.(
        {
          wallpaper: 'retro-blue-icons',
          wallpaperShuffle: { enabled: true, filter: { category: 'retro', tone: 'warm' } },
        },
        7
      )
    ).toMatchObject({
      wallpaper: fallback,
      wallpaperShuffle: { enabled: true, filter: { tone: 'warm' } },
    })
    expect(migrate?.({ wallpaper: 'space-ferla' }, 7)).toMatchObject({ wallpaper: 'space-ferla' })
  })

  it('gives someone on the untouched photo shuffle the new default, and keeps picked settings', () => {
    const migrate = usePersonalizationStore.persist.getOptions().migrate
    const untouched = { enabled: true, intervalMinutes: 0.5, mode: 'interval' }
    expect(
      migrate?.({ primary: 'auto', wallpaper: 'space-ferla', wallpaperShuffle: untouched }, 8)
    ).toMatchObject({
      primary: 'blue',
      wallpaper: 'abstract-daybreak',
      wallpaperShuffle: { enabled: false },
    })
    expect(migrate?.({ primary: 'red', wallpaperShuffle: untouched }, 8)).toMatchObject({
      primary: 'red',
    })
    for (const wallpaperShuffle of [
      { ...untouched, enabled: false },
      { ...untouched, intervalMinutes: 15 },
      { ...untouched, filter: { category: 'space' } },
    ]) {
      const picked = { primary: 'auto', wallpaper: 'space-ferla', wallpaperShuffle }
      expect(migrate?.({ ...picked }, 8)).toMatchObject(picked)
    }
  })

  it('gives Aqua its own face, and Modern its font back', () => {
    const store = usePersonalizationStore.getState()
    store.reset()
    expect(usePersonalizationStore.getState().fontFamily).toBe('theme')
    store.setFontFamily('serif')
    store.setUITheme('aqua')
    expect(usePersonalizationStore.getState().fontFamily).toBe('theme')
    store.setUITheme('modern')
    expect(usePersonalizationStore.getState().fontFamily).toBe('serif')
  })
})

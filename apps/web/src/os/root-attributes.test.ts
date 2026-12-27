import { afterEach, describe, expect, it } from 'vitest'
import { applyOs63RootAttributes, type Os63RootAttributeState } from './root-attributes'

const baseState: Os63RootAttributeState = {
  colorScheme: 'dark',
  iconTheme: 'color',
  osSystem: 'macos',
  uiTheme: 'aqua',
  wallpaper: 'horizon',
}

afterEach(() => {
  document.documentElement.removeAttribute('data-os63-color-scheme')
  document.documentElement.removeAttribute('data-os63-icon-theme')
  document.documentElement.removeAttribute('data-os63-system')
  document.documentElement.removeAttribute('data-os63-ui-theme')
  document.documentElement.removeAttribute('data-os63-wallpaper')
})

describe('applyOs63RootAttributes', () => {
  it('applies the active OS63 shell state to the document root', () => {
    applyOs63RootAttributes(baseState)

    expect(document.documentElement.dataset.os63System).toBe('macos')
    expect(document.documentElement.dataset.os63UiTheme).toBe('aqua')
    expect(document.documentElement.dataset.os63ColorScheme).toBe('dark')
    expect(document.documentElement.dataset.os63IconTheme).toBe('color')
    expect(document.documentElement.dataset.os63Wallpaper).toBe('image')
  })

  it('classifies the none wallpaper as none', () => {
    applyOs63RootAttributes({ ...baseState, wallpaper: 'none' })

    expect(document.documentElement.dataset.os63Wallpaper).toBe('none')
  })

  it('normalizes unknown systems and themes to stable fallbacks', () => {
    applyOs63RootAttributes({
      ...baseState,
      osSystem: 'future-os',
      uiTheme: 'future-theme',
    })

    expect(document.documentElement.dataset.os63System).toBe('macos')
    expect(document.documentElement.dataset.os63UiTheme).toBe('modern')
  })
})

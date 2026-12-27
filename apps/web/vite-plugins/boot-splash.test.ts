import { readFileSync } from 'node:fs'
import path from 'node:path'
import { BOOT_FLAG_KEY, LOCK_SESSION_KEY } from '@atom63/os63'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { usePersonalizationStore } from '../src/stores/personalization-store'
import { bootSplash } from './boot-splash'

const page = readFileSync(path.join(import.meta.dirname, '../index.html'), 'utf8')

/** Loads the built page's body and runs the splash script, the way a browser does. */
function openPage(): void {
  const html = bootSplash().transformIndexHtml(page)
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const root = parsed.getElementById('root') as HTMLElement
  document.body.replaceChildren(root)
  const script = /<\/div>\s*<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? ''
  window.eval(script)
}

const isLogoShown = () => document.getElementById('boot-splash')?.hidden === false

describe('bootSplash', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    document.documentElement.className = ''
  })
  afterEach(() => document.body.replaceChildren())

  it('shows the logo on a cold start and after a reboot', () => {
    openPage()
    expect(isLogoShown()).toBe(true)

    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    sessionStorage.setItem(BOOT_FLAG_KEY, 'reboot')
    openPage()
    expect(isLogoShown()).toBe(true)
  })

  it('leaves the logo out when a reload goes straight to the desktop', () => {
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    openPage()
    expect(isLogoShown()).toBe(false)
  })

  it('starts in the stored color mode, dark by default', () => {
    openPage()
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    document.documentElement.className = ''
    localStorage.setItem('theme', 'light')
    openPage()
    expect(document.documentElement.classList.contains('light')).toBe(true)
  })

  it('starts on the background of the stored theme, Modern by default', () => {
    openPage()
    expect(document.documentElement.dataset).toMatchObject({
      a63Surface: 'gray',
      a63Theme: 'modern',
    })

    usePersonalizationStore.getState().setUITheme('retro')
    openPage()
    expect(document.documentElement.dataset.a63Theme).toBe('retro')
  })
})

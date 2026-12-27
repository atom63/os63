import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BOOT_FLAG_KEY,
  LOCK_SESSION_KEY,
  resolveInitialPhase,
  selectIsDesktopReady,
  useShellSession,
} from './shell-session-store'

beforeEach(() => {
  sessionStorage.clear()
  // Force the production code path: store checks `=== true`, so any falsy value works.
  vi.stubEnv('DEV', false)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('resolveInitialPhase', () => {
  it('cold start with no session → booting', () => {
    expect(resolveInitialPhase()).toBe('booting')
  })

  it('active session → desktop', () => {
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    expect(resolveInitialPhase()).toBe('desktop')
  })

  it('reboot flag → booting and consumes the flag', () => {
    sessionStorage.setItem(BOOT_FLAG_KEY, 'reboot')
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    expect(resolveInitialPhase()).toBe('booting')
    expect(sessionStorage.getItem(BOOT_FLAG_KEY)).toBeNull()
  })
})

describe('transitions', () => {
  it('bootComplete with no session → locked', () => {
    useShellSession.setState({ phase: 'booting' })
    useShellSession.getState().bootComplete()
    expect(useShellSession.getState().phase).toBe('locked')
  })

  it('bootComplete with active session → desktop', () => {
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    useShellSession.setState({ phase: 'booting' })
    useShellSession.getState().bootComplete()
    expect(useShellSession.getState().phase).toBe('desktop')
  })

  it('unlock writes the session key and moves locked → unlocking', () => {
    useShellSession.setState({ phase: 'locked' })
    useShellSession.getState().unlock()
    expect(useShellSession.getState().phase).toBe('unlocking')
    expect(sessionStorage.getItem(LOCK_SESSION_KEY)).toBe('active')
  })

  it('finishUnlock moves unlocking → desktop', () => {
    useShellSession.setState({ phase: 'unlocking' })
    useShellSession.getState().finishUnlock()
    expect(useShellSession.getState().phase).toBe('desktop')
  })

  it('lock clears the session key and moves desktop → locked', () => {
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    useShellSession.setState({ phase: 'desktop' })
    useShellSession.getState().lock()
    expect(useShellSession.getState().phase).toBe('locked')
    expect(sessionStorage.getItem(LOCK_SESSION_KEY)).toBeNull()
  })

  it('guards reject illegal transitions', () => {
    useShellSession.setState({ phase: 'booting' })
    useShellSession.getState().unlock() // not allowed from booting
    expect(useShellSession.getState().phase).toBe('booting')
  })

  it('lock is a no-op from a non-desktop phase', () => {
    useShellSession.setState({ phase: 'locked' })
    useShellSession.getState().lock()
    expect(useShellSession.getState().phase).toBe('locked')
  })

  it('finishUnlock is a no-op from a non-unlocking phase', () => {
    useShellSession.setState({ phase: 'locked' })
    useShellSession.getState().finishUnlock()
    expect(useShellSession.getState().phase).toBe('locked')
  })

  it('bootComplete is a no-op from a non-booting phase', () => {
    useShellSession.setState({ phase: 'desktop' })
    useShellSession.getState().bootComplete()
    expect(useShellSession.getState().phase).toBe('desktop')
  })
})

describe('selectIsDesktopReady', () => {
  it('true only for unlocking and desktop', () => {
    expect(selectIsDesktopReady({ phase: 'booting' } as never)).toBe(false)
    expect(selectIsDesktopReady({ phase: 'locked' } as never)).toBe(false)
    expect(selectIsDesktopReady({ phase: 'unlocking' } as never)).toBe(true)
    expect(selectIsDesktopReady({ phase: 'desktop' } as never)).toBe(true)
  })
})

describe('reboot', () => {
  it('sets the boot flag and clears the session', () => {
    sessionStorage.setItem(LOCK_SESSION_KEY, 'active')
    // window.location.reload is a no-op under jsdom; asserting storage effects only.
    // Object.defineProperty(window, 'location', ...) would replace the real jsdom
    // location object and break subsequent history.replaceState calls in later tests.
    useShellSession.getState().reboot()
    expect(sessionStorage.getItem(BOOT_FLAG_KEY)).toBe('reboot')
    expect(sessionStorage.getItem(LOCK_SESSION_KEY)).toBeNull()
  })
})

describe('dev overrides', () => {
  beforeEach(() => {
    vi.stubEnv('DEV', true)
  })
  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

  it('?boot=true → booting', () => {
    window.history.replaceState(null, '', '/?boot=true')
    expect(resolveInitialPhase()).toBe('booting')
  })

  it('?lock=true → locked', () => {
    window.history.replaceState(null, '', '/?lock=true')
    expect(resolveInitialPhase()).toBe('locked')
  })

  it('no dev override → desktop', () => {
    window.history.replaceState(null, '', '/')
    expect(resolveInitialPhase()).toBe('desktop')
  })
})

import { create } from 'zustand'

export const LOCK_SESSION_KEY = 'os63-lock-session'
export const BOOT_FLAG_KEY = 'os63-boot-flag'

export type ShellPhase = 'booting' | 'locked' | 'unlocking' | 'desktop'

function isDevEnvironment(): boolean {
  // Use direct import.meta.env.DEV access (no TS cast) so vi.stubEnv can intercept it in tests.
  return import.meta.env.DEV === true
}

function getSessionStorage(): Storage | undefined {
  return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
}

function urlParams(): URLSearchParams {
  return new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
}

/**
 * Resolve the shell phase on first load, synchronously. Boot wins over lock on
 * cold start so lock can never paint a frame before boot. Consumes the reboot
 * flag. See #160.
 */
export function resolveInitialPhase(): ShellPhase {
  const storage = getSessionStorage()
  if (!storage) return 'desktop'

  if (storage.getItem(BOOT_FLAG_KEY) === 'reboot') {
    storage.removeItem(BOOT_FLAG_KEY)
    return 'booting'
  }

  if (isDevEnvironment()) {
    const params = urlParams()
    if (params.get('boot') === 'true') return 'booting'
    return params.get('lock') === 'true' ? 'locked' : 'desktop'
  }

  return storage.getItem(LOCK_SESSION_KEY) ? 'desktop' : 'booting'
}

/** Phase to land on after boot completes (lock unless a session is already active / dev opts out). */
function postBootPhase(): 'locked' | 'desktop' {
  const storage = getSessionStorage()
  if (!storage) return 'desktop'
  if (isDevEnvironment()) {
    return urlParams().get('lock') === 'true' ? 'locked' : 'desktop'
  }
  return storage.getItem(LOCK_SESSION_KEY) ? 'desktop' : 'locked'
}

interface ShellSessionStore {
  phase: ShellPhase
  bootComplete: () => void
  unlock: () => void
  finishUnlock: () => void
  lock: () => void
  reboot: () => void
}

export const useShellSession = create<ShellSessionStore>()(set => ({
  phase: resolveInitialPhase(),

  bootComplete: () =>
    set(state => (state.phase === 'booting' ? { phase: postBootPhase() } : state)),

  unlock: () =>
    set(state => {
      if (state.phase !== 'locked') return state
      getSessionStorage()?.setItem(LOCK_SESSION_KEY, 'active')
      return { phase: 'unlocking' }
    }),

  finishUnlock: () => set(state => (state.phase === 'unlocking' ? { phase: 'desktop' } : state)),

  lock: () =>
    set(state => {
      if (state.phase !== 'desktop') return state
      getSessionStorage()?.removeItem(LOCK_SESSION_KEY)
      return { phase: 'locked' }
    }),

  reboot: () => {
    const storage = getSessionStorage()
    storage?.setItem(BOOT_FLAG_KEY, 'reboot')
    storage?.removeItem(LOCK_SESSION_KEY)
    if (typeof window !== 'undefined') window.location.reload()
  },
}))

export const selectIsDesktopReady = (state: ShellSessionStore): boolean =>
  state.phase === 'unlocking' || state.phase === 'desktop'

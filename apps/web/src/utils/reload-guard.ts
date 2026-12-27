const RELOAD_COUNT_KEY = 'os63:reload-count'
const RELOAD_WINDOW_KEY = 'os63:reload-window-start'
const STALE_RELOAD_KEY = 'os63:stale-reload'

const MAX_RELOADS_PER_WINDOW = 3
const RELOAD_WINDOW_MS = 60_000
const STALE_RELOAD_COOLDOWN_MS = 10_000

function getSessionStorage(): Storage | null {
  try {
    if (typeof sessionStorage === 'undefined') return null
    return sessionStorage
  } catch {
    return null
  }
}

function readInt(storage: Storage, key: string): number {
  return Number.parseInt(storage.getItem(key) || '0', 10)
}

export function isInReloadLoop(): boolean {
  const storage = getSessionStorage()
  if (!storage) return false
  try {
    const count = readInt(storage, RELOAD_COUNT_KEY)
    const windowStart = readInt(storage, RELOAD_WINDOW_KEY)
    if (!windowStart || Date.now() - windowStart > RELOAD_WINDOW_MS) {
      storage.removeItem(RELOAD_COUNT_KEY)
      storage.removeItem(RELOAD_WINDOW_KEY)
      return false
    }
    return count >= MAX_RELOADS_PER_WINDOW
  } catch {
    return false
  }
}

export function trackReload(): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    const windowStart = readInt(storage, RELOAD_WINDOW_KEY)
    const count = readInt(storage, RELOAD_COUNT_KEY)
    if (!windowStart || Date.now() - windowStart > RELOAD_WINDOW_MS) {
      storage.setItem(RELOAD_WINDOW_KEY, String(Date.now()))
      storage.setItem(RELOAD_COUNT_KEY, '1')
    } else {
      storage.setItem(RELOAD_COUNT_KEY, String(count + 1))
    }
  } catch {
    // sessionStorage may be unavailable
  }
}

export function isStaleReloadOnCooldown(): boolean {
  const storage = getSessionStorage()
  if (!storage) return false
  try {
    const last = storage.getItem(STALE_RELOAD_KEY)
    if (!last) return false
    return Date.now() - Number.parseInt(last, 10) < STALE_RELOAD_COOLDOWN_MS
  } catch {
    return false
  }
}

export function markStaleReload(): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    storage.setItem(STALE_RELOAD_KEY, String(Date.now()))
  } catch {
    // sessionStorage may be unavailable
  }
}

export function clearStaleReload(): void {
  const storage = getSessionStorage()
  if (!storage) return
  try {
    storage.removeItem(STALE_RELOAD_KEY)
  } catch {
    // sessionStorage may be unavailable
  }
}

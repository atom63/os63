/**
 * App updates
 * Polls the build manifest and offers a reboot when a newer build is live. The
 * service worker takes over silently; the person decides when to restart.
 */

import { setNextBootMessage } from '@/utils/boot-message'
import { clearStaleReload, isInReloadLoop, trackReload } from '@/utils/reload-guard'
import { BOOT_FLAG_KEY } from '@atom63/os63'
import { toast } from 'sonner'

interface BuildManifest {
  buildHash: string
  version: string
}

const FIRST_CHECK_DELAY = 2000
const CHECK_INTERVAL = 5 * 60 * 1000
const FETCH_TIMEOUT = 10_000
const KNOWN_HASH_KEY = 'os63:known-build-hash'
const DESKTOP_VERSION_KEY = 'os63:desktop-version'

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${path}?t=${Date.now()}`, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(FETCH_TIMEOUT),
    })
    return response.ok ? ((await response.json()) as T) : null
  } catch {
    // Offline, or the file does not exist and the app shell answered. The next check tries again.
    return null
  }
}

/** Remember a value and say what was there before: undefined when storage is unavailable. */
function swapStored(key: string, value: string): string | null | undefined {
  try {
    const previous = localStorage.getItem(key)
    localStorage.setItem(key, value)
    return previous
  } catch {
    return undefined
  }
}

async function activateWaitingWorker({ lookForNewer = false } = {}): Promise<void> {
  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    registration?.waiting?.postMessage({ type: 'SKIP_WAITING' })
    if (lookForNewer) await registration?.update()
  } catch {
    // best-effort
  }
}

async function clearRuntimeCaches(): Promise<void> {
  try {
    const names = await caches.keys()
    await Promise.all(
      names.filter(name => !name.startsWith('workbox-precache')).map(name => caches.delete(name))
    )
  } catch {
    // best-effort
  }
}

async function reboot(version: string): Promise<void> {
  if (isInReloadLoop()) return
  trackReload()
  sessionStorage.setItem(BOOT_FLAG_KEY, 'reboot')
  setNextBootMessage(`Updating to OS63 v${version}`)
  // No look for a newer worker here: that is a download, and the reboot must not wait on the network.
  await activateWaitingWorker()

  const url = new URL(window.location.href)
  url.searchParams.set('_cb', Date.now().toString())
  window.location.href = url.toString()
}

async function checkBuild(): Promise<void> {
  const latest = await fetchJson<BuildManifest>('/build-manifest.json')
  if (!latest) return

  // Stored before the reboot, so one build can never ask for a reboot twice.
  const known = swapStored(KNOWN_HASH_KEY, latest.buildHash)
  if (!known || known === latest.buildHash) return

  await clearRuntimeCaches()
  await activateWaitingWorker({ lookForNewer: true })
  toast.success(`Updated to OS63 v${latest.version} (${latest.buildHash.slice(0, 7)})`, {
    id: 'app-update',
    duration: Number.POSITIVE_INFINITY,
    action: { label: 'Reboot', onClick: () => void reboot(latest.version) },
  })
}

/** The downloadable app: only builds that ship a version.json announce it. */
async function checkDesktopApp(): Promise<void> {
  const latest = await fetchJson<{ desktopVersion: string | null }>('/version.json')
  if (!latest?.desktopVersion) return

  const known = swapStored(DESKTOP_VERSION_KEY, latest.desktopVersion)
  if (known === undefined || known === latest.desktopVersion) return

  toast.info(
    known
      ? `OS63 ${latest.desktopVersion} for desktop is available`
      : 'OS63 is available as a desktop app',
    {
      id: 'desktop-update',
      duration: Number.POSITIVE_INFINITY,
      action: {
        label: 'Download',
        onClick: () => {
          window.open('https://github.com/ATOM63/os63/releases/latest', '_blank')
        },
      },
    }
  )
}

function removeCacheBuster(): void {
  const url = new URL(window.location.href)
  if (!url.searchParams.has('_cb')) return
  url.searchParams.delete('_cb')
  // Clean URL without triggering router — replaceState is not routing,
  // it's cache-buster cleanup after a successful update reload.
  history.replaceState({}, '', url.toString())
  clearStaleReload()
}

/** Check shortly after start, then every few minutes while the page is visible. Returns a stop. */
export function startUpdateChecks(): () => void {
  removeCacheBuster()

  let timer: ReturnType<typeof setTimeout> | undefined
  let nextCheckAt = Date.now() + FIRST_CHECK_DELAY

  const schedule = () => {
    clearTimeout(timer)
    if (document.hidden) return
    timer = setTimeout(
      () => {
        nextCheckAt = Date.now() + CHECK_INTERVAL
        schedule()
        if (!isInReloadLoop()) void checkBuild()
        void checkDesktopApp()
      },
      Math.max(0, nextCheckAt - Date.now())
    )
  }

  document.addEventListener('visibilitychange', schedule)
  schedule()

  return () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', schedule)
  }
}

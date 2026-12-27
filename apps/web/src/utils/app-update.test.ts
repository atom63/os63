import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { startUpdateChecks } from './app-update'

const { info, success } = vi.hoisted(() => ({ info: vi.fn(), success: vi.fn() }))
vi.mock('sonner', () => ({ toast: { info, success } }))

let stop: () => void
let files: Record<string, unknown>
const requested: string[] = []

/** The production host answers a missing file with the app shell, not a 404. */
const respond = (url: string) => {
  const path = url.split('?')[0]
  requested.push(path)
  return Promise.resolve(
    new Response(path in files ? JSON.stringify(files[path]) : '<!doctype html>')
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', vi.fn(respond))
  localStorage.clear()
  sessionStorage.clear()
  requested.length = 0
  files = { '/build-manifest.json': { buildHash: 'aaaaaaaaaa', version: '1.0.0' } }
  stop = startUpdateChecks()
})

afterEach(() => {
  stop()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

// The first run used to download 31 wallpapers, avatars and sounds, most of them long gone from the
// site, behind an "Updating wallpapers" toast.
it('asks only for the two version files, and says nothing on a first visit', async () => {
  await vi.advanceTimersByTimeAsync(2000)
  expect(requested).toEqual(['/build-manifest.json', '/version.json'])
  expect(success).not.toHaveBeenCalled()
  expect(info).not.toHaveBeenCalled()
})

it('offers a reboot once when a newer build is live', async () => {
  await vi.advanceTimersByTimeAsync(2000)
  files['/build-manifest.json'] = { buildHash: 'bbbbbbbbbb', version: '1.1.0' }
  await vi.advanceTimersByTimeAsync(15 * 60 * 1000)

  expect(success).toHaveBeenCalledTimes(1)
  expect(success).toHaveBeenCalledWith(
    'Updated to OS63 v1.1.0 (bbbbbbb)',
    expect.objectContaining({ action: expect.objectContaining({ label: 'Reboot' }) })
  )
})

it('reboots without waiting on the network', async () => {
  const update = vi.fn(() => Promise.resolve())
  const postMessage = vi.fn()
  vi.stubGlobal('navigator', {
    serviceWorker: { getRegistration: () => Promise.resolve({ update, waiting: { postMessage } }) },
  })
  await vi.advanceTimersByTimeAsync(2000)
  files['/build-manifest.json'] = { buildHash: 'bbbbbbbbbb', version: '1.1.0' }
  await vi.advanceTimersByTimeAsync(5 * 60 * 1000)
  expect(update).toHaveBeenCalledTimes(1)
  postMessage.mockClear()

  const [, options] = success.mock.calls[0] as [string, { action: { onClick: () => void } }]
  options.action.onClick()
  await vi.advanceTimersByTimeAsync(0)
  expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
  expect(update).toHaveBeenCalledTimes(1)
})

it('announces the desktop app when the build ships one', async () => {
  files['/version.json'] = { desktopVersion: '2.0.0' }
  await vi.advanceTimersByTimeAsync(2000)
  expect(info).toHaveBeenCalledWith('OS63 is available as a desktop app', expect.anything())
})

it('stops checking after it is told to', async () => {
  stop()
  await vi.advanceTimersByTimeAsync(60 * 60 * 1000)
  expect(requested).toEqual([])
})

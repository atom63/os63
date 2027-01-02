import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

// Opens an app from the Apps panel and more windows of it with its New Window shortcut, then the window overview,
// and holds what the page costs to a budget. The app must have that command when windows > 1.
const targetUrl = process.env.OS63_PERF_URL ?? 'http://localhost:6300/'
const appName = process.env.OS63_PERF_APP ?? 'Finder'
const windowCount = Number(process.env.OS63_PERF_WINDOWS ?? 8)
const viewportWidth = Number(process.env.OS63_PERF_VIEWPORT_WIDTH ?? 1440)
const viewportHeight = Number(process.env.OS63_PERF_VIEWPORT_HEIGHT ?? 960)
// The shell's own, however many windows are open: the last one reads the wallpaper under the menu bar again. One a
// window goes far past it.
const maxResizeRegistrations = Number(process.env.OS63_PERF_MAX_RESIZE_LISTENERS ?? 7)
const maxElements = Number(process.env.OS63_PERF_MAX_ELEMENTS ?? 3900)
const maxHeapMb = Number(process.env.OS63_PERF_MAX_HEAP_MB ?? 120)
const maxLaunchDurationMs = Number(process.env.OS63_PERF_MAX_LAUNCH_MS ?? 5000)
const maxOverviewFrameGapMs = Number(process.env.OS63_PERF_MAX_FRAME_GAP_MS ?? 120)
const systemChromePath = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true })
  } catch (error) {
    if (existsSync(systemChromePath)) {
      return chromium.launch({ executablePath: systemChromePath, headless: true })
    }
    throw error
  }
}

const problems = []
function assertMetric(condition, message) {
  if (!condition) problems.push(message)
}

const browser = await launchBrowser()
try {
  const page = await browser.newPage({
    deviceScaleFactor: 1,
    viewport: { width: viewportWidth, height: viewportHeight },
  })

  await page.addInitScript(() => {
    const originalAdd = EventTarget.prototype.addEventListener
    const originalRemove = EventTarget.prototype.removeEventListener
    const active = new Map()
    let nextId = 1
    const ids = new WeakMap()
    const getId = listener => {
      if (typeof listener !== 'function' && (typeof listener !== 'object' || listener === null)) {
        return 'unknown'
      }
      if (!ids.has(listener)) {
        ids.set(listener, nextId)
        nextId += 1
      }
      return ids.get(listener)
    }
    const keyFor = (target, type, listener) => {
      const targetName = target === window ? 'window' : 'visualViewport'
      return `${targetName}:${type}:${getId(listener)}`
    }
    // React registers every event, resize included, on its root and on each portal container. Those
    // elements never receive it, so only listeners on the viewport cost anything.
    const isViewport = target => target === window || target === window.visualViewport
    window.__os63PerfProbe = { active }
    EventTarget.prototype.addEventListener = function patchedAdd(type, listener, options) {
      if (type === 'resize' && isViewport(this)) {
        const key = keyFor(this, type, listener)
        active.set(key, (active.get(key) || 0) + 1)
      }
      return originalAdd.call(this, type, listener, options)
    }
    EventTarget.prototype.removeEventListener = function patchedRemove(type, listener, options) {
      if (type === 'resize' && isViewport(this)) {
        const key = keyFor(this, type, listener)
        const next = (active.get(key) || 0) - 1
        if (next > 0) {
          active.set(key, next)
        } else {
          active.delete(key)
        }
      }
      return originalRemove.call(this, type, listener, options)
    }
  })

  // Weather, fonts and remote icons change what the page holds from one run to the next, so the page gets
  // nothing but its own files.
  const { host } = new URL(targetUrl)
  await page.route(
    url => url.host !== host,
    route => route.abort()
  )

  await page.goto(targetUrl, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.mouse.click(viewportWidth / 2, viewportHeight / 2)
  await page.waitForTimeout(900)

  const frames = page.locator('[data-window-frame]')
  const openApps = page.getByRole('button', { name: 'Open Apps' })
  const appTile = page
    .locator('[data-slot="os-app-center-app"]')
    .filter({ has: page.getByText(appName, { exact: true }) })
    .first()

  let launchDurationMs = 0
  for (let index = 0; index < windowCount; index += 1) {
    const isFirst = index === 0
    if (isFirst) {
      await openApps.click()
      await appTile.waitFor()
    }
    // The panel animates in; only the time from the press to the new window counts.
    const launchStartedAt = performance.now()
    if (isFirst) await appTile.click()
    else await page.keyboard.press('ControlOrMeta+n')
    await frames.nth(index).waitFor()
    launchDurationMs += performance.now() - launchStartedAt
    if (isFirst) await appTile.waitFor({ state: 'hidden' })
    // The new window takes the shortcut once its app is there.
    await frames.nth(index).locator('[role="listbox"], [role="grid"]').first().waitFor()
  }
  launchDurationMs = Math.round(launchDurationMs)

  await page.waitForTimeout(400)

  await page.keyboard.press('F3')
  await page.waitForTimeout(300)

  const frameStats = await page.evaluate(
    () =>
      new Promise(resolve => {
        const frameGaps = []
        let previousFrameTime = performance.now()
        let sampledFrames = 0
        const targetFrames = 30

        const sampleFrame = frameTime => {
          frameGaps.push(frameTime - previousFrameTime)
          previousFrameTime = frameTime
          sampledFrames += 1

          if (sampledFrames >= targetFrames) {
            const totalGap = frameGaps.reduce((sum, gap) => sum + gap, 0)
            resolve({
              averageFrameGapMs: Math.round(totalGap / frameGaps.length),
              maxFrameGapMs: Math.round(Math.max(...frameGaps)),
              sampledFrames,
            })
            return
          }

          requestAnimationFrame(sampleFrame)
        }

        requestAnimationFrame(sampleFrame)
      })
  )

  await page.waitForTimeout(400)

  const metrics = await page.evaluate(() => {
    const entries = Array.from(window.__os63PerfProbe.active.entries()).map(([key, count]) => ({
      key,
      count,
    }))
    const resizeEntries = entries.filter(entry => entry.key.includes(':resize:'))
    const memory = performance.memory
      ? Math.round(performance.memory.usedJSHeapSize / 1024 / 1024)
      : null
    const body = document.body.getBoundingClientRect()

    return {
      bodyOverflow: body.width > window.innerWidth + 1,
      buttons: document.querySelectorAll('button').length,
      elements: document.querySelectorAll('*').length,
      frames: document.querySelectorAll('[data-window-frame]').length,
      heapMb: memory,
      overviewOpen: document.querySelector('[data-slot="window-overview"]') !== null,
      resizeRegistrations: resizeEntries.reduce((sum, entry) => sum + entry.count, 0),
      viewport: {
        height: window.innerHeight,
        width: window.innerWidth,
      },
    }
  })
  metrics.launchDurationMs = launchDurationMs
  metrics.overviewAverageFrameGapMs = frameStats.averageFrameGapMs
  metrics.overviewMaxFrameGapMs = frameStats.maxFrameGapMs
  metrics.overviewSampledFrames = frameStats.sampledFrames
  console.log(JSON.stringify(metrics, null, 2))

  assertMetric(
    metrics.frames === windowCount,
    `Expected ${windowCount} window frames, found ${metrics.frames}.`
  )
  assertMetric(metrics.overviewOpen, 'Window overview did not open.')
  assertMetric(!metrics.bodyOverflow, 'Body overflowed horizontally under window stress.')
  assertMetric(
    metrics.launchDurationMs <= maxLaunchDurationMs,
    `Launching ${windowCount} windows took ${metrics.launchDurationMs} ms, exceeding ${maxLaunchDurationMs} ms.`
  )
  assertMetric(
    metrics.overviewMaxFrameGapMs <= maxOverviewFrameGapMs,
    `Overview max frame gap ${metrics.overviewMaxFrameGapMs} ms exceeded ${maxOverviewFrameGapMs} ms.`
  )
  assertMetric(
    metrics.resizeRegistrations <= maxResizeRegistrations,
    `Resize listener registrations ${metrics.resizeRegistrations} exceeded ${maxResizeRegistrations}.`
  )
  assertMetric(
    metrics.elements <= maxElements,
    `DOM element count ${metrics.elements} exceeded ${maxElements}.`
  )
  if (metrics.heapMb !== null) {
    assertMetric(metrics.heapMb <= maxHeapMb, `Heap ${metrics.heapMb} MB exceeded ${maxHeapMb} MB.`)
  }
} finally {
  await browser.close()
}

// All of them at once: a run that stops at the first one hides the next until tomorrow.
if (problems.length > 0) {
  console.error(`Over budget or broken:\n${problems.map(line => `- ${line}`).join('\n')}`)
  process.exitCode = 1
}

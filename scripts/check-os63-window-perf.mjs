import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const targetUrl = process.env.OS63_PERF_URL ?? 'http://localhost:6300/app-center'
const appButtonName = process.env.OS63_PERF_APP_BUTTON ?? 'Open Paint'
const appSlot = process.env.OS63_PERF_APP_SLOT ?? 'paint-app'
const windowCount = Number(process.env.OS63_PERF_WINDOWS ?? 8)
const expectedAppInstances = Number(process.env.OS63_PERF_EXPECT_APP_INSTANCES ?? windowCount)
const expectedFrames = Number(process.env.OS63_PERF_EXPECT_FRAMES ?? expectedAppInstances + 1)
const viewportWidth = Number(process.env.OS63_PERF_VIEWPORT_WIDTH ?? 1440)
const viewportHeight = Number(process.env.OS63_PERF_VIEWPORT_HEIGHT ?? 960)
const maxResizeRegistrations = Number(process.env.OS63_PERF_MAX_RESIZE_LISTENERS ?? 10)
const maxElements = Number(process.env.OS63_PERF_MAX_ELEMENTS ?? 3000)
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

function assertMetric(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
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
      const targetName =
        target === window
          ? 'window'
          : target === window.visualViewport
            ? 'visualViewport'
            : target.constructor?.name || 'unknown'
      return `${targetName}:${type}:${getId(listener)}`
    }
    window.__os63PerfProbe = { active }
    EventTarget.prototype.addEventListener = function patchedAdd(type, listener, options) {
      if (type === 'resize') {
        const key = keyFor(this, type, listener)
        active.set(key, (active.get(key) || 0) + 1)
      }
      return originalAdd.call(this, type, listener, options)
    }
    EventTarget.prototype.removeEventListener = function patchedRemove(type, listener, options) {
      if (type === 'resize') {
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

  await page.goto(targetUrl, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)
  await page.mouse.click(viewportWidth / 2, viewportHeight / 2)
  await page.waitForTimeout(900)

  const launchStartedAt = performance.now()
  for (let index = 0; index < windowCount; index += 1) {
    await page.getByRole('button', { name: appButtonName }).first().click()
    await page.waitForTimeout(120)
  }
  const launchDurationMs = Math.round(performance.now() - launchStartedAt)

  await page.waitForTimeout(400)
  const appInstancesBeforeOverview = await page.evaluate(
    slot => document.querySelectorAll(`[data-slot="${slot}"]`).length,
    appSlot
  )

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

  const metrics = await page.evaluate(slot => {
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
      overviewOpen: document.querySelector('[aria-label="Close window overview"]') !== null,
      appInstances: document.querySelectorAll(`[data-slot="${slot}"]`).length,
      paintCells: document.querySelectorAll('[aria-label^="Paint cell"]').length,
      resizeRegistrations: resizeEntries.reduce((sum, entry) => sum + entry.count, 0),
      viewport: {
        height: window.innerHeight,
        width: window.innerWidth,
      },
    }
  }, appSlot)
  metrics.appInstancesBeforeOverview = appInstancesBeforeOverview
  metrics.launchDurationMs = launchDurationMs
  metrics.overviewAverageFrameGapMs = frameStats.averageFrameGapMs
  metrics.overviewMaxFrameGapMs = frameStats.maxFrameGapMs
  metrics.overviewSampledFrames = frameStats.sampledFrames

  assertMetric(
    Math.max(metrics.appInstances, metrics.appInstancesBeforeOverview) === expectedAppInstances,
    `Expected ${expectedAppInstances} ${appSlot} windows.`
  )
  assertMetric(metrics.frames === expectedFrames, `Expected ${expectedFrames} window frames.`)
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

  console.log(JSON.stringify(metrics, null, 2))
} finally {
  await browser.close()
}

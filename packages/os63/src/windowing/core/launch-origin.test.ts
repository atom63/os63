import { afterEach, describe, expect, it } from 'vitest'
import { getAppLaunchOrigin } from './launch-origin'

function addLauncher({
  appId,
  height,
  source,
  width,
  x,
  y,
}: {
  appId: string
  height: number
  source: string
  width: number
  x: number
  y: number
}) {
  const element = document.createElement('button')
  element.dataset.launchOriginAppId = appId
  element.dataset.launchOriginSource = source
  element.getBoundingClientRect = () =>
    ({
      bottom: y + height,
      height,
      left: x,
      right: x + width,
      toJSON: () => ({}),
      top: y,
      width,
      x,
      y,
    }) as DOMRect
  document.body.append(element)
}

describe('launch origin lookup', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('prefers the taskbar launcher over duplicate desktop icons', () => {
    addLauncher({ appId: 'settings', height: 40, source: 'desktop', width: 40, x: 10, y: 20 })
    addLauncher({ appId: 'settings', height: 50, source: 'taskbar', width: 50, x: 100, y: 200 })

    const origin = getAppLaunchOrigin('settings', ['taskbar'])

    expect(origin).toMatchObject({
      height: 50,
      source: 'taskbar',
      width: 50,
      x: 100,
      y: 200,
    })
  })

  it('can still resolve app-center origins for explicit app-center policies', () => {
    addLauncher({ appId: 'notes', height: 64, source: 'app-center', width: 64, x: 24, y: 48 })

    const origin = getAppLaunchOrigin('notes', ['app-center'])

    expect(origin).toMatchObject({
      height: 64,
      source: 'app-center',
      width: 64,
      x: 24,
      y: 48,
    })
  })

  it('returns undefined when the requested launcher source is not visible', () => {
    addLauncher({ appId: 'finder', height: 48, source: 'desktop', width: 48, x: 12, y: 16 })

    expect(getAppLaunchOrigin('finder', ['taskbar'])).toBeUndefined()
  })
})

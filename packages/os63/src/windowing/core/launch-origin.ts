import type { LaunchOriginRect } from './types'

export type LaunchOriginSource = NonNullable<LaunchOriginRect['source']>

export function getElementLaunchOrigin(
  element: Element | null,
  source: LaunchOriginSource
): LaunchOriginRect | undefined {
  if (!element) {
    return undefined
  }

  const rect = element.getBoundingClientRect()

  return {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    source,
  }
}

export function getAppLaunchOrigin(
  appId: string,
  preferredSources?: LaunchOriginSource[]
): LaunchOriginRect | undefined {
  if (typeof document === 'undefined') {
    return undefined
  }

  const escapedAppId =
    typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(appId)
      : appId.replace(/["\\]/g, '\\$&')

  const sources = preferredSources ?? ['taskbar', 'dock', 'desktop', 'app-center', 'system']

  for (const source of sources) {
    const element = document.querySelector(
      `[data-launch-origin-app-id="${escapedAppId}"][data-launch-origin-source="${source}"]`
    )
    const origin = getElementLaunchOrigin(element, source)
    if (origin) {
      return origin
    }
  }

  if (preferredSources) {
    return undefined
  }

  const element = document.querySelector(`[data-launch-origin-app-id="${escapedAppId}"]`)
  return getElementLaunchOrigin(element, 'system')
}

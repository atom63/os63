import { describe, expect, it } from 'vitest'
import { getLauncherFlyoutLayout } from './panel-layout'

describe('getLauncherFlyoutLayout', () => {
  it('centers the menu-bar notification panel at narrow viewport widths', () => {
    const layout = getLauncherFlyoutLayout('menu-bar')

    expect(layout.notificationContentClassName).toContain('me-4 sm:me-3')
    expect(layout.notificationContentClassName).toContain('w-[min(24rem,calc(100vw-2rem))]')
  })
})

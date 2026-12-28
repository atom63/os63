import { describe, expect, it } from 'vitest'
import { getLauncherFlyoutLayout } from './panel-layout'

describe('getLauncherFlyoutLayout', () => {
  it('centers the menu-bar widgets panel at narrow viewport widths', () => {
    const layout = getLauncherFlyoutLayout('menu-bar')

    expect(layout.widgetsContentClassName).toContain('me-4 sm:me-3')
    expect(layout.widgetsContentClassName).toContain('w-[min(24rem,calc(100vw-2rem))]')
  })
})

export type LauncherFlyoutAnchor = 'menu-bar' | 'taskbar'

const MENU_BAR_PANEL_TOP_OFFSET = 'mt-[calc(var(--os-menu-bar-height,40px)+0.75rem)]' as const
const MENU_BAR_PANEL_BOTTOM_OFFSET = 'mb-[calc(var(--os-launcher-height,3rem)+0.75rem)]' as const

export function getLauncherFlyoutLayout(anchor: LauncherFlyoutAnchor = 'taskbar') {
  if (anchor === 'menu-bar') {
    return {
      chromeInset: 'menu-bar-top' as const,
      layerClassName: 'items-start justify-end',
      notificationContentClassName: `me-4 sm:me-3 ${MENU_BAR_PANEL_TOP_OFFSET} ${MENU_BAR_PANEL_BOTTOM_OFFSET} w-[min(24rem,calc(100vw-2rem))] overflow-hidden p-0`,
      quickSettingsAnimation: 'fade' as const,
      quickSettingsContentClassName: `me-3 ${MENU_BAR_PANEL_TOP_OFFSET} ${MENU_BAR_PANEL_BOTTOM_OFFSET} w-[min(22rem,calc(100vw-2rem))] p-4`,
      quickSettingsDirection: 'right' as const,
    }
  }

  return {
    chromeInset: 'launcher-bottom' as const,
    layerClassName: 'items-end justify-end',
    notificationContentClassName:
      'me-3 mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] w-[min(24rem,calc(100vw-2rem))] overflow-hidden p-0',
    quickSettingsAnimation: 'slide' as const,
    quickSettingsContentClassName:
      'me-3 mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] w-[min(22rem,calc(100vw-2rem))] p-4',
    quickSettingsDirection: 'bottom' as const,
  }
}

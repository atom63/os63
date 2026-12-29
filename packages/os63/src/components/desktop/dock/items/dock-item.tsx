import type { IconName } from '@atom63/icons/icons'
import { animate, useReducedMotion } from 'motion/react'
import { memo, useRef } from 'react'
import { useDockSettings } from '../../../../stores/dock-store'
import {
  getElementLaunchOrigin,
  useLauncherAppState,
  useWindowManager,
} from '../../../../windowing'
import { getDockRunningAppClickAction } from '../behavior'
import { DockMenu } from '../dock-menu'
import { useLauncher } from '../launcher-context'
import { getTopAppWindowEntry } from '../utils'
import { DockIndicator } from './dock-indicator'
import { getDockItemMenu, showWindow } from './dock-item-menu'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

/** The icon jumps once, and lands with a small second hop. */
function bounce(icon: Element, height: number): void {
  animate(
    icon,
    { y: [0, -height, 0, -height / 6, 0] },
    {
      duration: 0.75,
      ease: ['easeOut', 'easeIn', 'easeOut', 'easeIn'],
      times: [0, 0.35, 0.7, 0.85, 1],
    }
  )
}

function DockItemComponent({ appId }: { appId: string }) {
  const appState = useLauncherAppState(appId)
  const { behavior, isMobile, itemSize } = useLauncher()
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const prefersReducedMotion = useReducedMotion()
  const animatesOpening = useDockSettings(state => state.animatesOpening)
  const showsIndicators = useDockSettings(state => state.showsIndicators)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const isTaskbar = behavior.variant === 'taskbar'

  const prefetchApp = () => appState?.prefetch?.()
  const getLaunchOrigin = () => getElementLaunchOrigin(buttonRef.current, behavior.variant)

  const launch = () => {
    useWindowManager.getState().launchApp(appId, {}, { launchOrigin: getLaunchOrigin() })
    const icon = buttonRef.current?.querySelector('[data-slot="os-launcher-icon"]')
    if (icon && !isTaskbar && animatesOpening && !prefersReducedMotion) bounce(icon, itemSize * 0.4)
  }

  const handleClick = useOverviewLauncherAction((event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    const state = useWindowManager.getState()
    // On a phone, the icon of the app in front leads back to the home screen.
    if (isMobile && appState?.isFocused && !isOverviewOpen) {
      state.focusDesktop()
      return
    }
    const [windowId, window] = getTopAppWindowEntry([...state.windows], appId) ?? []
    const action = getDockRunningAppClickAction({
      clickRunningApp: behavior.clickRunningApp,
      isFocused: windowId === state.focusedWindowId,
      state: window?.state,
    })
    if (!windowId || action === 'launch') launch()
    else if (action === 'minimize') state.minimizeWindow(windowId)
    else showWindow(windowId)
  })

  if (!appState) return null

  return (
    <DockMenu
      getItems={() =>
        getDockItemMenu({ appId, getLaunchOrigin, launch, variant: behavior.variant })
      }
    >
      <LauncherItemButton
        aria-label={appState.name}
        data-focused={appState.isFocused ? '' : undefined}
        data-launch-origin-app-id={appId}
        data-launch-origin-source={behavior.variant}
        data-launcher-item-grouping={behavior.itemGrouping}
        data-minimized={appState.isMinimized ? '' : undefined}
        data-pinned={appState.isPinned ? '' : undefined}
        data-running={appState.isRunning ? '' : undefined}
        data-slot="os-launcher-item"
        onClick={handleClick}
        onFocus={prefetchApp}
        onPointerDown={prefetchApp}
        onPointerEnter={prefetchApp}
        ref={buttonRef}
      >
        <LauncherItemIconStack
          appId={appId}
          iconName={(typeof appState.icon === 'string' ? appState.icon : 'appWindow') as IconName}
          indicator={
            (isTaskbar || showsIndicators) && (
              <DockIndicator
                isFocused={appState.isFocused}
                isMinimized={appState.isMinimized}
                isRunning={appState.isRunning}
              />
            )
          }
          label={appState.name}
        />
      </LauncherItemButton>
    </DockMenu>
  )
}

export const DockItem = memo(DockItemComponent)

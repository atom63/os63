/**
 * App Icon
 * Simple app launcher icon for the desktop
 */

import type { IconName } from '@atom63/icons/icons'
import { APP_ICON_ASSETS } from '../../../../theme-assets'
import { useRef, useState } from 'react'
import { useOs63 } from '../../../../provider'
import type { LaunchOriginRect } from '../../../../windowing'
import { getElementLaunchOrigin, useWindowManager } from '../../../../windowing'
import { AppIconPlate } from './app-icon-plate'
import { AppIconRealistic } from './app-icon-realistic'
import { IconBase } from './icon-base'
import { getAppIconTheme } from './icon-themes'

interface AppIconProps {
  /** App ID to launch */
  appId: string
  /** Whether this icon is being dragged */
  isDragging?: boolean
  /** Whether this icon is selected */
  isSelected: boolean
  /** Callback when icon is clicked (for selection) */
  onClick: () => void
  /** Callback when icon is double-clicked (for opening) */
  onOpen: (launchOrigin?: LaunchOriginRect) => void
}

export function AppIcon({ appId, isSelected, isDragging = false, onClick, onOpen }: AppIconProps) {
  const { getApp } = useWindowManager()
  const app = getApp(appId)

  const [isOpening, setIsOpening] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const lastClickTime = useRef<number>(0)
  const lastTapTime = useRef<number>(0)
  const { iconTheme = 'color' } = useOs63()

  if (!app) {
    return null
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()

    const currentTime = Date.now()
    const timeSinceLastClick = currentTime - lastClickTime.current

    // Double-click detection: within 400ms
    if (timeSinceLastClick < 400) {
      setIsOpening(true)
      onOpen(getElementLaunchOrigin(buttonRef.current, 'desktop'))
      setTimeout(() => setIsOpening(false), 300)
      lastClickTime.current = 0
    } else {
      // Single click - select
      onClick()
      lastClickTime.current = currentTime
    }
  }

  // Handle mobile double-tap
  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const currentTime = Date.now()
    const timeDiff = currentTime - lastTapTime.current

    // Double-tap detection: within 500ms (mobile-friendly)
    if (timeDiff < 500) {
      setIsOpening(true)
      onOpen(getElementLaunchOrigin(buttonRef.current, 'desktop'))
      setTimeout(() => setIsOpening(false), 300)
      lastTapTime.current = 0
    } else {
      // Single tap - select
      onClick()
      lastTapTime.current = currentTime
    }
  }

  const isRealistic = iconTheme === 'realistic'
  const hasRealisticAsset = isRealistic && !!APP_ICON_ASSETS[appId]
  const effectiveMode = isRealistic && !hasRealisticAsset ? 'color' : iconTheme
  const theme = !hasRealisticAsset ? getAppIconTheme(appId, effectiveMode) : undefined

  return (
    <button
      className="cursor-default focus:outline-none"
      data-launch-origin-app-id={appId}
      data-launch-origin-source="desktop"
      onClick={handleClick}
      onTouchEnd={handleTouchEnd}
      ref={buttonRef}
      type="button"
    >
      <IconBase
        isDragging={isDragging}
        isOpening={isOpening}
        isSelected={isSelected}
        label={app.name}
      >
        {hasRealisticAsset ? (
          <AppIconRealistic appId={appId} className="size-full" />
        ) : (
          <AppIconPlate
            className="size-full rounded-lg"
            gradient={theme?.gradient}
            iconColor={theme?.iconColor}
            iconName={app.icon as IconName}
          />
        )}
      </IconBase>
    </button>
  )
}

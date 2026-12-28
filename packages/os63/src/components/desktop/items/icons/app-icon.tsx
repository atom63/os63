/**
 * App Icon
 * Simple app launcher icon for the desktop
 */

import type { IconName } from '@atom63/icons/icons'
import { useRef, useState } from 'react'
import type { LaunchOriginRect } from '../../../../windowing'
import { getElementLaunchOrigin, useWindowManager } from '../../../../windowing'
import { AppPicture } from './app-picture'
import { IconBase } from './icon-base'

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
        <AppPicture appId={appId} iconName={app.icon as IconName} plateClassName="rounded-lg" />
      </IconBase>
    </button>
  )
}

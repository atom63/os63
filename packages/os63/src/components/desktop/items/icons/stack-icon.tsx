/**
 * Stack Icon
 * Thumbnail stack with visual depth effect for content-rich apps
 */

import { useRef, useState } from 'react'
import { cn } from '../../../../core/cn'
import type { LaunchOriginRect } from '../../../../windowing'
import { getElementLaunchOrigin } from '../../../../windowing'
import { IconBase } from './icon-base'

interface StackIconProps {
  /** Whether this icon is being dragged */
  isDragging?: boolean
  /** Whether this icon is selected */
  isSelected: boolean
  /** Label displayed below the stack */
  label: string
  /** Callback when icon is clicked (for selection) */
  onClick: () => void
  /** Callback when icon is double-clicked (for opening) */
  onOpen: (launchOrigin?: LaunchOriginRect) => void
  /** Array of thumbnail image URLs (2-3 recommended) */
  thumbnails: string[]
}

export function StackIcon({
  label,
  thumbnails,
  isSelected,
  isDragging = false,
  onClick,
  onOpen,
}: StackIconProps) {
  const [isOpening, setIsOpening] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const lastClickTime = useRef<number>(0)
  const lastTapTime = useRef<number>(0)

  // Take up to 3 thumbnails for the stack
  const stackThumbnails = thumbnails.slice(0, 3)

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
      onClick={handleClick}
      onTouchEnd={handleTouchEnd}
      ref={buttonRef}
      type="button"
    >
      <IconBase isDragging={isDragging} isOpening={isOpening} isSelected={isSelected} label={label}>
        <div className="group relative flex size-full items-center justify-center">
          {/* Stack of thumbnails with rotation and offset */}
          <div className="relative size-11">
            {stackThumbnails.map((thumb, index) => {
              // Calculate rotation and offset for each layer
              // Bottom layer: most rotated, back
              // Top layer: no rotation, front
              const layerIndex = stackThumbnails.length - 1 - index
              const rotation = layerIndex * 8 // 0°, 8°, 16°
              const offsetX = layerIndex * 2 // 0px, 2px, 4px
              const offsetY = layerIndex * -2 // 0px, -2px, -4px
              const zIndex = index + 1

              return (
                <div
                  className={cn(
                    'shadow-elevation-1 absolute inset-0 overflow-hidden rounded-sm',
                    'duration-normal transition-transform',
                    'group-hover:scale-105'
                  )}
                  key={thumb}
                  style={{
                    transform: `rotate(${rotation}deg) translate(${offsetX}px, ${offsetY}px)`,
                    zIndex,
                  }}
                >
                  <img
                    alt={`${label} preview ${index + 1}`}
                    className="size-full object-cover"
                    src={thumb}
                  />
                </div>
              )
            })}
          </div>
        </div>
      </IconBase>
    </button>
  )
}

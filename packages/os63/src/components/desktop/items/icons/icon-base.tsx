/**
 * Icon Base
 * Shared styling and behavior for desktop icons
 */

import type { ReactNode } from 'react'
import { cn } from '../../../../core/cn'

interface IconBaseProps {
  /** Icon content (the actual icon graphic) */
  children: ReactNode
  /** Additional className for the container */
  className?: string
  /** Whether this icon is currently being dragged */
  isDragging?: boolean
  /** Whether this icon is in the process of opening */
  isOpening?: boolean
  /** Whether this icon is currently selected */
  isSelected: boolean
  /** Icon label displayed below the icon */
  label: string
  /** Replaces the label while the name is being edited */
  nameField?: ReactNode
}

/**
 * Base wrapper for desktop icons
 * Provides consistent styling for selection, drag, and opening states
 */
export function IconBase({
  label,
  isSelected,
  isDragging = false,
  isOpening = false,
  children,
  className,
  nameField,
}: IconBaseProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-1',
        'size-22.5', // Match DESKTOP_GRID square cell size
        isDragging && 'opacity-50',
        className
      )}
    >
      {/* Icon Container with macOS-style backplate */}
      <div
        className={cn(
          'duration-fast relative size-14 shrink-0 rounded-lg p-1.5 transition-all',
          isOpening && 'scale-95 opacity-60',
          isSelected ? 'bg-accent' : 'hover:bg-accent'
        )}
      >
        {children}
      </div>

      {/* Label: it lies on the wallpaper, so it reads on any picture */}
      {nameField ?? (
        <span
          className={cn(
            'max-w-full truncate rounded-sm px-1 text-center text-xs font-medium transition-colors',
            isSelected
              ? 'bg-primary text-primary-foreground'
              : 'text-on-media-foreground text-shadow-on-media'
          )}
        >
          {label}
        </span>
      )}
    </div>
  )
}

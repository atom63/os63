/**
 * Reusable Window Toolbar Component
 * Provides a standardized toolbar layout with left/middle/right sections
 */

import { ButtonGroup } from '@atom63/ui-react'
import type React from 'react'
import { memo } from 'react'
import { cn } from '../../core/cn'

interface WindowToolbarProps {
  className?: string
  left?: React.ReactNode
  middle?: React.ReactNode
  right?: React.ReactNode
}

type ToolbarButtonGroupProps = React.ComponentProps<'div'> & {
  size?: React.ComponentProps<typeof ButtonGroup>['size']
}

function ToolbarButtonGroup({ className, size = 'icon-sm', ...props }: ToolbarButtonGroupProps) {
  return <ButtonGroup className={className} size={size} {...props} />
}

const WindowToolbarComponent = ({ left, middle, right, className }: WindowToolbarProps) => {
  const hasLeft = left != null
  const hasMiddle = middle != null
  const hasRight = right != null

  return (
    <div
      className={cn(
        'z-sticky relative flex h-11 shrink-0 items-center justify-between gap-2 [border-bottom-width:1px] [border-bottom-style:solid] px-3',
        // It lies on the window's ground, like every bar, with the window's one line under it.
        '[border-color:var(--a63-border-subtle)] [color:var(--a63-text-primary)]',
        className
      )}
      data-slot="window-toolbar"
    >
      {/* Left Section */}
      {hasLeft ? <div className="flex shrink-0 items-center gap-2">{left}</div> : null}

      {/* Middle Section - flexible, can overflow */}
      {hasMiddle ? <div className="min-w-0 flex-1 items-center">{middle}</div> : null}

      {/* Right Section */}
      {hasRight ? <div className="flex shrink-0 items-center gap-2">{right}</div> : null}
    </div>
  )
}

// Memoize toolbar - re-render only when children change
export const WindowToolbar = memo(WindowToolbarComponent)
export { ToolbarButtonGroup }

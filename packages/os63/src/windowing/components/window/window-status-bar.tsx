/**
 * Window Status Bar
 * Generic status bar component for windowed applications
 * Displays status text or custom content at the bottom of windows
 */

import { cn } from '../../core/cn'

interface WindowStatusBarProps {
  children: React.ReactNode
  className?: string
}

export function WindowStatusBar({ children, className }: WindowStatusBarProps) {
  return (
    <div
      className={cn(
        // A phone's Dock lies over the end of the window.
        'in-data-window-phone:hidden',
        // On the content's ground, so the window's hairline parts the two, in its one colour.
        'flex items-center border-t [border-color:var(--a63-border-subtle)] px-4 py-1 [color:var(--a63-text-secondary)]',
        className
      )}
      data-slot="window-status-bar"
    >
      <span className="text-xs">{children}</span>
    </div>
  )
}

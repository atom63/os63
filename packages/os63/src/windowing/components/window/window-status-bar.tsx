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
        'flex items-center [border-top-width:1px] [border-top-style:solid] px-4 py-1',
        '[border-color:color-mix(in_oklch,var(--a63-border-subtle)_50%,transparent)] [background-color:color-mix(in_oklch,var(--a63-surface-muted)_20%,transparent)] [background-image:var(--a63-overlay-gloss),var(--a63-overlay-texture-image)] [color:var(--a63-text-secondary)] [background-blend-mode:normal,var(--a63-overlay-texture-blend)]',
        className
      )}
      data-slot="window-status-bar"
    >
      <span className="text-xs">{children}</span>
    </div>
  )
}

import type { ReactNode } from 'react'
import { cn } from '../../../../core/cn'
import { useIsDockMenuOpen } from '../dock-menu'
import { useLauncher } from '../launcher-context'

/** The name over an icon under the pointer. The button has the name too, so this one is only drawn. */
export function DockLabel({ children }: { children: ReactNode }) {
  const { behavior, isMobile } = useLauncher()
  const isMenuOpen = useIsDockMenuOpen()
  if (isMobile || behavior.showLabels === 'never') return null

  return (
    <span
      aria-hidden
      className={cn(
        'border-border/50 bg-popover/95 text-popover-foreground shadow-elevation-1 pointer-events-none absolute bottom-full left-1/2 mb-3 w-fit -translate-x-1/2 rounded-md border px-2.5 py-1 text-sm leading-normal whitespace-nowrap backdrop-blur-md',
        'duration-fast ease-overlay translate-y-1 opacity-0 transition-[opacity,translate] motion-reduce:transition-none',
        !isMenuOpen &&
          'group-hover/launcher:translate-y-0 group-hover/launcher:opacity-100 group-focus-visible/launcher:translate-y-0 group-focus-visible/launcher:opacity-100'
      )}
      data-slot="os-launcher-label"
    >
      {children}
    </span>
  )
}

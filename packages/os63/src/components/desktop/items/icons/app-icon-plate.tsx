/**
 * App Icon Plate
 * Shared gradient plate + icon rendering for dock and desktop icons
 */

import type { IconName } from '@atom63/icons/icons'
import { Icons } from '@atom63/icons/icons'
import { cn } from '../../../../core/cn'

interface AppIconPlateProps {
  /** className for the outer container (size, rounding) */
  className?: string
  /** Gradient stops [from, to] — if omitted, renders mono surface plate (no border) */
  gradient?: [string, string]
  /** Icon color when gradient is active */
  iconColor?: string
  /** Semantic icon name from @atom63/icons/icons */
  iconName: IconName
}

export function AppIconPlate({ iconName, gradient, iconColor, className }: AppIconPlateProps) {
  const hasGradient = !!gradient
  const IconComponent = Icons[iconName]

  return (
    <div
      className={cn(
        'os63-icon-plate relative flex items-center justify-center',
        !hasGradient && 'from-background to-secondary bg-gradient-to-b backdrop-blur-lg',
        className
      )}
      style={
        hasGradient
          ? ({
              '--icon-from': gradient[0],
              '--icon-to': gradient[1],
              background: `linear-gradient(to bottom right, ${gradient[0]}, ${gradient[1]})`,
              boxShadow: 'var(--icon-plate-shadow)',
              border: 'var(--icon-plate-border)',
              borderRadius: 'var(--icon-plate-radius)',
            } as React.CSSProperties)
          : ({
              boxShadow: 'var(--icon-plate-shadow)',
              border: 'var(--icon-plate-border)',
              borderRadius: 'var(--icon-plate-radius)',
            } as React.CSSProperties)
      }
    >
      {IconComponent ? (
        <IconComponent
          aria-hidden
          className="size-3/5"
          style={
            hasGradient
              ? { color: iconColor ?? 'var(--a63-on-category-foreground)' }
              : { color: 'var(--color-foreground)' }
          }
        />
      ) : null}

      {hasGradient ? (
        <div
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            background: 'var(--icon-plate-highlight)',
          }}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0px_-2px_2px_0px_rgba(0,0,0,0.1),inset_0px_4px_4px_0px_rgba(255,255,255,0.05)]" />
      )}
    </div>
  )
}

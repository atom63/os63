import { type IconName, Icons } from '@atom63/icons/icons'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../../core/cn'

type BannerVariant = 'neutral' | 'info' | 'success' | 'warning' | 'destructive'

interface VariantConfig {
  bg: string
  border: string
  /** CSS color value — uses color-mix to darken status tokens for text legibility */
  color?: string
  icon: IconName
  /** Tailwind text class — used for neutral which doesn't need darkening */
  text?: string
}

const variantStyles: Record<BannerVariant, VariantConfig> = {
  neutral: {
    bg: '[background:color-mix(in_oklch,var(--a63-surface-muted)_50%,transparent)]',
    border: '[border-color:color-mix(in_oklch,var(--a63-border-subtle)_50%,transparent)]',
    text: 'text-muted-foreground',
    icon: 'spinner',
  },
  info: {
    bg: '[background:color-mix(in_oklch,var(--a63-status-info)_10%,transparent)]',
    border: '[border-color:color-mix(in_oklch,var(--a63-status-info)_20%,transparent)]',
    color: 'color-mix(in oklch, var(--color-info) 60%, black)',
    icon: 'info',
  },
  success: {
    bg: '[background:color-mix(in_oklch,var(--a63-status-success)_10%,transparent)]',
    border: '[border-color:color-mix(in_oklch,var(--a63-status-success)_20%,transparent)]',
    color: 'color-mix(in oklch, var(--color-success) 60%, black)',
    icon: 'checkCircle',
  },
  warning: {
    bg: '[background:color-mix(in_oklch,var(--a63-status-warning)_10%,transparent)]',
    border: '[border-color:color-mix(in_oklch,var(--a63-status-warning)_20%,transparent)]',
    color: 'color-mix(in oklch, var(--color-warning) 60%, black)',
    icon: 'alertTriangle',
  },
  destructive: {
    bg: '[background:color-mix(in_oklch,var(--a63-action-danger)_10%,transparent)]',
    border: '[border-color:color-mix(in_oklch,var(--a63-action-danger)_20%,transparent)]',
    color: 'color-mix(in oklch, var(--color-destructive) 60%, black)',
    icon: 'alertCircle',
  },
}

interface WindowBannerProps {
  className?: string
  icon?: ReactNode
  isVisible: boolean
  message: string
  variant?: BannerVariant
}

/**
 * Sticky banner that shows at the top of scrollable content.
 * Inset card design with rounded corners and margin.
 * Animates in/out based on visibility.
 * Status variants use color-mix to darken tokens for text legibility in light mode.
 */
export function WindowBanner({
  isVisible,
  message,
  variant = 'neutral',
  icon,
  className,
}: WindowBannerProps) {
  const styles = variantStyles[variant]
  const isNeutralSpinner = variant === 'neutral' && !icon
  const Icon = Icons[styles.icon]

  // For status variants, use color-mix for darkened text in light mode;
  // in dark mode, mix with white instead to keep it readable on dark backgrounds.
  const colorStyle: CSSProperties | undefined = styles.color ? { color: styles.color } : undefined

  return (
    <div
      aria-hidden={isVisible ? undefined : true}
      className={cn(
        'sticky top-2 z-10 overflow-hidden',
        'duration-normal ease-standard transition-[height,opacity,margin]',
        'motion-reduce:transition-none',
        isVisible ? 'mt-2 h-8 opacity-100' : 'pointer-events-none mt-0 h-0 opacity-0',
        className
      )}
      data-slot="window-banner"
      data-variant={variant}
    >
      <div
        className={cn(
          'mx-3 flex h-full items-center justify-center rounded-md border backdrop-blur-2xl',
          styles.bg,
          styles.border
        )}
        data-slot="window-banner-surface"
      >
        <div
          className="flex items-center gap-1.5"
          data-slot="window-banner-content"
          style={colorStyle}
        >
          {icon ?? (
            <Icon
              aria-hidden
              className={cn(
                'size-3 shrink-0',
                styles.text,
                isNeutralSpinner && 'animate-spin motion-reduce:animate-none'
              )}
              data-slot="window-banner-icon"
            />
          )}
          <span className={cn('text-xs', styles.text)} data-slot="window-banner-message">
            {message}
          </span>
        </div>
      </div>
    </div>
  )
}

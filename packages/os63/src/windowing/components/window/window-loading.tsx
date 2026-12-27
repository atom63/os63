/**
 * App Loading State
 * Generic loading state component for any app
 * Can be customized with message and icon
 */

import type { IconName } from '@atom63/icons/icons'
import { Icons } from '@atom63/icons/icons'

interface WindowLoadingProps {
  icon?: IconName
  message?: string
}

export function WindowLoading({ message = 'Loading...', icon = 'spinner' }: WindowLoadingProps) {
  const IconComponent = Icons[icon]

  return (
    <div className="flex h-full items-center justify-center" data-slot="window-loading">
      <div className="flex flex-col items-center gap-3" data-slot="window-loading-content">
        {IconComponent ? (
          <IconComponent
            aria-hidden
            className="size-8 animate-spin [color:var(--a63-action-primary)]"
            data-slot="window-loading-icon"
          />
        ) : null}
        <p className="text-sm [color:var(--a63-text-secondary)]" data-slot="window-loading-message">
          {message}
        </p>
      </div>
    </div>
  )
}

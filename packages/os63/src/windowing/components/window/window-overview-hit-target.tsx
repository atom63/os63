import { memo, useCallback, useState } from 'react'
import { cn } from '../../core/cn'

interface WindowOverviewHitTargetProps {
  isFocused: boolean
  onHoverChange: (hovered: boolean) => void
  onSelect: () => void
  title: string
}

const OVERVIEW_HIT_TARGET_SHADOW = {
  focused:
    'shadow-[inset_0_0_0_2px_var(--a63-action-primary),0_0_0_1px_color-mix(in_oklch,var(--a63-action-primary)_55%,transparent)]',
  hover:
    'shadow-[inset_0_0_0_3px_var(--a63-action-primary),0_0_0_1px_var(--a63-action-primary),0_0_28px_color-mix(in_oklch,var(--a63-action-primary)_50%,transparent)]',
} as const

function WindowOverviewHitTargetComponent({
  isFocused,
  onHoverChange,
  onSelect,
  title,
}: WindowOverviewHitTargetProps) {
  const [isHovered, setIsHovered] = useState(false)

  const setHovered = useCallback(
    (hovered: boolean) => {
      setIsHovered(hovered)
      onHoverChange(hovered)
    },
    [onHoverChange]
  )

  const showHover = isHovered
  const showFocused = isFocused && !isHovered

  return (
    <button
      aria-label={`Switch to ${title}`}
      className={cn(
        'z-sticky pointer-events-auto absolute inset-0 m-0 rounded-lg border-0 bg-transparent p-0',
        'duration-fast ease-standard cursor-default transition-[background-color,box-shadow]',
        'focus-visible:outline-none',
        showHover && ['bg-primary/12', OVERVIEW_HIT_TARGET_SHADOW.hover],
        showFocused && ['bg-primary/8', OVERVIEW_HIT_TARGET_SHADOW.focused]
      )}
      data-focused={isFocused ? '' : undefined}
      data-hovered={isHovered ? '' : undefined}
      data-slot="window-overview-hit-target"
      onBlur={() => setHovered(false)}
      onClick={onSelect}
      onFocus={() => setHovered(true)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      type="button"
    />
  )
}

export const WindowOverviewHitTarget = memo(WindowOverviewHitTargetComponent)

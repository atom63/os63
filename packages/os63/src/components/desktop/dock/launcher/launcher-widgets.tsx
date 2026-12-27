import type { IconName } from '@atom63/icons/icons'
import { motion } from 'motion/react'
import { useOs63 } from '../../../../provider'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { getAppIconTheme } from '../../items/icons/icon-themes'
import { DockIcon } from '../items/dock-icon'

const WIDGETS_ICON = 'appWidgets' as IconName

export function LauncherWidgetsButton({
  isOpen,
  launcherVariant,
  onClick,
}: {
  isOpen?: boolean
  launcherVariant: OsLauncherBehavior['variant']
  onClick?: () => void
  /** @deprecated Dock launcher items no longer show a count badge. */
  widgetCount?: number
}) {
  const { iconTheme = 'color', themeBehavior } = useOs63()
  const theme = getAppIconTheme('widgets', iconTheme)
  const label = 'Open widgets'

  return (
    <motion.button
      aria-label={label}
      aria-pressed={isOpen}
      className="relative inline-flex shrink-0 items-center justify-center"
      data-active={isOpen ? '' : undefined}
      data-launcher-item-grouping="system"
      data-launcher-variant={launcherVariant}
      data-slot="os-launcher-item"
      onClick={onClick}
      style={{
        width: 'var(--os-launcher-item-size)',
        height: 'var(--os-launcher-item-size)',
      }}
      type="button"
    >
      <DockIcon
        gradient={theme?.gradient}
        iconColor={theme?.iconColor}
        iconName={WIDGETS_ICON}
        presentation={themeBehavior.launcher.iconPresentation}
      />
    </motion.button>
  )
}

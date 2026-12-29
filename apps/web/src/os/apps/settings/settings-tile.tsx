import { usePersonalizationStore } from '@/stores/personalization-store'
import { Icons } from '@atom63/icons/icons'
import { cn } from '@atom63/os63/windowing'
import type { SettingsSectionInfo } from './settings-sections'

/** The mark of a page: its icon on a coloured tile, or on Windows the icon in that colour. */
export function SettingsTile({
  className,
  icon,
  iconClassName,
}: Pick<SettingsSectionInfo, 'className' | 'icon' | 'iconClassName'>) {
  const isWindows = usePersonalizationStore(state => state.osSystem === 'windows')
  const Icon = Icons[icon]
  if (isWindows) {
    return (
      <span aria-hidden className={cn('flex size-5 shrink-0', iconClassName)}>
        <Icon className="size-5" />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-[min(var(--radius-sm),var(--a63-control-radius,var(--radius-sm)))] text-(--a63-on-media-foreground)',
        className
      )}
    >
      <Icon className="size-3.5" />
    </span>
  )
}

import { Icons } from '@atom63/icons/icons'
import { cn } from '@atom63/os63/windowing'
import type { SettingsSectionInfo } from './settings-sections'

/** The mark of a page: its icon on a coloured tile. */
export function SettingsTile({ className, icon }: Pick<SettingsSectionInfo, 'className' | 'icon'>) {
  const Icon = Icons[icon]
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

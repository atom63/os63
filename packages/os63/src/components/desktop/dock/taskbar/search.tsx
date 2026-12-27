import { Icons } from '@atom63/icons/icons'

export interface TaskbarSearchProps {
  isAppsLauncherOpen: boolean
  onToggleAppsLauncher: () => void
}

export function TaskbarSearch({ isAppsLauncherOpen, onToggleAppsLauncher }: TaskbarSearchProps) {
  return (
    <button
      aria-label="Search apps"
      aria-pressed={isAppsLauncherOpen}
      className="border-border/50 bg-background/45 text-muted-foreground hover:bg-background/70 hover:text-foreground focus-visible:outline-primary duration-fast hidden h-[var(--os-launcher-item-size,2.5rem)] min-w-36 shrink-0 items-center gap-2 rounded-full border px-3 text-sm leading-none transition-[background,border-color,color] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid md:inline-flex"
      data-active={isAppsLauncherOpen ? '' : undefined}
      data-slot="os-launcher-search"
      onClick={onToggleAppsLauncher}
      type="button"
    >
      <Icons.search aria-hidden className="size-4 shrink-0" />
      <span className="flex h-full min-w-0 items-center truncate leading-none">Search</span>
    </button>
  )
}

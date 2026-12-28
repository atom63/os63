import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { useShellSession } from '../../../../stores/shell-session-store'
import { appCenterIconButtonClass } from './styles'

export function StartMenuFooter() {
  const lock = useShellSession(state => state.lock)
  const reboot = useShellSession(state => state.reboot)

  return (
    <div
      className="border-border/60 bg-background/25 flex shrink-0 items-center justify-between border-t px-3 py-2.5 sm:px-6 sm:py-3"
      data-slot="os-app-center-footer"
    >
      <button
        className={`${appCenterIconButtonClass} flex min-h-10 min-w-0 items-center gap-2.5 px-2.5 py-1.5 text-start`}
        data-slot="os-app-center-profile"
        type="button"
      >
        <span
          aria-hidden
          className="bg-primary/16 ring-primary/20 flex size-7 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-(--a63-text-accent) ring-1"
          data-slot="os-app-center-profile-avatar"
        >
          G
        </span>
        <span className="min-w-0">
          <span
            className="block truncate text-[0.8125rem] leading-5 font-medium"
            data-slot="os-app-center-profile-name"
          >
            Guest
          </span>
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              aria-label="Power options"
              className={`${appCenterIconButtonClass} size-10 sm:size-8`}
              data-slot="os-app-center-power"
              type="button"
            />
          }
        >
          <Icons.power aria-hidden className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" sideOffset={8}>
          <DropdownMenuItem onClick={lock}>
            <Icons.lock className="size-4" />
            Lock Screen
          </DropdownMenuItem>
          <DropdownMenuItem onClick={reboot}>
            <Icons.refreshCw className="size-4" />
            Restart
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

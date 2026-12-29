import { Icons } from '@atom63/icons/icons'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { useShellSession } from '../../../../stores/shell-session-store'

/** Who is here, and the power button. */
export function StartMenuFooter() {
  const lock = useShellSession(state => state.lock)
  const reboot = useShellSession(state => state.reboot)

  return (
    <div
      // The power button's box stands past its icon, so that the icon is on the panel's inner edge.
      className="border-border/50 bg-muted/50 flex h-14 shrink-0 items-center justify-between border-t ps-4 pe-1 sm:h-16 sm:ps-8 sm:pe-6"
      data-slot="os-app-center-footer"
    >
      <span className="flex min-w-0 items-center gap-3" data-slot="os-app-center-profile">
        <span
          aria-hidden
          className="bg-primary/16 flex size-8 shrink-0 items-center justify-center rounded-full text-(--a63-text-accent)"
          data-slot="os-app-center-profile-avatar"
        >
          <Icons.user className="size-4" />
        </span>
        <span className="truncate text-xs font-medium">Guest</span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button aria-label="Power" size="icon" title="Power" tone="muted" variant="ghost" />
          }
        >
          <Icons.power aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" sideOffset={8}>
          <DropdownMenuItem onClick={lock}>
            <Icons.lock aria-hidden />
            Lock
          </DropdownMenuItem>
          <DropdownMenuItem onClick={reboot}>
            <Icons.refreshCw aria-hidden />
            Restart
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

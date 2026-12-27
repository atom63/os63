import type { IconName } from '@atom63/icons/icons'
import { Icons } from '@atom63/icons/icons'
import {
  Command,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandItem as CommandItemComponent,
  CommandList,
  CommandPanel,
  CommandShortcut,
  Kbd,
  type ShortcutKeys,
} from '@atom63/ui-react'
import { useMemo } from 'react'

export interface CommandItem {
  action: () => void
  icon: IconName
  id: string
  intent?: () => void
  /** The shortcut that does the same, drawn at the end of the row. */
  keys?: ShortcutKeys
  keywords?: string[]
  subtitle?: string
  title: string
  type: 'app' | 'action' | 'recent'
}

interface CommandPaletteProps {
  actions?: CommandItem[]
  apps?: Array<{
    id: string
    name: string
    icon: IconName
    onClick: () => void
    onIntent?: () => void
  }>
  isOpen: boolean
  onClose: () => void
}

/**
 * Spotlight-style command palette
 * Cmd+K / Ctrl+K to open
 */
export function CommandPalette({ isOpen, onClose, apps = [], actions = [] }: CommandPaletteProps) {
  const appCommands: CommandItem[] = useMemo(
    () =>
      apps.map(app => ({
        id: app.id,
        type: 'app' as const,
        title: app.name,
        subtitle: 'Open app',
        icon: app.icon,
        action: () => {
          app.onClick()
          onClose()
        },
        intent: app.onIntent,
        keywords: [app.name.toLowerCase()],
      })),
    [apps, onClose]
  )

  const allItems = useMemo(() => [...appCommands, ...actions], [appCommands, actions])

  return (
    <CommandDialog onOpenChange={onClose} open={isOpen}>
      <CommandDialogPopup>
        <Command items={allItems} itemToStringValue={item => (item as CommandItem).title}>
          <CommandInput placeholder="Search apps and actions..." />

          <CommandPanel>
            <CommandEmpty>
              <div className="flex flex-col items-center justify-center gap-2 py-6">
                <Icons.searchOff className="text-muted-foreground size-8" aria-hidden />
                <p className="text-muted-foreground text-sm">No results found</p>
              </div>
            </CommandEmpty>

            <CommandList>
              {(item: CommandItem) => {
                const ItemIcon = Icons[item.icon]
                return (
                  <CommandItemComponent
                    key={item.id}
                    onClick={() => item.action()}
                    onFocus={() => item.intent?.()}
                    onPointerEnter={() => item.intent?.()}
                    value={item}
                  >
                    {ItemIcon ? <ItemIcon className="size-5 shrink-0" aria-hidden /> : null}
                    <div className="flex flex-col">
                      <span className="font-medium">{item.title}</span>
                      {item.subtitle && (
                        <span className="text-muted-foreground text-xs">{item.subtitle}</span>
                      )}
                    </div>
                    {item.keys ? <CommandShortcut keys={item.keys} /> : null}
                  </CommandItemComponent>
                )
              }}
            </CommandList>
          </CommandPanel>

          <CommandFooter>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <Kbd>↑↓</Kbd>
                <span className="text-xs">Navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <Kbd>↵</Kbd>
                <span className="text-xs">Select</span>
              </span>
            </div>
            <CommandShortcut keys="Mod+K" />
          </CommandFooter>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  )
}

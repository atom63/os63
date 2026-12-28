import {
  ContextMenuCheckboxItem,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from '@atom63/ui-react'
import { isCommandAvailable, type AppMenuItem } from '@atom63/ui-react/desktop'

/** The rows of a context menu, from the same commands as the menu bar. */
export function AppContextMenuItems({ items }: { items: readonly AppMenuItem[] }) {
  return items.map((item, index) => {
    // Separators have no name of their own, and the rows of a menu never change places.
    if (item === 'separator') return <ContextMenuSeparator key={`separator-${index}`} />
    if ('items' in item) {
      return (
        <ContextMenuSub key={item.id}>
          <ContextMenuSubTrigger>{item.label}</ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <AppContextMenuItems items={item.items} />
          </ContextMenuSubContent>
        </ContextMenuSub>
      )
    }
    const shortcut = item.keys ? <ContextMenuShortcut keys={item.keys} /> : null
    if (item.checked !== undefined) {
      return (
        <ContextMenuCheckboxItem
          checked={item.checked}
          disabled={!isCommandAvailable(item)}
          key={item.id}
          onClick={() => item.run?.()}
        >
          {item.label}
          {shortcut}
        </ContextMenuCheckboxItem>
      )
    }
    return (
      <ContextMenuItem
        disabled={!isCommandAvailable(item)}
        key={item.id}
        onClick={() => item.run?.()}
      >
        {item.label}
        {shortcut}
      </ContextMenuItem>
    )
  })
}

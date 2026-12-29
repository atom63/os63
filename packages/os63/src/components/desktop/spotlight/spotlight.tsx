import {
  Command,
  CommandDialog,
  CommandDialogPopup,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPanel,
  CommandShortcut,
} from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useMemo, useState } from 'react'
import { type SearchItem, type SearchItemGroup, searchItems } from '../../../core/search-items'
import type { WindowMenus } from '../../../windowing'
import { useSpotlightItems } from './use-spotlight-items'

interface SpotlightProps {
  /** A Mac shows only the field until something is typed. Windows lists what was used last. */
  isMac: boolean
  isOpen: boolean
  /** The commands of the app in front. */
  menus: WindowMenus
  onClose: () => void
}

/** Shortcuts of the shell that also answer while someone types in Spotlight. */
const SHELL_KEYS = new Set(['k', ','])

/** The window behind stays as it is: its shortcuts are not for what is typed here. */
function keepShortcuts(event: KeyboardEvent<HTMLElement>) {
  const hasModifier = event.metaKey || event.ctrlKey || event.altKey
  if (hasModifier && !SHELL_KEYS.has(event.key.toLowerCase())) event.stopPropagation()
}

/** One field that finds apps, files, settings and the commands of the app in front. */
export function Spotlight({ isOpen, onClose, ...props }: SpotlightProps) {
  return (
    <CommandDialog
      modal={false}
      onOpenChange={open => {
        if (!open) onClose()
      }}
      open={isOpen}
    >
      <CommandDialogPopup className="mt-6 sm:mt-16" onKeyDown={keepShortcuts} title="Spotlight">
        <SpotlightSearch {...props} onClose={onClose} />
      </CommandDialogPopup>
    </CommandDialog>
  )
}

function SpotlightSearch({ isMac, menus, onClose }: Omit<SpotlightProps, 'isOpen'>) {
  const [query, setQuery] = useState('')
  const isReduced = useReducedMotion()
  const { items, recentItems } = useSpotlightItems(menus)
  const groups = useMemo((): SearchItemGroup[] => {
    if (query.trim()) return searchItems(items, query)
    return !isMac && recentItems.length > 0 ? [{ items: recentItems, label: 'Recent' }] : []
  }, [items, query, recentItems, isMac])
  const isNothingFound = groups.length === 0 && query.trim() !== ''
  const hasPanel = groups.length > 0 || isNothingFound
  const nothingFound = `No results for “${query.trim()}”`

  const placeholder = isMac ? 'Spotlight Search' : 'Search'

  const open = (item: SearchItem) => {
    onClose()
    item.onOpen()
  }

  return (
    <Command
      items={groups}
      itemToStringValue={item => (item as SearchItem).title}
      mode="none"
      onItemHighlighted={item => (item as SearchItem | undefined)?.onIntent?.()}
      onValueChange={setQuery}
      value={query}
    >
      <CommandInput label={placeholder} placeholder={placeholder} />
      {/* Always there, so a screen reader hears it change. */}
      <p className="sr-only" role="status">
        {isNothingFound ? nothingFound : ''}
      </p>
      <AnimatePresence initial={false}>
        {hasPanel && (
          // The line above the results is drawn just outside them.
          <motion.div
            animate={{ height: 'auto', opacity: 1 }}
            className="flex min-h-0 flex-col overflow-clip pt-px"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: isReduced ? 0 : 0.18, ease: 'easeOut' }}
          >
            <CommandPanel>
              <CommandList>
                {groups.map(({ items: found, label }) => (
                  <CommandGroup items={found} key={label}>
                    <CommandGroupLabel>{label}</CommandGroupLabel>
                    {found.map(item => (
                      <SpotlightRow item={item} key={item.id} onOpen={() => open(item)} />
                    ))}
                  </CommandGroup>
                ))}
              </CommandList>
              {isNothingFound && (
                <p aria-hidden className="text-muted-foreground px-4 py-6 text-center text-sm">
                  {nothingFound}
                </p>
              )}
            </CommandPanel>
          </motion.div>
        )}
      </AnimatePresence>
    </Command>
  )
}

function SpotlightRow({ item, onOpen }: { item: SearchItem; onOpen: () => void }) {
  return (
    // Room above it, so the heading of the first row comes into view with it.
    <CommandItem className="group/row scroll-mt-10" onClick={onOpen} value={item}>
      <span aria-hidden className="flex size-6 shrink-0 items-center justify-center">
        {item.icon}
      </span>
      <span className="min-w-0 truncate">{item.title}</span>
      {item.detail && (
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm group-data-highlighted/row:text-inherit">
          {item.detail}
        </span>
      )}
      {item.keys && <CommandShortcut keys={item.keys} />}
    </CommandItem>
  )
}

import { type ListSelection, useListSelection } from '@atom63/ui-react/desktop'
import { useMemo, useRef } from 'react'
import { useWindowHasKeyboard, useWindowKeydown } from '@atom63/os63/windowing/components'
import type { FileSystemItem } from '../file-system'

interface UseFileSelectionOptions {
  /** False for a list beside the one in use: keys that no file has are not for it. */
  isActive?: boolean
  items: FileSystemItem[]
  layout: 'grid' | 'list'
  onOpen: (items: FileSystemItem[]) => void
  onSelectedIdsChange: (selectedIds: ReadonlySet<string>) => void
  selectedIds: ReadonlySet<string>
}

/** Gives a file the focus back after its name was edited. */
export function focusFile(list: HTMLElement | null, id: string): void {
  requestAnimationFrame(() => {
    const active = document.activeElement
    // The person already pressed something else.
    if (active !== document.body && !list?.contains(active)) return
    list
      ?.querySelector<HTMLElement>(`[data-file-id="${CSS.escape(id)}"]`)
      ?.focus({ preventScroll: true })
  })
}

const LIST_KEYS = new Set(['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'End', 'Home'])

/** Selecting files with the habits of the chosen system, for as long as the window is in front. */
export function useFileSelection({
  isActive = true,
  items,
  layout,
  onOpen,
  onSelectedIdsChange,
  selectedIds,
}: UseFileSelectionOptions): ListSelection & { listRef: React.RefObject<HTMLDivElement | null> } {
  const listRef = useRef<HTMLDivElement>(null)
  const hasKeyboard = useWindowHasKeyboard()
  const labelled = useMemo(() => items.map(({ id, name }) => ({ id, label: name })), [items])
  const selection = useListSelection({
    items: labelled,
    layout,
    onOpen: ids => onOpen(items.filter(item => ids.has(item.id))),
    onSelectedIdsChange,
    selectedIds,
  })

  useWindowKeydown(event => {
    // Under the preview of a narrow window the files take no keys.
    if (!isActive || listRef.current?.closest('[inert]')) return
    // Keys with a modifier are commands, which Finder's menus answer.
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === 'Escape') {
      selection.clear()
      return
    }
    // A window that just opened has no focus inside it, and its files still answer the arrows.
    const { target } = event
    const isOutsideControls =
      target === document.body || (target instanceof Element && target.contains(listRef.current))
    const isForList = LIST_KEYS.has(event.key) || (event.key.length === 1 && event.key !== ' ')
    if (!isOutsideControls || !isForList) return
    const file = listRef.current?.querySelector<HTMLElement>('[role="option"][tabindex="0"]')
    if (!file) return
    event.preventDefault()
    file.focus({ preventScroll: true })
    const { code, key, shiftKey } = event
    file.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, code, key, shiftKey })
    )
  })

  // An opened file comes to the front while the focus stays on its icon here; its keys are not for the list.
  const { listProps } = selection
  return {
    ...selection,
    listProps: {
      ...listProps,
      onKeyDown: event => {
        if (hasKeyboard) listProps.onKeyDown(event)
      },
    },
    listRef,
  }
}

import type { DesktopItem } from '../core/desktop-item-types'
import { useDesktopItemsStore } from '../stores/desktop-items-store'
import { type Note, useNotesStore } from '../stores/notes-store'
import { useWindowManager, type Window } from '../windowing'
import type { AgentLedgerSource } from './types'

const hasSamePlace = (a: Window, b: Window) =>
  a.state === b.state &&
  a.position.x === b.position.x &&
  a.position.y === b.position.y &&
  a.size.width === b.size.width &&
  a.size.height === b.size.height

/** What the shell itself keeps and the agent can change. */
export const DESKTOP_LEDGER: readonly AgentLedgerSource[] = [
  {
    // First, so that a Notes window that comes back shows the note it had.
    read: () => new Map(useNotesStore.getState().notes.map(note => [note.id, note])),
    write: values => useNotesStore.getState().putBack(values as Map<string, Note | undefined>),
  },
  {
    // A widget is more than its place: the host may keep what is in it, by the widget's id.
    getLinks: value => {
      const item = value as DesktopItem
      return item.type === 'widget' ? [item.widgetId] : []
    },
    isSame: (a, b) => {
      const [item, other] = [a, b] as (DesktopItem | undefined)[]
      if (!item || !other) return item === other
      return (
        item.position.x === other.position.x &&
        item.position.y === other.position.y &&
        (item.type === 'widget' && item.sizeVariant) ===
          (other.type === 'widget' && other.sizeVariant)
      )
    },
    read: () => new Map(useDesktopItemsStore.getState().items),
    write: values =>
      useDesktopItemsStore.getState().putItemsBack(values as Map<string, DesktopItem | undefined>),
  },
  {
    // A Notes window stays while the person writes in the note it shows.
    getLinks: value => {
      const { selectedId } = useNotesStore.getState()
      return (value as Window).appId === 'notes' && selectedId ? [selectedId] : []
    },
    // Coming to the front changes a window too, but is nothing to put back.
    isSame: (a, b) => a === b || (a && b ? hasSamePlace(a as Window, b as Window) : false),
    read: () => new Map(useWindowManager.getState().windows),
    write: values =>
      useWindowManager.getState().putWindowsBack(values as Map<string, Window | undefined>),
  },
]

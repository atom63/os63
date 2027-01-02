import { useDesktopItemsStore } from '@atom63/os63'
import { registerMadeWidget } from '@atom63/os63/widgets'
import { type ChecklistItem, type ComposedSpec, parseComposedSpec } from '@os63/widgets'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface MadeWidgetsStore {
  /** Adds a widget with a place for each of its parts, to fill one by one. */
  addSpec: (id: string, spec: ComposedSpec) => void
  /** Draws the next part in its place. */
  drawNext: (id: string) => void
  /** How many parts are drawn, of a widget that is being made. Never saved: the others have them all. */
  drawn: Readonly<Record<string, number>>
  /** Draws all that is left, so a widget is never left half made. */
  finish: (id: string) => void
  /** What each widget made on this desktop is, by the id it is registered under. */
  specs: Readonly<Record<string, ComposedSpec>>
  toggleItem: (id: string, item: ChecklistItem) => void
}

/** Keeps what can still be read, of widgets that are still on the desktop. */
function readSpecs(saved: unknown): Record<string, ComposedSpec> {
  if (typeof saved !== 'object' || saved === null) return {}
  const used = new Set(
    useDesktopItemsStore
      .getState()
      .getAllItems()
      .map(item => (item.type === 'widget' ? item.widgetId : ''))
  )
  return Object.fromEntries(
    Object.entries(saved).flatMap(([id, spec]): [string, ComposedSpec][] => {
      if (!used.has(id)) return []
      try {
        return [[id, parseComposedSpec(spec)]]
      } catch {
        return []
      }
    })
  )
}

export const useMadeWidgetsStore = create<MadeWidgetsStore>()(
  persist(
    set => ({
      addSpec: (id, spec) =>
        set(({ drawn, specs }) => ({
          drawn: { ...drawn, [id]: 0 },
          specs: { ...specs, [id]: spec },
        })),
      drawNext: id => set(({ drawn }) => ({ drawn: { ...drawn, [id]: (drawn[id] ?? 0) + 1 } })),
      drawn: {},
      finish: id => set(({ drawn }) => ({ drawn: { ...drawn, [id]: Infinity } })),
      specs: {},
      toggleItem: (id, { text }) =>
        set(({ specs }) => {
          const spec = specs[id]
          if (!spec) return {}
          const blocks = spec.blocks.map(block =>
            block.kind === 'checklist'
              ? {
                  ...block,
                  items: block.items.map(item =>
                    item.text === text ? { ...item, isDone: !item.isDone } : item
                  ),
                }
              : block
          )
          return { specs: { ...specs, [id]: { ...spec, blocks } } }
        }),
    }),
    {
      merge: (saved, current) => ({
        ...current,
        specs: readSpecs((saved as Partial<MadeWidgetsStore> | undefined)?.specs),
      }),
      name: 'os63-made-widgets',
      partialize: ({ specs }) => ({ specs }),
      version: 1,
    }
  )
)

/** Lets the desktop draw a made widget. */
export function registerSpec(id: string, title: string): void {
  registerMadeWidget({
    component: async () => {
      const { createMadeWidget } = await import('@/os/widgets/made-widget')
      return createMadeWidget(id)
    },
    defaultSize: 'medium',
    description: 'Made on this desktop',
    desktopWidget: true,
    id,
    keywords: [],
    name: title,
    supportedSizes: ['small', 'medium', 'large'],
  })
}

// Before the desktop is drawn, which drops widgets nobody registered.
for (const [id, { title }] of Object.entries(useMadeWidgetsStore.getState().specs)) {
  registerSpec(id, title)
}

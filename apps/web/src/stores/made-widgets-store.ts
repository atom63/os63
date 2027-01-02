import { useDesktopItemsStore } from '@atom63/os63'
import { registerMadeWidget } from '@atom63/os63/widgets'
import {
  type ChecklistItem,
  type ComposedBlock,
  type ComposedSpec,
  parseComposedSpec,
} from '@os63/widgets'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface MadeWidgetsStore {
  /** Adds a part under the ones it has, which the person may have used already. */
  addBlock: (id: string, block: ComposedBlock) => void
  addSpec: (id: string, spec: ComposedSpec) => void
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
      addBlock: (id, block) =>
        set(({ specs }) => {
          const spec = specs[id]
          return spec
            ? { specs: { ...specs, [id]: { ...spec, blocks: [...spec.blocks, block] } } }
            : {}
        }),
      addSpec: (id, spec) => set(({ specs }) => ({ specs: { ...specs, [id]: spec } })),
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

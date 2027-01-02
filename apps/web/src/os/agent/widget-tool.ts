import { registerSpec, useMadeWidgetsStore } from '@/stores/made-widgets-store'
import { type AgentHands, type AgentTool, useDesktopItemsStore } from '@atom63/os63'
import { COMPOSED_SPEC_SCHEMA, parseComposedSpec } from '@os63/widgets'

const SIZES = ['small', 'medium', 'large'] as const
/** Each part comes on its own, so that it can be followed. */
const PART_MS = 550
const MAX_COVERING = 6

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** Waits for the widget to be drawn. */
async function findTile(title: string): Promise<HTMLElement | null> {
  for (let tries = 0; tries < 40; tries += 1) {
    const tiles = document.querySelectorAll<HTMLElement>(
      `[role="group"][aria-label="${CSS.escape(`${title} widget`)}"]`
    )
    const tile = tiles.item(tiles.length - 1)
    if (tile?.querySelector('[data-slot="composed-widget"]')) return tile
    await wait(50)
  }
  return null
}

/** Minimizes the windows over a tile, the way a person gets to their desktop. */
async function uncover(tile: HTMLElement, hands: AgentHands): Promise<void> {
  for (let count = 0; count < MAX_COVERING; count += 1) {
    const { height, left, top, width } = tile.getBoundingClientRect()
    const parts = [0.04, 0.5, 0.96]
    const spots = parts.flatMap(x =>
      parts.map(y => document.elementFromPoint(left + width * x, top + height * y))
    )
    const frame = spots.map(spot => spot?.closest('[data-window-id]')).find(Boolean)
    const button = frame?.querySelector(
      '[data-slot="window-control"][aria-label^="Minimize" i], [aria-label^="Minimize" i]'
    )
    if (!button) return
    await hands.click(button)
    await wait(600)
  }
}

/** Makes a widget out of parts of the system, on the desktop, where the person can watch it come together. */
export const createWidgetTool = (hands: AgentHands): AgentTool => ({
  description:
    'Makes a new widget and puts it on the desktop. Describe it with its title and one to three parts; OS63 draws it.',
  describe: args => `Making a widget, ${String(args.title)}`,
  name: 'make_widget',
  parameters: {
    additionalProperties: false,
    properties: { ...COMPOSED_SPEC_SCHEMA, size: { enum: SIZES, type: 'string' } },
    required: ['title', 'blocks'],
    type: 'object',
  },
  run: async args => {
    const spec = parseComposedSpec(args)
    const size = SIZES.find(entry => entry === args.size) ?? 'medium'
    const id = `made-${crypto.randomUUID()}`
    registerSpec(id, spec.title)
    useMadeWidgetsStore.getState().addSpec(id, spec)
    if (!useDesktopItemsStore.getState().addWidgetInstance(id, size)) {
      throw new Error('There is no room for it on the desktop')
    }
    try {
      const tile = await findTile(spec.title)
      if (!tile) throw new Error('The widget did not appear')
      await uncover(tile, hands)
      for (const part of tile.querySelectorAll('[data-composed-part]')) {
        // Each way there waits while the person has the desktop, and ends when they stop it.
        await hands.point(part.isConnected ? part : tile)
        useMadeWidgetsStore.getState().drawNext(id)
        await wait(PART_MS)
      }
    } finally {
      useMadeWidgetsStore.getState().finish(id)
    }
    return 'It is on the desktop'
  },
})

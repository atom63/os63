/** A day on the calendar, such as 2027-01-16. */
type CalendarDay = string

export interface ChecklistItem {
  isDone: boolean
  text: string
}

export type ComposedBlock =
  | { date: CalendarDay; kind: 'countdown'; label: string }
  | { kind: 'figure'; label: string; value: string }
  | { kind: 'progress'; label: string; value: number }
  | { items: readonly ChecklistItem[]; kind: 'checklist' }

/** What a widget is made of, as data. It names parts OS63 has, so it can neither run code nor pick a colour. */
export interface ComposedSpec {
  blocks: readonly ComposedBlock[]
  title: string
}

export const MAX_BLOCKS = 3
export const MAX_ITEMS = 4
const MAX_TITLE = 24
const MAX_LABEL = 28
const MAX_FIGURE = 8

type Fields = Record<string, unknown>

const isRecord = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function readText(value: unknown, name: string, max: number): string {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw new Error(`${name} is missing`)
  if (text.length > max) throw new Error(`${name} is longer than ${max} characters`)
  return text
}

export function parseDay(day: string): Date | null {
  const [, year, month, date] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day)?.map(Number) ?? []
  if (year === undefined || month === undefined || date === undefined) return null
  const parsed = new Date(year, month - 1, date)
  // The 31st of a shorter month would be a day of the next.
  return parsed.getMonth() === month - 1 && parsed.getDate() === date ? parsed : null
}

/** Whole days from one date to a day, whatever the clocks did between them. */
export function getDaysUntil(day: string, now: Date): number {
  const end = parseDay(day)
  if (!end) return 0
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round(
    (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) - today) / 86_400_000
  )
}

function readItem(item: unknown, where: string): ChecklistItem {
  if (typeof item === 'string') return { isDone: false, text: readText(item, where, MAX_LABEL) }
  if (!isRecord(item)) throw new Error(`${where} has to be a text`)
  return { isDone: item.isDone === true, text: readText(item.text, where, MAX_LABEL) }
}

function readBlock(block: unknown, index: number): ComposedBlock {
  const where = `blocks[${index}]`
  if (!isRecord(block)) throw new Error(`${where} has to be an object`)
  const readLabel = () => readText(block.label, `${where}.label`, MAX_LABEL)
  switch (block.kind) {
    case 'countdown': {
      const date = typeof block.date === 'string' ? block.date : ''
      if (!parseDay(date)) throw new Error(`${where}.date has to be a day, as YYYY-MM-DD`)
      return { date, kind: 'countdown', label: readLabel() }
    }
    case 'figure':
      return {
        kind: 'figure',
        label: readLabel(),
        value: readText(block.value, `${where}.value`, MAX_FIGURE),
      }
    case 'progress': {
      const { value } = block
      if (typeof value !== 'number' || !(value >= 0 && value <= 100)) {
        throw new Error(`${where}.value has to be a number from 0 to 100`)
      }
      return { kind: 'progress', label: readLabel(), value }
    }
    case 'checklist': {
      const items: unknown[] = Array.isArray(block.items) ? block.items : []
      if (items.length === 0 || items.length > MAX_ITEMS) {
        throw new Error(`${where}.items has to have 1 to ${MAX_ITEMS} entries`)
      }
      return {
        items: items.map((item, at) => readItem(item, `${where}.items[${at}]`)),
        kind: 'checklist',
      }
    }
    default:
      throw new Error(`${where}.kind has to be one of: countdown, figure, progress, checklist`)
  }
}

/** Reads a description of a widget, from a model or from storage. Its errors say what to change. */
export function parseComposedSpec(value: unknown): ComposedSpec {
  if (!isRecord(value)) throw new Error('The widget has to be an object')
  const blocks: unknown[] = Array.isArray(value.blocks) ? value.blocks : []
  if (blocks.length === 0 || blocks.length > MAX_BLOCKS) {
    throw new Error(`blocks has to have 1 to ${MAX_BLOCKS} entries`)
  }
  return { blocks: blocks.map(readBlock), title: readText(value.title, 'title', MAX_TITLE) }
}

const text = (maxLength: number) => ({ maxLength, type: 'string' })

const blockSchema = (kind: string, properties: Fields) => ({
  additionalProperties: false,
  properties: { kind: { const: kind, type: 'string' }, ...properties },
  required: ['kind', ...Object.keys(properties)],
  type: 'object',
})

/** The same rules as a JSON schema, for a model. */
export const COMPOSED_SPEC_SCHEMA = {
  blocks: {
    description: 'From the most important to the least. A small widget shows only the first.',
    items: {
      anyOf: [
        blockSchema('countdown', {
          date: { description: 'YYYY-MM-DD', type: 'string' },
          label: text(MAX_LABEL),
        }),
        blockSchema('figure', { label: text(MAX_LABEL), value: text(MAX_FIGURE) }),
        blockSchema('progress', {
          label: text(MAX_LABEL),
          value: { maximum: 100, minimum: 0, type: 'number' },
        }),
        blockSchema('checklist', {
          items: { items: text(MAX_LABEL), maxItems: MAX_ITEMS, minItems: 1, type: 'array' },
        }),
      ],
    },
    maxItems: MAX_BLOCKS,
    minItems: 1,
    type: 'array',
  },
  title: text(MAX_TITLE),
} as const

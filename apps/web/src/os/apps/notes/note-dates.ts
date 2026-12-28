import type { Note } from '@atom63/os63'

const DAY = 86_400_000

const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0)
/** Whole days between two calendar days. Rounded, because a day with a clock change is not 24 hours. */
const daysBetween = (time: number, now: number) =>
  Math.round((startOfDay(now) - startOfDay(time)) / DAY)

const format = (time: number, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, options).format(time)

/** The heading a note is listed under. */
export function getDateGroup(time: number, now: number): string {
  const days = daysBetween(time, now)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days <= 7) return 'Previous 7 Days'
  if (days <= 30) return 'Previous 30 Days'
  const isThisYear = new Date(time).getFullYear() === new Date(now).getFullYear()
  return format(time, isThisYear ? { month: 'long' } : { year: 'numeric' })
}

/** The date in a note's row: as short as still says which day. */
export function getRowDate(time: number, now: number): string {
  const days = daysBetween(time, now)
  if (days <= 0) return format(time, { timeStyle: 'short' })
  if (days === 1) return 'Yesterday'
  if (days < 7) return format(time, { weekday: 'long' })
  return format(time, { dateStyle: 'short' })
}

export const getLongDate = (time: number) => format(time, { dateStyle: 'long', timeStyle: 'short' })

/** Notes under their headings, in the order they come. */
export function groupByDate(notes: Note[], now: number): { label: string; notes: Note[] }[] {
  const groups: { label: string; notes: Note[] }[] = []
  for (const note of notes) {
    const label = getDateGroup(note.updatedAt, now)
    const last = groups.at(-1)
    if (last?.label === label) last.notes.push(note)
    else groups.push({ label, notes: [note] })
  }
  return groups
}

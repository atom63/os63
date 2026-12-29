import { Calendar } from '@atom63/ui-react/calendar'
import { type KeyboardEvent, useRef, useState } from 'react'
import { FlyoutPanel } from '../../../flyout-panel/flyout-panel'
import { useFocusWhileOpen } from '../../../flyout-panel/use-focus-while-open'
import type { TaskbarPanelProps } from './types'

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  weekday: 'long',
})

/** Opens on today each time, as it is made anew. */
function Month({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useFocusWhileOpen(ref)
  const [today] = useState(() => new Date())
  const [selected, setSelected] = useState(today)

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    onClose()
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from any day inside
    <div className="outline-none" onKeyDown={closeOnEscape} ref={ref} tabIndex={-1}>
      <div className="border-border/50 border-b px-6 py-3 text-sm font-semibold">
        {dateFormatter.format(selected)}
      </div>
      <div className="p-3">
        <Calendar
          defaultMonth={today}
          mode="single"
          onSelect={setSelected}
          required
          selected={selected}
        />
      </div>
    </div>
  )
}

/** The month, over the clock of the taskbar. */
export function CalendarPanel({ onClose, open }: TaskbarPanelProps) {
  return (
    <FlyoutPanel
      ariaLabel="Calendar"
      backdropLabel="Close calendar"
      contentClassName="me-3 mb-[calc(var(--os-launcher-height,3rem)+0.75rem)] max-w-[calc(100vw-1.5rem)]"
      contentDataAttributes={{ 'data-taskbar-panel': 'calendar' }}
      contentSlot="os-calendar"
      layerClassName="items-end justify-end"
      onClose={onClose}
      open={open}
    >
      <Month onClose={onClose} />
    </FlyoutPanel>
  )
}

import { cn } from '@atom63/os63/windowing'
import { Card, Label } from '@atom63/ui-react'
import { type ReactNode, useId } from 'react'

interface SettingsGroupProps {
  children: ReactNode
  /** A line under the group, about all of it. */
  note?: ReactNode
  title?: string
}

/** Rows that belong together, in one card. */
export function SettingsGroup({ children, note, title }: SettingsGroupProps) {
  return (
    <section className="gap-item @container flex min-w-0 flex-col">
      {title && <h3 className="text-foreground px-3 text-sm font-semibold">{title}</h3>}
      <Card padding="none">
        <div className="divide-border flex flex-col divide-y">{children}</div>
      </Card>
      {note && <p className="text-muted-foreground px-3 text-xs">{note}</p>}
    </section>
  )
}

interface SettingsRowIds {
  controlId: string
  descriptionId?: string
}

interface SettingsRowProps {
  /** What is set here, given the ids that tie it to its name. Or only text. */
  children: ReactNode | ((ids: SettingsRowIds) => ReactNode)
  description?: ReactNode
  /** The control is a scale: it takes a line of its own where the group is narrow. */
  isWide?: boolean
  label: string
}

/** One setting: its name at the start, what it is set to at the end. */
export function SettingsRow({ children, description, isWide = false, label }: SettingsRowProps) {
  const controlId = useId()
  const descriptionId = useId()
  const isControl = typeof children === 'function'
  return (
    <div className="gap-x-group gap-y-item flex min-h-11 flex-wrap items-center justify-between px-3 py-2">
      <div className="gap-tight flex min-w-0 flex-1 basis-32 flex-col">
        {/* eslint-disable-next-line atom63/no-component-override -- gap: Label has no plain weight, which the names in a list take. */}
        <Label className="font-normal" htmlFor={isControl ? controlId : undefined}>
          {label}
        </Label>
        {description && (
          <span className="text-muted-foreground text-xs" id={descriptionId}>
            {description}
          </span>
        )}
      </div>
      <div
        className={cn(
          'text-muted-foreground flex max-w-full min-w-0 items-center text-sm',
          isWide && 'w-full @sm:w-56'
        )}
      >
        {isControl
          ? children({ controlId, descriptionId: description ? descriptionId : undefined })
          : children}
      </div>
    </div>
  )
}

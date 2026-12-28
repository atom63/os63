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
    <section className="gap-item flex min-w-0 flex-col">
      {title && <h3 className="text-foreground px-3 text-sm font-semibold">{title}</h3>}
      <Card nested padding="none">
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
  label: string
}

/** One setting: its name at the start, what it is set to at the end. */
export function SettingsRow({ children, description, label }: SettingsRowProps) {
  const controlId = useId()
  const descriptionId = useId()
  const isControl = typeof children === 'function'
  return (
    <div className="gap-x-group gap-y-item flex min-h-11 flex-wrap items-center justify-between px-3 py-2">
      <div className="gap-tight flex min-w-0 flex-1 basis-40 flex-col">
        {isControl ? (
          <Label htmlFor={controlId}>{label}</Label>
        ) : (
          <span className="text-foreground text-sm">{label}</span>
        )}
        {description && (
          <span className="text-muted-foreground text-xs" id={descriptionId}>
            {description}
          </span>
        )}
      </div>
      <div className="text-muted-foreground flex max-w-full min-w-0 items-center text-sm">
        {isControl
          ? children({ controlId, descriptionId: description ? descriptionId : undefined })
          : children}
      </div>
    </div>
  )
}

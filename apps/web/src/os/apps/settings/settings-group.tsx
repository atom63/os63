import { usePersonalizationStore } from '@/stores/personalization-store'
import { cn } from '@atom63/os63/windowing'
import { Card, Label } from '@atom63/ui-react'
import { Children, type ReactNode, useId } from 'react'

interface SettingsGroupProps {
  children: ReactNode
  /** A line under the group, about all of it. */
  note?: ReactNode
  title?: string
}

/** Rows that belong together: in one card, or on Windows each in its own, close to the next. */
export function SettingsGroup({ children, note, title }: SettingsGroupProps) {
  const isWindows = usePersonalizationStore(state => state.osSystem === 'windows')
  return (
    <section className="gap-item @container flex min-w-0 flex-col">
      {title && <h3 className="text-foreground text-sm font-semibold">{title}</h3>}
      {isWindows ? (
        <div className="gap-tight flex flex-col">
          {Children.map(children, row => (
            <Card padding="none">{row}</Card>
          ))}
        </div>
      ) : (
        <Card padding="none">
          <div className="divide-border flex flex-col divide-y">{children}</div>
        </Card>
      )}
      {note && <p className="text-muted-foreground text-xs">{note}</p>}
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
  /** In a narrow group the control takes a line of its own, as wide as the row. */
  isWide?: boolean
  label: string
}

/** One setting: its name at the start, what it is set to at the end. */
export function SettingsRow({ children, description, isWide = false, label }: SettingsRowProps) {
  const controlId = useId()
  const descriptionId = useId()
  const isControl = typeof children === 'function'
  const isWindows = usePersonalizationStore(state => state.osSystem === 'windows')
  return (
    <div
      className={cn(
        'gap-x-group gap-y-item flex flex-wrap items-center justify-between in-data-window-phone:py-3',
        isWindows ? 'min-h-14.5 px-4 py-3' : 'min-h-11 px-3 py-2'
      )}
    >
      <div className="gap-tight flex min-w-0 flex-1 basis-40 flex-col">
        {isControl ? (
          <Label
            // eslint-disable-next-line atom63/no-component-override -- gap: a Label has no prop for its weight, and a setting's name is regular text on Windows.
            className={isWindows ? 'font-normal' : undefined}
            htmlFor={controlId}
          >
            {label}
          </Label>
        ) : (
          <span className={cn('text-foreground text-sm', !isWindows && 'font-medium')}>
            {label}
          </span>
        )}
        {description && (
          <span className="text-muted-foreground text-xs" id={descriptionId}>
            {description}
          </span>
        )}
      </div>
      <div
        className={cn(
          'text-muted-foreground flex max-w-full min-w-0 items-center text-sm',
          isWide && 'basis-full @md:basis-auto'
        )}
      >
        {isControl
          ? children({ controlId, descriptionId: description ? descriptionId : undefined })
          : children}
      </div>
    </div>
  )
}

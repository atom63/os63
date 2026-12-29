import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
} from '@atom63/ui-react'
import { SettingsRow } from './settings-group'

interface Option<T extends string> {
  id: T
  name: string
}

interface SelectRowProps<T extends string> {
  description?: string
  label: string
  onChange: (value: T) => void
  options: ReadonlyArray<Option<T>>
  value: T
}

/** A setting picked from a pop-up menu. */
export function SelectRow<T extends string>({
  description,
  label,
  onChange,
  options,
  value,
}: SelectRowProps<T>) {
  return (
    <SettingsRow description={description} label={label}>
      {({ controlId, descriptionId }) => (
        <Select
          items={options.map(({ id, name }) => ({ label: name, value: id }))}
          onValueChange={picked => {
            if (picked) onChange(picked)
          }}
          value={value}
        >
          <SelectTrigger
            className="w-42 @sm:w-32"
            aria-describedby={descriptionId}
            id={controlId}
            size="sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </SettingsRow>
  )
}

interface SliderRowProps {
  ends: [string, string]
  label: string
  onChange: (value: number) => void
  range: { max: number; min: number }
  step?: number
  unit: string
  value: number
}

/** A setting on a scale, with what its two ends mean. */
export function SliderRow({ ends, label, onChange, range, step, unit, value }: SliderRowProps) {
  const [start, end] = ends
  return (
    <SettingsRow isWide label={label}>
      <div className="flex min-w-0 flex-1 flex-col">
        <Slider
          aria-label={label}
          getThumbAriaValueText={current => (current === range.min ? start : `${current}${unit}`)}
          max={range.max}
          min={range.min}
          onValueChange={onChange}
          step={step}
          // At either end the thumb stays inside the row.
          thumbAlignment="edge"
          value={value}
        />
        <div aria-hidden className="flex justify-between text-xs">
          <span>{start}</span>
          <span>{end}</span>
        </div>
      </div>
    </SettingsRow>
  )
}

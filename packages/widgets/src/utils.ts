import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Ramp type for a design-system Badge, Button or AvatarFallback inside a widget. The
 * part's own size rule outranks `widgetTypeClass`, so its text would stop following
 * `--widget-u`; these utilities win. `length:` keeps `tailwind-merge` from taking
 * the size for a text color.
 */
export const WIDGET_CONTROL_TYPE_CLASS = {
  body: 'text-[length:max(12px,calc(17*var(--widget-u,1px)))] leading-normal font-normal',
  label: 'text-[length:max(11px,calc(15*var(--widget-u,1px)))] leading-normal font-medium',
} as const

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

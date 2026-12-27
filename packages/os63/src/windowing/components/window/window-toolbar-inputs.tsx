import { Input } from '@atom63/ui-react'
import type { Ref } from 'react'
import { cn } from '../../core/cn'

interface ToolbarSearchInputProps {
  ariaLabel?: string
  className?: string
  /** The field itself, for a Find command that moves the focus to it. */
  inputRef?: Ref<HTMLInputElement>
  onChange: (value: string) => void
  placeholder?: string
  value: string
}

/**
 * Reusable search input for toolbars
 * Includes search icon and uses consistent Input component styling
 */
export function ToolbarSearchInput({
  ariaLabel = 'Search',
  inputRef,
  value,
  onChange,
  placeholder = 'Search...',
  className,
}: ToolbarSearchInputProps) {
  return (
    <div className="relative">
      <Input
        aria-label={ariaLabel}
        className={cn(
          '[border-color:color-mix(in_oklch,var(--a63-border-subtle)_54%,transparent)] [background:color-mix(in_oklch,var(--a63-surface-page)_64%,transparent)]',
          className
        )}
        inputClassName="h-full text-muted-foreground text-xs leading-none sm:h-full sm:leading-none"
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        ref={inputRef}
        shadow={false}
        size="sm"
        type="search"
        value={value}
      />
    </div>
  )
}

interface ToolbarPathInputProps {
  className?: string
  value: string
}

/**
 * Reusable path display input for toolbars
 * Includes folder icon and uses consistent Input component styling
 * Visual styling matches ToolbarSearchInput
 */
export function ToolbarPathInput({ value, className }: ToolbarPathInputProps) {
  return (
    <div className="relative">
      <Input
        className={cn(
          '[border-color:color-mix(in_oklch,var(--a63-border-subtle)_54%,transparent)] [background:color-mix(in_oklch,var(--a63-surface-page)_64%,transparent)]',
          className
        )}
        inputClassName="h-full text-muted-foreground text-xs leading-none sm:h-full sm:leading-none"
        readOnly
        shadow={false}
        size="sm"
        title={value}
        type="text"
        value={value}
      />
    </div>
  )
}

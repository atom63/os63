import { Button, SearchField, type SearchFieldProps } from '@atom63/ui-react'
import type { FileSystemItem } from '../file-system'

export type SearchScope = 'folder' | 'home'

interface FinderSearchFieldProps {
  className?: string
  fieldRef: React.Ref<HTMLInputElement>
  onChange: (query: string) => void
  /** Escape in an empty field. */
  onLeave: () => void
  query: string
  size?: SearchFieldProps['size']
  variant?: SearchFieldProps['variant']
}

export function FinderSearchField({
  className,
  fieldRef,
  onChange,
  onLeave,
  query,
  size,
  variant,
}: FinderSearchFieldProps) {
  return (
    <SearchField
      aria-label="Search files"
      className={className}
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        if (query) onChange('')
        else onLeave()
      }}
      onValueChange={onChange}
      placeholder="Search"
      ref={fieldRef}
      size={size}
      value={query}
      variant={variant}
    />
  )
}

interface FinderScopeBarProps {
  children?: React.ReactNode
  folder: FileSystemItem | null
  onScopeChange: (scope: SearchScope) => void
  scope: SearchScope
}

/** Where the search looks: everywhere, or only in the folder it started from. */
export function FinderScopeBar({ children, folder, onScopeChange, scope }: FinderScopeBarProps) {
  const scopes = [
    { label: 'Home', value: 'home' },
    ...(folder && folder.path !== '/' ? [{ label: `“${folder.name}”`, value: 'folder' }] : []),
  ] as const
  return (
    <div
      aria-label="Search in"
      className="gap-tight flex shrink-0 flex-wrap items-center border-b [border-color:var(--a63-border-subtle)] px-3 py-1.5 in-data-window-phone:px-4"
      role="group"
    >
      {children}
      <span className="text-muted-foreground me-1 text-xs">Search:</span>
      {scopes.map(({ label, value }) => (
        <Button
          aria-pressed={scope === value}
          key={value}
          onClick={() => onScopeChange(value as SearchScope)}
          size="xs"
          tone={scope === value ? undefined : 'muted'}
          variant={scope === value ? 'secondary' : 'ghost'}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

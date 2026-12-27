import { type IconName, Icons } from '@atom63/icons/icons'
import { cn } from '../../core/cn'

interface SidebarSectionProps {
  children: React.ReactNode
  className?: string
  title: string
}

export function SidebarSection({ title, children, className }: SidebarSectionProps) {
  return (
    <div
      className={cn(
        '[border-bottom-width:1px] [border-bottom-style:solid] [border-color:color-mix(in_oklch,var(--a63-border-subtle)_50%,transparent)] p-3 last:[border-bottom-width:0]',
        className
      )}
      data-slot="window-sidebar-section"
    >
      <div className="text-muted-foreground mb-2 px-2 text-xs font-semibold tracking-wider uppercase">
        {title}
      </div>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  )
}

interface SidebarItemProps {
  count?: number
  icon: IconName
  iconColor?: string
  isSelected: boolean
  label: string
  onClick: () => void
}

export function SidebarItem({
  icon,
  label,
  count,
  isSelected,
  onClick,
  iconColor = '[color:var(--a63-action-primary)]',
}: SidebarItemProps) {
  const Icon = Icons[icon] ?? Icons.folder

  return (
    <button
      className={cn(
        'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-base capitalize transition-all',
        isSelected
          ? 'font-medium [color:var(--a63-action-primary-foreground)] [background:var(--a63-action-primary)]'
          : 'font-normal [color:var(--a63-text-primary)] hover:[background:var(--a63-surface-control-hover)]'
      )}
      onClick={onClick}
      type="button"
    >
      {/* Selected: inherit auto-contrast primary-foreground. Idle: accent icon. */}
      <Icon
        aria-hidden
        className={cn('size-4 shrink-0', isSelected ? '[color:inherit]' : iconColor)}
      />
      <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
        {label}
      </span>
      {count !== undefined && (
        <span
          className={cn(
            'shrink-0 text-base',
            isSelected ? 'opacity-80' : '[color:var(--a63-text-secondary)]'
          )}
        >
          {count}
        </span>
      )}
    </button>
  )
}

interface SidebarCheckboxItemProps {
  count?: number
  isChecked: boolean
  label: string
  onClick: () => void
}

export function SidebarCheckboxItem({
  label,
  count,
  isChecked,
  onClick,
}: SidebarCheckboxItemProps) {
  const CheckboxIcon = isChecked ? Icons.checkSquare : Icons.square

  return (
    <button
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start text-base transition-all',
        isChecked
          ? 'bg-primary/10 font-medium text-(--a63-text-accent)'
          : 'text-foreground hover:bg-accent font-normal'
      )}
      onClick={onClick}
      type="button"
    >
      <CheckboxIcon aria-hidden className="size-4 shrink-0" />
      {label && (
        <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap capitalize">
          {label}
        </span>
      )}
      {count !== undefined && count > 0 && (
        <span className="text-muted-foreground shrink-0 text-xs">{count}</span>
      )}
    </button>
  )
}

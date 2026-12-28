import { Icons } from '@atom63/icons/icons'
import type { ButtonProps } from '@atom63/ui-react'
import { Button, ToolbarButton } from '@atom63/ui-react'

type ButtonSize = NonNullable<ButtonProps['size']>

interface WindowSidebarToggleProps {
  isVisible: boolean
  onToggle: () => void
  size?: Extract<ButtonSize, 'icon-sm' | 'icon' | 'icon-lg'>
  variant?: 'ghost' | 'outline'
}

/**
 * Reusable sidebar toggle button with consistent icon
 * Shows appropriate icon based on sidebar visibility state
 */
export function WindowSidebarToggle({
  isVisible,
  onToggle,
  size = 'icon-sm',
  variant = 'ghost',
}: WindowSidebarToggleProps) {
  const label = isVisible ? 'Hide Sidebar' : 'Show Sidebar'

  return (
    <Button
      aria-label={label}
      onClick={onToggle}
      size={size}
      title={label}
      type="button"
      variant={variant}
    >
      <Icons.sidebar aria-hidden />
    </Button>
  )
}

/** The same toggle as a tool of the title bar. */
export function ToolbarSidebarButton({
  isVisible,
  onToggle,
}: Pick<WindowSidebarToggleProps, 'isVisible' | 'onToggle'>) {
  return (
    <ToolbarButton
      aria-label={isVisible ? 'Hide Sidebar' : 'Show Sidebar'}
      onClick={onToggle}
      size="icon"
    >
      <Icons.sidebar aria-hidden />
    </ToolbarButton>
  )
}

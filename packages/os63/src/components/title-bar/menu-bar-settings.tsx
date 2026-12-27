import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { memo } from 'react'

interface MenuBarSettingsProps {
  isOpen?: boolean
  onToggle?: () => void
}

function MenuBarSettingsComponent({ isOpen = false, onToggle }: MenuBarSettingsProps) {
  return (
    <Button
      aria-label="Open quick settings"
      aria-pressed={isOpen}
      onClick={onToggle}
      size="icon-xs"
      title="Quick settings"
      tone="muted"
      type="button"
      variant={isOpen ? 'secondary' : 'ghost'}
    >
      <Icons.settings2 />
    </Button>
  )
}

export const MenuBarSettings = memo(MenuBarSettingsComponent)

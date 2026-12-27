import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { memo, useCallback } from 'react'

interface MenuBarHomeProps {
  onHome?: () => void
}

function MenuBarHomeComponent({ onHome }: MenuBarHomeProps) {
  const handleGoHome = useCallback(() => {
    onHome?.()
  }, [onHome])

  if (!onHome) return null

  return (
    <Button
      aria-label="Go home"
      onClick={handleGoHome}
      size="icon-xs"
      title="Home"
      tone="muted"
      type="button"
      variant="ghost"
    >
      <Icons.home />
    </Button>
  )
}

export const MenuBarHome = memo(MenuBarHomeComponent)

import { useTheme } from '@/contexts/theme-context'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Toaster as DesignSystemToaster, type ToasterProps } from '@atom63/ui-react'
import { useEffect, useState } from 'react'

const MENUBAR_HEIGHT = 25
const TASKBAR_HEIGHT = 30
const GAP = 12

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)')
    setIsMobile(mql.matches)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mql.addEventListener('change', handler)
    return () => mql.removeEventListener('change', handler)
  }, [])

  return isMobile
}

function getToastConfig(osSystem: string, isMobile: boolean) {
  if (isMobile) {
    return {
      position: 'bottom-center' as const,
      offset: { bottom: 72 },
    }
  }

  if (osSystem === 'macos') {
    return {
      position: 'top-right' as const,
      offset: { top: MENUBAR_HEIGHT + GAP },
    }
  }

  return {
    position: 'bottom-right' as const,
    offset: { bottom: TASKBAR_HEIGHT + GAP },
  }
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = 'system' } = useTheme()
  const osSystem = usePersonalizationStore(state => state.osSystem)
  const isMobile = useIsMobile()

  const config = getToastConfig(osSystem, isMobile)

  return (
    <DesignSystemToaster
      theme={theme as ToasterProps['theme']}
      gap={8}
      position={config.position}
      offset={config.offset}
      {...props}
    />
  )
}

export { Toaster }

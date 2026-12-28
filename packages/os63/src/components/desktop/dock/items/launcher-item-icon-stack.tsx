import type { IconName } from '@atom63/icons/icons'
import type { ReactNode } from 'react'
import { useOs63 } from '../../../../provider'
import { getAppIconTheme } from '../../items/icons/icon-themes'
import { useLauncher } from '../launcher-context'
import { DockIcon } from './dock-icon'
import { DockLabel } from './dock-label'

interface LauncherItemIconStackProps {
  appId: string
  iconName: IconName
  indicator?: ReactNode
  label?: string
}

/** An icon in the look people chose, the name over it and the mark under it. */
export function LauncherItemIconStack({
  appId,
  iconName,
  indicator,
  label,
}: LauncherItemIconStackProps) {
  const { iconTheme = 'color' } = useOs63()
  const { behavior } = useLauncher()
  const theme = getAppIconTheme(appId, iconTheme)

  return (
    <>
      <DockIcon
        appId={appId}
        gradient={theme?.gradient}
        iconColor={theme?.iconColor}
        iconName={iconName}
        isRealistic={iconTheme === 'realistic'}
        presentation={behavior.iconPresentation}
      />
      {label && <DockLabel>{label}</DockLabel>}
      {indicator}
    </>
  )
}

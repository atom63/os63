import type { IconName } from '@atom63/icons/icons'
import type { ReactNode } from 'react'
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
  const { behavior } = useLauncher()

  return (
    <>
      <DockIcon appId={appId} iconName={iconName} presentation={behavior.iconPresentation} />
      {label && <DockLabel>{label}</DockLabel>}
      {indicator}
    </>
  )
}

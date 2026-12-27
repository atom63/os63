import type { IconName } from '@atom63/icons/icons'
import type { AppDefinition } from '../../../windowing/core/types'

export function resolveAppIconName(icon: AppDefinition['icon']): IconName {
  return (typeof icon === 'string' ? icon : 'appWindow') as IconName
}

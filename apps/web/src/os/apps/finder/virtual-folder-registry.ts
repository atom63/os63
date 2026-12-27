import type { IconName } from '@atom63/icons/icons'
import type { FileSystemItem } from './file-system'

export interface VirtualFolderRegistration {
  appId: string
  getItems: () => FileSystemItem[]
  id: string
  name: string
  path: string
  sidebarIcon?: IconName
}

const registry = new Map<string, VirtualFolderRegistration>()

export function registerVirtualFolder(reg: VirtualFolderRegistration): void {
  registry.set(reg.id, reg)
}

export function getVirtualFolders(): VirtualFolderRegistration[] {
  return Array.from(registry.values())
}

export function getVirtualFolderByPath(path: string): VirtualFolderRegistration | null {
  for (const reg of registry.values()) {
    if (reg.path === path) return reg
  }
  return null
}

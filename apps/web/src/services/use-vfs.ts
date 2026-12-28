import { useSyncExternalStore } from 'react'
import { getVfsSnapshot, subscribeVfs, type VfsSnapshot } from './vfs'

/** The files as they are now, from any app or tab, and what can be undone. */
export function useVfs(): VfsSnapshot {
  return useSyncExternalStore(subscribeVfs, getVfsSnapshot)
}

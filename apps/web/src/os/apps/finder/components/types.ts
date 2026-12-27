export type ViewMode = 'grid' | 'list'

export interface NavigationState {
  /** Current path in the filesystem (e.g., '/', '/Documents', '/Pictures/Avatars') */
  path: string
}

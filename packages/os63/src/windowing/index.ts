export * from './components/window'
export { cn } from './core/cn'
export * from './core/constants'

export { useIsMobile } from './core/hooks/use-mobile'
export { useShortPress } from './core/hooks/use-short-press'

export { useWindowConstraintArea } from './core/hooks/use-window-constraint-area'
export { getElementLaunchOrigin } from './core/launch-origin'

export {
  OS_SYSTEM_OPTIONS,
  getOsTheme,
  inferOsSystemId,
  isOsSystemId,
  isOsThemeId,
  type OsSystemId,
  type OsThemeId,
} from './core/os-theme'
export { getRecentDocumentIcon, getRecentDocumentLaunchProps } from './core/recent-documents'

export type * from './core/types'

export { resolveAppPreview, resolveWindowPreview } from './core/window-preview'

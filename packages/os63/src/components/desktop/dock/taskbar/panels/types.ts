import type { LauncherFlyoutAnchor } from './panel-layout'

export interface TaskbarPanelProps {
  anchor?: LauncherFlyoutAnchor
  onClose: () => void
  open: boolean
}
